
import { createHash } from "node:crypto";

import {
  compareGmailDraftAttachments,
} from "../lib/server/compareGmailDraftAttachments";

const content = Buffer.from("Original resume");

const expected = [{
  kind: "resume" as const,
  filename: "resume.pdf",
  contentType: "application/pdf",
  size: content.length,
  sha256: createHash("sha256")
    .update(content)
    .digest("hex"),
}];

function makeAttachment(bytes: Buffer) {
  return {
    filename: "resume.pdf",
    mimeType: "application/pdf",
    body: {
      size: bytes.length,
      data: bytes.toString("base64url"),
    },
  };
}

describe("compareGmailDraftAttachments", () => {
  it("matches inline attachment bytes", async () => {
    const result = await compareGmailDraftAttachments(
      {
        mimeType: "multipart/mixed",
        parts: [makeAttachment(content)],
      },
      expected,
      async () => null
    );

    expect(result).toBe("match");
  });

  it("downloads an externally stored attachment", async () => {
    const readAttachment = jest.fn(async () =>
      content.toString("base64url")
    );

    const result = await compareGmailDraftAttachments(
      {
        parts: [{
          filename: "resume.pdf",
          body: {
            size: content.length,
            attachmentId: "attachment-123",
          },
        }],
      },
      expected,
      readAttachment
    );

    expect(result).toBe("match");
    expect(readAttachment).toHaveBeenCalledWith(
      "attachment-123"
    );
  });

  it("detects changed bytes of the same size", async () => {
    const changed = Buffer.from("Modified resume");

    const result = await compareGmailDraftAttachments(
      { parts: [makeAttachment(changed)] },
      expected,
      async () => null
    );

    expect(result).toBe("different");
  });

  it("returns unavailable when Gmail cannot supply bytes", async () => {
    const result = await compareGmailDraftAttachments(
      {
        parts: [{
          filename: "resume.pdf",
          body: {
            size: content.length,
            attachmentId: "missing-attachment",
          },
        }],
      },
      expected,
      async () => null
    );

    expect(result).toBe("unavailable");
  });

  it("matches when neither side has attachments", async () => {
    const result = await compareGmailDraftAttachments(
      { mimeType: "text/plain" },
      [],
      async () => null
    );

    expect(result).toBe("match");
  });
});
