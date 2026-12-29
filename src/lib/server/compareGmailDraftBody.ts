
import type { gmail_v1 } from "googleapis";

import { renderEmailHtml } from "@/lib/renderHtmlEmail";
import { renderEmailText } from "@/lib/renderEmailText";

export type DraftBodyComparison =
  | "match"
  | "different"
  | "unavailable";

type MessagePart = gmail_v1.Schema$MessagePart;

// Gmail can nest text inside multipart MIME structures.
function findPlainText(
  part: MessagePart | undefined
): string | null {
  if (!part) return null;

  if (
    part.mimeType?.toLowerCase() === "text/plain" &&
    part.body?.data
  ) {
    return Buffer.from(
      part.body.data,
      "base64url"
    ).toString("utf8");
  }

  for (const child of part.parts ?? []) {
    const text = findPlainText(child);

    if (text !== null) {
      return text;
    }
  }

  return null;
}

function normalizeText(text: string): string {
  return text.replace(/\r\n?/g, "\n").trim();
}

export function compareGmailDraftBody(
  payload: MessagePart | undefined,
  originalMarkdown: string
): DraftBodyComparison {
  const gmailText = findPlainText(payload);

  if (gmailText === null) {
    return "unavailable";
  }

  // Recreate the same plain-text rendering used
  // when our app originally built the message.
  const expectedText = renderEmailText(
    renderEmailHtml(originalMarkdown)
  );

  return normalizeText(gmailText) ===
    normalizeText(expectedText)
    ? "match"
    : "different";
}
