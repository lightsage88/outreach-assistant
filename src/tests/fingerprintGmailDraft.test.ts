
/**
 * @jest-environment node
 */

import { fingerprintGmailDraft } from
  "../lib/fingerprintGmailDraft";

import type { EmailDraft } from
  "../app/types/emailDraft";

describe("fingerprintGmailDraft", () => {
  const draft: EmailDraft = {
    recipientId: "test-001",
    to: "director@example.com",
    subject: "Audition inquiry",
    body: "Hello! Here are my materials.",
    isReady: true,
    validationMessages: [],
  };

  const noAttachments = {
    resume: null,
    headshot: null,
  };

  it("returns the same hash for identical content", async () => {
    const first = await fingerprintGmailDraft(
      draft,
      noAttachments
    );

    const second = await fingerprintGmailDraft(
      { ...draft },
      noAttachments
    );

    expect(first).toBe(second);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
  });

  it("changes when the email body changes", async () => {
    const original = await fingerprintGmailDraft(
      draft,
      noAttachments
    );

    const modified = await fingerprintGmailDraft(
      {
        ...draft,
        body: "Hello! Updated audition materials.",
      },
      noAttachments
    );

    expect(modified).not.toBe(original);
  });

  it("changes when attachment bytes change", async () => {
    const first = await fingerprintGmailDraft(
      draft,
      {
        resume: new File(
          ["PDF version one"],
          "resume.pdf",
          { type: "application/pdf" }
        ),
        headshot: null,
      }
    );

    const second = await fingerprintGmailDraft(
      draft,
      {
        resume: new File(
          ["PDF version two"],
          "resume.pdf",
          { type: "application/pdf" }
        ),
        headshot: null,
      }
    );

    expect(first).not.toBe(second);
  });
});
