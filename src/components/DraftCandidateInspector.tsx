
"use client";

import { useEffect, useRef, useState } from "react";

type Comparison = "match" | "different" |
  "unavailable" | "not-checked";

type Candidate = {
  draftId: string;
  subjectLine: string | null;
  recipient: Comparison;
  subject: Comparison;
  body: Comparison;
  attachments: Comparison;
  verdict: "matching-content" | "different" | "inconclusive";
};

type CandidatePage = {
  candidates: Candidate[];
  nextPageToken: string | null;
  hasMore: boolean;
};

const checks = [
  "recipient", "subject", "body", "attachments",
] as const;

export default function DraftCandidateInspector({
  fingerprint,
}: {
  fingerprint: string;
}) {
  const [page, setPage] = useState<CandidatePage | null>(null);
  const [error, setError] = useState("");
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadingMoreRef = useRef(false);
  const loadMoreController = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const params = new URLSearchParams({ fingerprint });

        const response = await fetch(
          `/api/gmail/draft-candidates?${params}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error("Candidate lookup failed.");
        }

        const result: CandidatePage = await response.json();

        if (!Array.isArray(result.candidates)) {
          throw new Error("Invalid candidate response.");
        }

        if (!controller.signal.aborted) {
          setPage(result);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Unable to inspect Gmail candidates.");
        }
      }
    }

    void load();

    return () => {
        controller.abort();
        loadMoreController.current?.abort();
    };
  }, [fingerprint]);


    async function handleLoadMore() {
    const token = page?.nextPageToken;

    if (!token || loadingMoreRef.current) return;

    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    setError("");

    const controller = new AbortController();
    loadMoreController.current = controller;

    try {
        const params = new URLSearchParams({
        fingerprint,
        pageToken: token,
        });

        const response = await fetch(
        `/api/gmail/draft-candidates?${params}`,
        {
            cache: "no-store",
            signal: controller.signal,
        }
        );

        if (!response.ok) {
        throw new Error("Candidate lookup failed.");
        }

        const next: CandidatePage = await response.json();

        if (
        !Array.isArray(next.candidates) ||
        typeof next.hasMore !== "boolean" ||
        (next.hasMore && !next.nextPageToken) ||
        (next.hasMore && next.nextPageToken === token)
        ) {
        throw new Error("Invalid pagination response.");
        }

        if (controller.signal.aborted) return;

        setPage(current => {
        if (!current || current.nextPageToken !== token) {
            return current;
        }

        const combined = [...current.candidates];
        const seen = new Set(
            combined.map(candidate => candidate.draftId)
        );

        for (const candidate of next.candidates) {
            if (!seen.has(candidate.draftId)) {
            seen.add(candidate.draftId);
            combined.push(candidate);
            }
        }

        return {
            ...next,
            candidates: combined,
        };
        });
    } catch {
        if (!controller.signal.aborted) {
        setError("Unable to load more candidates. You can retry.");
        }
    } finally {
        loadingMoreRef.current = false;
        loadMoreController.current = null;

        if (!controller.signal.aborted) {
        setIsLoadingMore(false);
        }
    }
    }


  return (
    <div aria-label="Gmail candidate inspection">
      <h4>Candidate drafts (read-only)</h4>

      {!page && !error && (
        <p role="status">Checking Gmail drafts...</p>
      )}

      {error && <p role="alert">{error}</p>}

      {page && (
        <>
          {page.candidates.length === 0 ? (
            <p>No candidates on this page.</p>
          ) : (
            <ul aria-label="Gmail draft candidates">
              {page.candidates.map(candidate => (
                <li key={candidate.draftId}>
                  <strong>
                    {candidate.subjectLine || "(No subject)"}
                  </strong>

                  <p>
                    Verdict:{" "}
                    {candidate.verdict.replaceAll("-", " ")}
                  </p>

                  <ul>
                    {checks.map(check => (
                      <li key={check}>
                        {check}: {candidate[check]}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}

          {page.hasMore && page.nextPageToken ? (
            <div>
                <p role="status">
                More Gmail draft candidates may be available.
                </p>

                <button
                type="button"
                onClick={() => void handleLoadMore()}
                disabled={isLoadingMore}
                >
                {isLoadingMore
                    ? "Loading more candidates..."
                    : "Load more candidates"}
                </button>
            </div>
            ) : (
            <p role="status">
                No further draft pages reported. This does
                not prove Gmail never created the draft.
            </p>
            )}
          <p>
            Matching content does not prove which operation
            created a draft. No automatic retries are allowed.
          </p>
        </>
      )}
    </div>
  );
}
