import type { GmailDraftOperation } from "./gmailDraftOperations";

export type ReviewChoice =
  | {
      kind: "draft-match-observed";
      gmailDraftId: string;
      verdict: "matching-content";
      note: string;
    }
  | {
      kind: "sent-match-observed";
      gmailMessageId: string;
      verdict: "matching-content";
      note: string;
    }
  | {
      kind: "keep-uncertain";
      note: string;
    };

export type ReconciliationReviewEvent = {
  accountKey: string;
  fingerprint: string;
  reviewedAt: string;
  choice: ReviewChoice;
};

type ReviewInput = {
  accountKey: string;
  fingerprint: string;
  status: GmailDraftOperation["status"];
  choice: ReviewChoice;
  now: Date;
};

export function createReconciliationReviewEvent(
  input: ReviewInput
): ReconciliationReviewEvent {
  if (input.status !== "uncertain") {
    throw new Error(
      "Only uncertain operations can be reviewed."
    );
  }

  if (!input.accountKey.trim()) {
    throw new Error("Missing Gmail account identity.");
  }

  if (!/^[a-f0-9]{64}$/.test(input.fingerprint)) {
    throw new Error("Invalid operation fingerprint.");
  }

  if (Number.isNaN(input.now.getTime())) {
    throw new Error("Invalid review timestamp.");
  }

  const { choice } = input;
  const note = choice.note.trim();

  if (!note || note.length > 1000) {
    throw new Error(
      "A review note between 1 and 1000 characters is required."
    );
  }

  let normalizedChoice: ReviewChoice;

  switch (choice.kind) {
    case "draft-match-observed":
      if (
        !choice.gmailDraftId.trim() ||
        choice.verdict !== "matching-content"
      ) {
        throw new Error("Invalid draft match evidence.");
      }

      normalizedChoice = {
        kind: choice.kind,
        gmailDraftId: choice.gmailDraftId.trim(),
        verdict: "matching-content",
        note,
      };
      break;

    case "sent-match-observed":
      if (
        !choice.gmailMessageId.trim() ||
        choice.verdict !== "matching-content"
      ) {
        throw new Error("Invalid Sent match evidence.");
      }

      normalizedChoice = {
        kind: choice.kind,
        gmailMessageId: choice.gmailMessageId.trim(),
        verdict: "matching-content",
        note,
      };
      break;

    case "keep-uncertain":
      normalizedChoice = {
        kind: choice.kind,
        note,
      };
      break;

    default:
      throw new Error("Unsupported review choice.");
  }

  return {
    accountKey: input.accountKey,
    fingerprint: input.fingerprint,
    reviewedAt: input.now.toISOString(),
    choice: normalizedChoice,
  };
}
