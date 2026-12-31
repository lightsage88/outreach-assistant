/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen } from "@testing-library/react";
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

  it("loads additional Sent pages from the Sent endpoint", async () => {
    const candidate = (id: string, subject: string) => ({
      messageId: id,
      subjectLine: subject,
      recipient: "match",
      subject: "match",
      body: "match",
      attachments: "match",
      verdict: "matching-content",
    });

    const mockFetch = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [candidate("sent-1", "First Sent message")],
          nextPageToken: "page-two",
          hasMore: true,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [candidate("sent-2", "Second Sent message")],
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

    await screen.findByText("First Sent message");

    fireEvent.click(screen.getByRole("button", {
      name: "Load more candidates",
    }));

    expect(
      await screen.findByText("Second Sent message")
    ).toBeInTheDocument();

    expect(
      screen.getByText("First Sent message")
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      `/api/gmail/sent-candidates?fingerprint=${fingerprint}&pageToken=page-two`,
      {
        cache: "no-store",
        signal: expect.any(AbortSignal),
      }
    );
  });
});
