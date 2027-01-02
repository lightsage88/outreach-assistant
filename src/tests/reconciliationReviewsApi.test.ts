
import { GET } from
  "../app/api/gmail/reconciliation-reviews/route";

import { getConnectedGmailAccountKey } from
  "../lib/server/getConnectedGmailAccountKey";

import { getDraftOperation } from
  "../lib/server/gmailDraftOperations";

import { listReconciliationReviews } from
  "../lib/server/reconciliationReviewStore";

import { GmailNotConnectedError } from
  "../lib/server/createGmailDraft";
  
jest.mock("@/lib/server/createGmailDraft", () => ({
  GmailNotConnectedError: class GmailNotConnectedError
    extends Error {
    constructor() {
      super("Gmail is not connected.");
      this.name = "GmailNotConnectedError";
    }
  },
}));

jest.mock("@/lib/server/getConnectedGmailAccountKey", () => ({
  getConnectedGmailAccountKey: jest.fn(),
}));

jest.mock("@/lib/server/gmailDraftOperations", () => ({
  getDraftOperation: jest.fn(),
}));

jest.mock("@/lib/server/reconciliationReviewStore", () => ({
  listReconciliationReviews: jest.fn(),
}));

describe("GET reconciliation review history", () => {
  const fingerprint = "a".repeat(64);
  const accountKey = "test-account";

  const url =
    `http://localhost/api/gmail/reconciliation-reviews?fingerprint=${fingerprint}`;

  const previousEnv = process.env.NODE_ENV;

  beforeEach(() => {
    Reflect.set(process.env, "NODE_ENV", "development");
    jest.clearAllMocks();

    (getConnectedGmailAccountKey as jest.Mock)
      .mockResolvedValue(accountKey);

    (getDraftOperation as jest.Mock)
      .mockResolvedValue({ status: "uncertain" });

    (listReconciliationReviews as jest.Mock)
      .mockResolvedValue([]);
  });

  afterAll(() => {
    if (previousEnv === undefined) {
      Reflect.deleteProperty(process.env, "NODE_ENV");
    } else {
      Reflect.set(process.env, "NODE_ENV", previousEnv);
    }
  });

  it("returns review history for the connected account", async () => {
    const reviews = [{
      accountKey,
      fingerprint,
      reviewedAt: "2026-12-29T20:00:00.000Z",
      choice: {
        kind: "keep-uncertain",
        note: "Further investigation needed.",
      },
    }];

    (listReconciliationReviews as jest.Mock)
      .mockResolvedValue(reviews);

    const response = await GET(new Request(url));

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual({
      fingerprint,
      reviews,
    });

    expect(response.headers.get("Cache-Control"))
      .toBe("no-store");

    expect(getDraftOperation).toHaveBeenCalledWith(
      accountKey,
      fingerprint
    );

    expect(listReconciliationReviews).toHaveBeenCalledWith(
      accountKey,
      fingerprint
    );
  });

  it("returns an empty history when no reviews exist", async () => {
    const response = await GET(new Request(url));

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual({
      fingerprint,
      reviews: [],
    });
  });

  it("rejects invalid fingerprints before database access", async () => {
    const response = await GET(
      new Request(
        "http://localhost/api/gmail/reconciliation-reviews?fingerprint=invalid"
      )
    );

    expect(response.status).toBe(400);
    expect(getConnectedGmailAccountKey).not.toHaveBeenCalled();
    expect(listReconciliationReviews).not.toHaveBeenCalled();
  });

  it("returns 404 for an operation not belonging to the account", async () => {
    (getDraftOperation as jest.Mock)
      .mockResolvedValue(null);

    const response = await GET(new Request(url));

    expect(response.status).toBe(404);

    expect(listReconciliationReviews).not.toHaveBeenCalled();
  });

  it("requires a connected Gmail account", async () => {
    (getConnectedGmailAccountKey as jest.Mock)
      .mockRejectedValue(new GmailNotConnectedError());

    const response = await GET(new Request(url));

    expect(response.status).toBe(401);

    expect(listReconciliationReviews).not.toHaveBeenCalled();
  });

  it("is unavailable outside development", async () => {
    Reflect.set(process.env, "NODE_ENV", "production");
    const response = await GET(new Request(url));

    expect(response.status).toBe(404);
    expect(getConnectedGmailAccountKey).not.toHaveBeenCalled();
    expect(listReconciliationReviews).not.toHaveBeenCalled();
  });
});
