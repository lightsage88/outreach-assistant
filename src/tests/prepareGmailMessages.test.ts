
import {
  prepareGmailMessages,
  InvalidPreparationError,
} from "../lib/server/prepareGmailMessages";

describe("prepareGmailMessages", () => {
  const draft = {
    recipientId: "test-001",
    to: "director@example.com",
    subject: "Audition inquiry",
    body: "Hello, this is a test.",
    isReady: true,
    validationMessages: [],
  };

  it("prepares a valid email without attachments", async () => {
    const formData = new FormData();

    formData.append(
      "drafts",
      JSON.stringify({ drafts: [draft] })
    );

    const result = await prepareGmailMessages(formData);

    expect(result.count).toBe(1);
    expect(result.acceptedAttachmentCount).toBe(0);
    expect(result.drafts[0].raw).toMatch(
      /^[A-Za-z0-9_-]+$/
    );
  });

  it("rejects malformed draft JSON", async () => {
    const formData = new FormData();

    formData.append("drafts", "{invalid");

    await expect(
      prepareGmailMessages(formData)
    ).rejects.toThrow(InvalidPreparationError);
  });

  it("rejects requests with missing drafts", async () => {
    await expect(
      prepareGmailMessages(new FormData())
    ).rejects.toThrow(/missing or invalid drafts/i);
  });
});
