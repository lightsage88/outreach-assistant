
/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen } from
  "@testing-library/react";

import UncertainDraftsPanel from
  "../components/UncertainDraftsPanel";

describe("UncertainDraftsPanel", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("loads uncertain operations when requested", async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        operations: [{
          fingerprint: "a".repeat(64),
          recipientEmail: "director@example.com",
          snapshot: {
            subject: "Audition inquiry",
          },
        }],
      }),
    });

    globalThis.fetch = mockFetch as typeof fetch;

    render(<UncertainDraftsPanel />);

    expect(mockFetch).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Load uncertain drafts",
      })
    );

    expect(
      await screen.findByText("director@example.com")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Audition inquiry")
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenCalledWith(
      "/api/gmail/uncertain-drafts",
      { cache: "no-store" }
    );
  });

  it("shows an empty state", async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ operations: [] }),
    }) as typeof fetch;

    render(<UncertainDraftsPanel />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Load uncertain drafts",
      })
    );

    expect(
      await screen.findByText("No uncertain drafts found.")
    ).toBeInTheDocument();
  });


  it("inspects candidate evidence on demand", async () => {
    const fingerprint = "a".repeat(64);

    const mockFetch = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          operations: [{
            fingerprint,
            recipientEmail: "director@example.com",
            snapshot: { subject: "Audition inquiry" },
          }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [{
            draftId: "draft-7",
            subjectLine: "Audition inquiry",
            verdict: "matching-content",
            recipient: "match",
            subject: "match",
            body: "match",
            attachments: "match",
          }],
          nextPageToken: "second-page",
          hasMore: true,
        }),
      });

    globalThis.fetch = mockFetch as typeof fetch;

    render(<UncertainDraftsPanel />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Load uncertain drafts",
      })
    );

    await screen.findByText("director@example.com");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Inspect candidates",
      })
    );

    expect(
      await screen.findByText("Verdict: matching content")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Load more candidates",
      })
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      `/api/gmail/draft-candidates?fingerprint=${fingerprint}`,
      {
        cache: "no-store",
        signal: expect.any(AbortSignal),
      }
    );
  });
  

  it("loads another page while preserving existing candidates", async () => {
    const fingerprint = "a".repeat(64);

    const candidate = (id: string, subjectLine: string) => ({
      draftId: id,
      subjectLine,
      verdict: "matching-content",
      recipient: "match",
      subject: "match",
      body: "match",
      attachments: "match",
    });

    const mockFetch = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          operations: [{
            fingerprint,
            recipientEmail: "director@example.com",
            snapshot: { subject: "Audition inquiry" },
          }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [candidate("draft-1", "First candidate")],
          nextPageToken: "page-two",
          hasMore: true,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [candidate("draft-2", "Second candidate")],
          nextPageToken: null,
          hasMore: false,
        }),
      });

    globalThis.fetch = mockFetch as typeof fetch;

    render(<UncertainDraftsPanel />);

    fireEvent.click(screen.getByRole("button", {
      name: "Load uncertain drafts",
    }));

    await screen.findByText("director@example.com");

    fireEvent.click(screen.getByRole("button", {
      name: "Inspect candidates",
    }));

    expect(
      await screen.findByText("First candidate")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", {
      name: "Load more candidates",
    }));

    expect(
      await screen.findByText("Second candidate")
    ).toBeInTheDocument();

    // The original result must still be displayed.
    expect(
      screen.getByText("First candidate")
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenNthCalledWith(
      3,
      `/api/gmail/draft-candidates?fingerprint=${fingerprint}&pageToken=page-two`,
      {
        cache: "no-store",
        signal: expect.any(AbortSignal),
      }
    );

    expect(
      screen.queryByRole("button", {
        name: "Load more candidates",
      })
    ).not.toBeInTheDocument();
  });


  it("opens Sent evidence without searching Drafts", async () => {
    const fingerprint = "a".repeat(64);

    const mockFetch = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          operations: [{
            fingerprint,
            recipientEmail: "director@example.com",
            snapshot: { subject: "Audition inquiry" },
          }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [{
            messageId: "sent-123",
            subjectLine: "Sent audition inquiry",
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

    render(<UncertainDraftsPanel />);

    fireEvent.click(screen.getByRole("button", {
      name: "Load uncertain drafts",
    }));

    await screen.findByText("director@example.com");

    fireEvent.click(screen.getByRole("button", {
      name: "Inspect sent messages",
    }));

    expect(
      await screen.findByText("Sent audition inquiry")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Verdict: matching content")
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      `/api/gmail/sent-candidates?fingerprint=${fingerprint}`,
      {
        cache: "no-store",
        signal: expect.any(AbortSignal),
      }
    );

    // Opening Sent must not trigger a Drafts search.
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("loads review history only when requested", async () => {
    const fingerprint = "a".repeat(64);

    const mockFetch = jest.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          operations: [{
            fingerprint,
            recipientEmail: "director@example.com",
            snapshot: {
              subject: "Audition inquiry",
            },
          }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          reviews: [{
            reviewedAt: "2026-12-29T20:00:00.000Z",
            choice: {
              kind: "keep-uncertain",
              note: "Awaiting manual verification.",
            },
          }],
        }),
      });

    globalThis.fetch = mockFetch as typeof fetch;

    render(<UncertainDraftsPanel />);

    fireEvent.click(screen.getByRole("button", {
      name: "Load uncertain drafts",
    }));

    await screen.findByText("director@example.com");

    // Loading operations must not trigger a history lookup.
    expect(mockFetch).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", {
      name: "View review history",
    }));

    expect(
      await screen.findByText("Awaiting manual verification.")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Further investigation needed")
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      `/api/gmail/reconciliation-reviews?fingerprint=${fingerprint}`,
      {
        cache: "no-store",
        signal: expect.any(AbortSignal),
      }
    );

    // Neither Drafts nor Sent should have been searched.
    expect(mockFetch).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole("button", {
      name: "Hide review history",
    }));

    expect(
      screen.queryByText("Awaiting manual verification.")
    ).not.toBeInTheDocument();
  });
});
