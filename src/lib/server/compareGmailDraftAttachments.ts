
import { createHash } from "node:crypto";
import type { gmail_v1 } from "googleapis";

import type { GmailDraftSnapshot } from "./gmailDraftOperations";

type MessagePart = gmail_v1.Schema$MessagePart;
type ExpectedAttachments = GmailDraftSnapshot["attachments"];

export type AttachmentComparison =
  | "match"
  | "different"
  | "unavailable";
// TODO: Look into dependency shortcuts for ease of legibility
export type AttachmentReader = (
  attachmentId: string
) => Promise<string | null>;

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

// Find every named attachment, including nested MIME parts.
function findAttachments(part: MessagePart): MessagePart[] {
  const found: MessagePart[] = [];

  if (part.filename) {
    found.push(part);
  }

  for (const child of part.parts ?? []) {
    found.push(...findAttachments(child));
  }

  return found;
}

// Ordering shouldn't affect whether two sets match.
function sameItems(left: string[], right: string[]): boolean {
  const a = [...left].sort();
  const b = [...right].sort();

  return (
    a.length === b.length &&
    a.every((value, index) => value === b[index])
  );
}

export async function compareGmailDraftAttachments(
  payload: MessagePart | undefined,
  expected: ExpectedAttachments,
  readAttachment: AttachmentReader
): Promise<AttachmentComparison> {
  if (!payload) return "unavailable";

  const actual = findAttachments(payload);

  if (actual.length !== expected.length) {
    return "different";
  }

  // Check cheap metadata before downloading any files.
  if (actual.some(part => typeof part.body?.size !== "number")) {
    return "unavailable";
  }

  const actualMetadata = actual.map(
    part => `${part.filename}\0${part.body?.size}`
  );

  const expectedMetadata = expected.map(
    file => `${file.filename}\0${file.size}`
  );

  if (!sameItems(actualMetadata, expectedMetadata)) {
    return "different";
  }

  const actualSignatures: string[] = [];

  for (const part of actual) {
    const body = part.body;

    if (!body || typeof body.size !== "number") {
      return "unavailable";
    }

    if (body.size > MAX_ATTACHMENT_BYTES) {
      return "different";
    }

    let encoded = body.data;

    // Gmail sometimes stores attachment data separately.
    if (typeof encoded !== "string") {
      if (!body.attachmentId) return "unavailable";

      try {
        encoded = await readAttachment(body.attachmentId);
      } catch {
        return "unavailable";
      }
    }

    if (typeof encoded !== "string") {
      return "unavailable";
    }

    // Avoid decoding unexpectedly enormous responses.
    const maxEncodedLength =
      Math.ceil(MAX_ATTACHMENT_BYTES / 3) * 4 + 4;

    if (encoded.length > maxEncodedLength) {
      return "different";
    }

    const bytes = Buffer.from(encoded, "base64url");

    if (bytes.length !== body.size) {
      return "different";
    }

    const sha256 = createHash("sha256")
      .update(bytes)
      .digest("hex");

    actualSignatures.push(
      `${part.filename}\0${bytes.length}\0${sha256}`
    );
  }

  const expectedSignatures = expected.map(
    file =>
      `${file.filename}\0${file.size}\0${file.sha256}`
  );

  return sameItems(actualSignatures, expectedSignatures)
    ? "match"
    : "different";
}
