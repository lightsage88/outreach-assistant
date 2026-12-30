
/**
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import DraftCandidateInspector from
  "../components/DraftCandidateInspector";

describe("DraftCandidateInspector search scope", () => {
  const originalFetch = globalThis.fetch;
  const fingerprint = "a".repeat(64);

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("searches Sent messages when scope is sent", async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [{
          messageId: "sent-123",
          subjectLine: "Audition inquiry",
          recipient: "match",
          subject: "match",
          body: "match",
          attachments: "match",
          verdict: "matching-content",
        }],
        nextPageToken: null,
        hasMore: false,
      }),
    });

    globalThis.fetch = mockFetch as typeof fetch;

    render(
      <DraftCandidateInspector
        fingerprint={fingerprint}
        scope="sent"
      />
    );

    expect(
      await screen.findByText("Audition inquiry")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Verdict: matching content")
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenCalledWith(
      `/api/gmail/sent-candidates?fingerprint=${fingerprint}`,
      {
        cache: "no-store",
        signal: expect.any(AbortSignal),
      }
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});
