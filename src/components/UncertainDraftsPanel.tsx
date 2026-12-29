"use client";

import { useState } from "react";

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
                  {operation.snapshot?.subject ||
                    "No subject stored"}
                </span>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}
