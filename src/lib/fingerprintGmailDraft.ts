
import type { EmailDraft } from "@/app/types/emailDraft";
import type { AttachmentKind } from "@/lib/validateAttachment";

type DraftAttachments = Record<
  AttachmentKind,
  File | null
>;

function toHex(buffer: ArrayBuffer): string {
  return Array.from(
    new Uint8Array(buffer),
    byte => byte.toString(16).padStart(2, "0")
  ).join("");
}

export async function fingerprintGmailDraft(
  draft: EmailDraft,
  attachments: DraftAttachments
): Promise<string> {
  // Hash attachment bytes so that changing the
  // contents of a file changes the fingerprint.
  const files = await Promise.all(
    (["resume", "headshot"] as const).map(
      async kind => {
        const file = attachments[kind];

        if (!file) {
          return { kind, present: false };
        }

        const digest = await crypto.subtle.digest(
          "SHA-256",
          await file.arrayBuffer()
        );

        return {
          kind,
          name: file.name,
          type: file.type,
          hash: toHex(digest),
        };
      }
    )
  );

  // Include the exact message contents.
  const content = JSON.stringify({
    to: draft.to.trim().toLowerCase(),
    subject: draft.subject,
    body: draft.body,
    files,
  });

  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(content)
  );

  return toHex(digest);
}
