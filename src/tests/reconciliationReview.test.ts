import {
  createReconciliationReviewEvent,
} from "../lib/server/reconciliationReview";

describe("createReconciliationReviewEvent", () => {
  const base = {
    accountKey: "test-account",
    fingerprint: "a".repeat(64),
    status: "uncertain" as const,
    now: new Date("2026-12-29T20:00:00.000Z"),
  };

  it("records an observed matching draft", () => {
    const event = createReconciliationReviewEvent({
      ...base,
      choice: {
        kind: "draft-match-observed",
        gmailDraftId: "draft-123",
        verdict: "matching-content",
        note: "Checked the draft evidence.",
      },
    });

    expect(event).toEqual({
      accountKey: "test-account",
      fingerprint: base.fingerprint,
      reviewedAt: "2026-12-29T20:00:00.000Z",
      choice: {
        kind: "draft-match-observed",
        gmailDraftId: "draft-123",
        verdict: "matching-content",
        note: "Checked the draft evidence.",
      },
    });
  });

  it("records an observed matching Sent message", () => {
    const event = createReconciliationReviewEvent({
      ...base,
      choice: {
        kind: "sent-match-observed",
        gmailMessageId: "sent-456",
        verdict: "matching-content",
        note: "Matching content found in Sent.",
      },
    });

    expect(event.choice.kind).toBe("sent-match-observed");
  });

  it("allows an operation to remain uncertain", () => {
    const event = createReconciliationReviewEvent({
      ...base,
      choice: {
        kind: "keep-uncertain",
        note: "Neither search established the outcome.",
      },
    });

    expect(event.choice.kind).toBe("keep-uncertain");
  });

  it("rejects review of a created operation", () => {
    expect(() =>
      createReconciliationReviewEvent({
        ...base,
        status: "created",
        choice: {
          kind: "keep-uncertain",
          note: "Review requested.",
        },
      })
    ).toThrow(/Only uncertain operations/);
  });

  it("requires an explanatory note", () => {
    expect(() =>
      createReconciliationReviewEvent({
        ...base,
        choice: {
          kind: "keep-uncertain",
          note: "  ",
        },
      })
    ).toThrow(/review note/);
  });

  it("does not accept a mismatching candidate as matching", () => {
    expect(() =>
      createReconciliationReviewEvent({
        ...base,
        choice: {
          kind: "draft-match-observed",
          gmailDraftId: "draft-123",
          verdict: "different" as "matching-content",
          note: "Reviewed candidate.",
        },
      })
    ).toThrow(/Invalid draft match evidence/);
  });

  it("does not mutate the original operation", () => {
    const original = {
      ...base,
      choice: {
        kind: "keep-uncertain" as const,
        note: "Further investigation needed.",
      },
    };

    createReconciliationReviewEvent(original);

    expect(original.status).toBe("uncertain");
    expect(original.choice.kind).toBe("keep-uncertain");
  });
});
