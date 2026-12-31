
import { getMongoClient } from "../lib/server/mongodb";
import { getDraftOperation } from
  "../lib/server/gmailDraftOperations";

import {
  recordReconciliationReview,
  listReconciliationReviews,
} from "../lib/server/reconciliationReviewStore";

jest.mock("../lib/server/mongodb", () => ({
  getMongoClient: jest.fn(),
}));

jest.mock("../lib/server/gmailDraftOperations", () => ({
  getDraftOperation: jest.fn(),
}));

describe("reconciliation review storage", () => {
  const fingerprint = "a".repeat(64);
  const accountKey = "test-account";

  const insertOne = jest.fn(async () => ({
    acknowledged: true,
    insertedId: "review-1",
  }));

  const createIndex = jest.fn(async () => "index-created");

  const toArray = jest.fn(async () => []);
  const limit = jest.fn(() => ({ toArray }));
  const sort = jest.fn(() => ({ limit }));
  const find = jest.fn(() => ({ sort }));

  beforeAll(() => {
    (getMongoClient as jest.Mock).mockResolvedValue({
      db: jest.fn(() => ({
        collection: jest.fn(() => ({
          insertOne,
          createIndex,
          find,
        })),
      })),
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();

    (getDraftOperation as jest.Mock).mockResolvedValue({
      status: "uncertain",
    });
  });

  it("appends a validated human review event", async () => {
    const event = await recordReconciliationReview({
      accountKey,
      fingerprint,
      choice: {
        kind: "keep-uncertain",
        note: "Need to investigate further.",
      },
      now: new Date("2026-12-29T20:00:00Z"),
    });

    expect(event).toMatchObject({
      accountKey,
      fingerprint,
      reviewedAt: "2026-12-29T20:00:00.000Z",
      choice: {
        kind: "keep-uncertain",
        note: "Need to investigate further.",
      },
    });

    expect(insertOne).toHaveBeenCalledWith(event);
    expect(insertOne).toHaveBeenCalledTimes(1);

    expect(getDraftOperation).toHaveBeenCalledWith(
      accountKey,
      fingerprint
    );
  });

  it("rejects reviews of already-created operations", async () => {
    (getDraftOperation as jest.Mock).mockResolvedValue({
      status: "created",
    });

    await expect(
      recordReconciliationReview({
        accountKey,
        fingerprint,
        choice: {
          kind: "keep-uncertain",
          note: "Review requested.",
        },
      })
    ).rejects.toThrow(/Only uncertain operations/);

    expect(insertOne).not.toHaveBeenCalled();
  });

  it("rejects nonexistent operations", async () => {
    (getDraftOperation as jest.Mock).mockResolvedValue(null);

    await expect(
      recordReconciliationReview({
        accountKey,
        fingerprint,
        choice: {
          kind: "keep-uncertain",
          note: "Review requested.",
        },
      })
    ).rejects.toThrow(/Draft operation not found/);

    expect(insertOne).not.toHaveBeenCalled();
  });

  it("retrieves review history for one account and fingerprint", async () => {
    await listReconciliationReviews(
      accountKey,
      fingerprint
    );

    expect(find).toHaveBeenCalledWith(
      { accountKey, fingerprint },
      { projection: { _id: 0 } }
    );

    expect(sort).toHaveBeenCalledWith({
      reviewedAt: -1,
    });

    expect(limit).toHaveBeenCalledWith(50);
  });

  it("propagates database insertion failures", async () => {
    insertOne.mockRejectedValueOnce(
      new Error("MongoDB unavailable")
    );

    await expect(
      recordReconciliationReview({
        accountKey,
        fingerprint,
        choice: {
          kind: "keep-uncertain",
          note: "Needs review.",
        },
      })
    ).rejects.toThrow("MongoDB unavailable");
  });
});
