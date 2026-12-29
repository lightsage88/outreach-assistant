
import {
  compareGmailDraftRecipient,
} from "../lib/server/compareGmailDraftRecipient";

describe("compareGmailDraftRecipient", () => {
  const expected = "director@example.com";

  it("matches a plain email address", () => {
    expect(
      compareGmailDraftRecipient(expected, expected)
    ).toBe("match");
  });

  it("matches a display name and address", () => {
    expect(
      compareGmailDraftRecipient(
        "Jane Director <director@example.com>",
        expected
      )
    ).toBe("match");
  });

  it("ignores capitalization", () => {
    expect(
      compareGmailDraftRecipient(
        "DIRECTOR@EXAMPLE.COM",
        expected
      )
    ).toBe("match");
  });

  it("rejects a different recipient", () => {
    expect(
      compareGmailDraftRecipient(
        "someone@example.com",
        expected
      )
    ).toBe("different");
  });

  it("does not mistake a similar address for a match", () => {
    expect(
      compareGmailDraftRecipient(
        "otherdirector@example.com",
        expected
      )
    ).toBe("different");
  });

  it("handles missing headers safely", () => {
    expect(
      compareGmailDraftRecipient(undefined, expected)
    ).toBe("unavailable");
  });

  it("does not guess with multiple recipients", () => {
    expect(
      compareGmailDraftRecipient(
        "director@example.com, someone@example.com",
        expected
      )
    ).toBe("unavailable");
  });
});
