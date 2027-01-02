"use client";

import { useEffect, useState } from "react";

type ReviewChoice =
  | {
      kind: "draft-match-observed";
      gmailDraftId: string;
      note: string;
    }
  | {
      kind: "sent-match-observed";
      gmailMessageId: string;
      note: string;
    }
  | {
      kind: "keep-uncertain";
      note: string;
    };

type ReviewEvent = {
  reviewedAt: string;
  choice: ReviewChoice;
};

const choiceLabels: Record<ReviewChoice["kind"], string> = {
  "draft-match-observed": "Matching draft observed",
  "sent-match-observed": "Matching Sent message observed",
  "keep-uncertain": "Further investigation needed",
};

export default function ReconciliationReviewHistory({
  fingerprint,
}: {
  fingerprint: string;
}) {
  const [reviews, setReviews] =
    useState<ReviewEvent[] | null>(null);

  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    // eslint-disable-next-line react-hooks/set-state-in-effect -- Reset stale results for a new fingerprint.
    setReviews(null);
    setError("");

    async function loadHistory() {
      try {
        const params = new URLSearchParams({ fingerprint });

        const response = await fetch(
          `/api/gmail/reconciliation-reviews?${params}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error("Review-history lookup failed.");
        }

        const data: { reviews?: ReviewEvent[] } =
          await response.json();

        if (!Array.isArray(data.reviews)) {
          throw new Error("Invalid review-history response.");
        }

        if (!controller.signal.aborted) {
          setReviews(data.reviews);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Unable to retrieve review history.");
        }
      }
    }

    void loadHistory();

    return () => controller.abort();
  }, [fingerprint]);

  return (
    <section aria-label="Reconciliation review history">
      <h4>Review history (read-only)</h4>

      {reviews === null && !error && (
        <p role="status">Loading review history...</p>
      )}

      {error && <p role="alert">{error}</p>}

      {reviews?.length === 0 && (
        <p>No reviews recorded yet.</p>
      )}

      {reviews && reviews.length > 0 && (
        <ol aria-label="Recorded reconciliation reviews">
          {reviews.map((review, index) => (
            <li key={`${review.reviewedAt}-${index}`}>
              <strong>
                {choiceLabels[review.choice.kind]}
              </strong>

              <p>
                <time dateTime={review.reviewedAt}>
                  {new Date(review.reviewedAt).toLocaleString()}
                </time>
              </p>

              <p>{review.choice.note}</p>

              {review.choice.kind ===
                "draft-match-observed" && (
                <p>
                  Gmail draft ID: {review.choice.gmailDraftId}
                </p>
              )}

              {review.choice.kind ===
                "sent-match-observed" && (
                <p>
                  Gmail message ID: {review.choice.gmailMessageId}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
