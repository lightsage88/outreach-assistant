"use client";

import { useState } from "react";
import ReconciliationReviewHistory from "./ReconciliationReviewHistory";
import DraftCandidateInspector from "./DraftCandidateInspector";

type UncertainDraft = {
  fingerprint: string;
  recipientEmail: string;
  snapshot?: {
    subject?: string;
  };
};

export default function UncertainDraftsPanel() {
  const [operations, setOperations] =
    useState<UncertainDraft[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [expandedFingerprint, setExpandedFingerprint] =
  useState<string | null>(null);
  const [expandedSentFingerprint, setExpandedSentFingerprint] =
  useState<string | null>(null);
  const [expandedReviewFingerprint, setExpandedReviewFingerprint] =
  useState<string | null>(null);

  async function loadUncertainDrafts() {
    if (isLoading) return;

    setIsLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/gmail/uncertain-drafts",
        { cache: "no-store" }
      );

      if (!response.ok) {
        throw new Error("Unable to retrieve uncertain drafts.");
      }

      const data: { operations: UncertainDraft[] } =
        await response.json();

      if (!Array.isArray(data.operations)) {
        throw new Error("Unexpected response.");
      }
      setExpandedFingerprint(null);
      setExpandedSentFingerprint(null);
      setExpandedReviewFingerprint(null);
      setOperations(data.operations);
    } catch {
      setError("Unable to load uncertain drafts.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div aria-label="Uncertain Gmail drafts">
      <h3>Uncertain Gmail drafts</h3>
      <p>
        Review operations whose Gmail creation result
        could not be confirmed. Nothing will be sent,
        recreated, or deleted.
      </p>

      <button
        type="button"
        onClick={() => void loadUncertainDrafts()}
        disabled={isLoading}
      >
        {isLoading
          ? "Loading uncertain drafts..."
          : "Load uncertain drafts"}
      </button>

      {error && <p role="alert">{error}</p>}

      {operations !== null && !error && (
        operations.length === 0 ? (
          <p role="status">No uncertain drafts found.</p>
        ) : (
          <ul aria-label="Uncertain draft operations">
            {operations.map(operation => (
              <li key={operation.fingerprint}>
              <strong>{operation.recipientEmail}</strong>
              {" — "}
              <span>
                {operation.snapshot?.subject || "No subject stored"}
              </span>

              {/* DRAFTS INSPECTOR */}
              <button
                type="button"
                onClick={() =>
                  setExpandedFingerprint(current =>
                    current === operation.fingerprint
                      ? null
                      : operation.fingerprint
                  )
                }
              >
                {expandedFingerprint === operation.fingerprint
                  ? "Hide candidates"
                  : "Inspect candidates"}
              </button>

              {expandedFingerprint === operation.fingerprint && (
                <DraftCandidateInspector
                  fingerprint={operation.fingerprint}
                  scope="drafts"
                />
              )}

              {/* SENT INSPECTOR */}
              <button
                type="button"
                onClick={() =>
                  setExpandedSentFingerprint(current =>
                    current === operation.fingerprint
                      ? null
                      : operation.fingerprint
                  )
                }
              >
                {expandedSentFingerprint === operation.fingerprint
                  ? "Hide sent candidates"
                  : "Inspect sent messages"}
              </button>

              {expandedSentFingerprint === operation.fingerprint && (
                <DraftCandidateInspector
                  fingerprint={operation.fingerprint}
                  scope="sent"
                />
              )}
              {/* REVIEW HISTORY */}
              <button
                type="button"
                onClick={() =>
                  setExpandedReviewFingerprint(current =>
                    current === operation.fingerprint
                      ? null
                      : operation.fingerprint
                  )
                }
              >
                {expandedReviewFingerprint === operation.fingerprint
                  ? "Hide review history"
                  : "View review history"}
              </button>

              {expandedReviewFingerprint === operation.fingerprint && (
                <ReconciliationReviewHistory
                  fingerprint={operation.fingerprint}
                />
              )}
            </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}
