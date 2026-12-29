
export type RecipientComparison =
  | "match"
  | "different"
  | "unavailable";

export function compareGmailDraftRecipient(
  toHeader: string | null | undefined,
  expectedEmail: string
): RecipientComparison {
  if (!toHeader?.trim() || !expectedEmail.trim()) {
    return "unavailable";
  }

  const header = toHeader.trim();

  // Handle a display name with an email address:
  // Jane Doe <jane@example.com>
  const angleMatch = header.match(
    /^[^<>]*<([^<>]+)>$/
  );

  const address = (
    angleMatch ? angleMatch[1] : header
  ).trim().toLowerCase();

  // Only accept simple, unambiguous address formats.
  // Complex headers can be parsed more fully later.
  if (!/^[^\s<>,;@]+@[^\s<>,;@]+$/.test(address)) {
    return "unavailable";
  }

  return address === expectedEmail.trim().toLowerCase()
    ? "match"
    : "different";
}
