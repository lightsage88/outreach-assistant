
import {
  compareGmailDraftBody,
} from "../lib/server/compareGmailDraftBody";

function textPart(text: string) {
  return {
    mimeType: "text/plain",
    body: {
      data: Buffer.from(text).toString("base64url"),
    },
  };
}

describe("compareGmailDraftBody", () => {
  it("recognizes matching plain text", () => {
    const result = compareGmailDraftBody(
      textPart("Hello world"),
      "Hello world"
    );

    expect(result).toBe("match");
  });

  it("recognizes different text", () => {
    const result = compareGmailDraftBody(
      textPart("Goodbye world"),
      "Hello world"
    );

    expect(result).toBe("different");
  });

  it("finds text inside a multipart message", () => {
    const result = compareGmailDraftBody(
      {
        mimeType: "multipart/alternative",
        parts: [
          textPart("Hello world"),
          {
            mimeType: "text/html",
            body: {
              data: Buffer.from(
                "<p>Hello world</p>"
              ).toString("base64url"),
            },
          },
        ],
      },
      "Hello world"
    );

    expect(result).toBe("match");
  });

  it("handles missing text safely", () => {
    const result = compareGmailDraftBody(
      { mimeType: "multipart/mixed", parts: [] },
      "Hello world"
    );

    expect(result).toBe("unavailable");
  });
});
