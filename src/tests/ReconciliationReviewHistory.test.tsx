/**
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";

import ReconciliationReviewHistory from
  "../components/ReconciliationReviewHistory";

describe("ReconciliationReviewHistory", () => {
  const fingerprint = "a".repeat(64);
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("displays recorded reviews and their notes", async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        reviews: [
          {
            reviewedAt: "2026-12-29T20:00:00.000Z",
            choice: {
              kind: "draft-match-observed",
              gmailDraftId: "draft-123",
              note: "Content matched the saved snapshot.",
            },
          },
          {
            reviewedAt: "2026-12-29T19:00:00.000Z",
            choice: {
              kind: "keep-uncertain",
              note: "Needed more investigation.",
            },
          },
        ],
      }),
    });

    globalThis.fetch = mockFetch as typeof fetch;

    render(
      <ReconciliationReviewHistory
        fingerprint={fingerprint}
      />
    );

    expect(
      await screen.findByText("Matching draft observed")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Content matched the saved snapshot.")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Gmail draft ID: draft-123")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Further investigation needed")
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenCalledWith(
      `/api/gmail/reconciliation-reviews?fingerprint=${fingerprint}`,
      {
        cache: "no-store",
        signal: expect.any(AbortSignal),
      }
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("displays an empty history", async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ reviews: [] }),
    }) as typeof fetch;

    render(
      <ReconciliationReviewHistory
        fingerprint={fingerprint}
      />
    );

    expect(
      await screen.findByText("No reviews recorded yet.")
    ).toBeInTheDocument();
  });

  it("displays a lookup error", async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: false,
    }) as typeof fetch;

    render(
      <ReconciliationReviewHistory
        fingerprint={fingerprint}
      />
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Unable to retrieve review history."
    );
  });
});
