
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
});
