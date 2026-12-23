
import {
  buildGmailRawMessage,
  type EmailAttachment,
} from "@/lib/buildGmailRawMessage";
import { fingerprintGmailDraft } from
  "@/lib/fingerprintGmailDraft";
import { validateEmailDraft } from "@/lib/validateEmailDraft";
import { validateUploadedAttachment } from "@/lib/validateUploadedAttachment";
import { MAX_BATCH_DRAFTS } from "@/lib/gmailBatchDrafts";
import { prepareGmailDraftsRequestSchema } from "@/lib/schemas/emailDraftSchema";

export class InvalidPreparationError extends Error {
  constructor(
    message: string,
    public status = 400
  ) {
    super(message);
    this.name = "InvalidPreparationError";
  }
}

export async function prepareGmailMessages(
  formData: FormData
) {
  const draftFields = formData.getAll("drafts");

  if (
    draftFields.length !== 1 ||
    typeof draftFields[0] !== "string"
  ) {
    throw new InvalidPreparationError(
      "Missing or invalid drafts field."
    );
  }

  let body: unknown;

  try {
    body = JSON.parse(draftFields[0]);
  } catch {
    throw new InvalidPreparationError(
      "Invalid drafts JSON."
    );
  }

  const parsed =
    prepareGmailDraftsRequestSchema.safeParse(body);

  if (!parsed.success) {
    throw new InvalidPreparationError(
      "Request must contain valid email drafts."
    );
  }

  // Bound both the preview preparation and sequential Gmail batch size.
  if (parsed.data.drafts.length > MAX_BATCH_DRAFTS) {
    throw new InvalidPreparationError(
      `Prepare no more than ${MAX_BATCH_DRAFTS} drafts at once.`
    );
  }

  const attachments: EmailAttachment[] = [];
  const fingerprintAttachments: Record<
    "resume" | "headshot",
    File | null
  > = {
    resume: null,
    headshot: null,
  };

  
  for (const kind of ["resume", "headshot"] as const) {
    const entries = formData.getAll(kind);

    if (entries.length > 1) {
      throw new InvalidPreparationError(
        `Only one ${kind} is allowed.`
      );
    }

    const entry = entries[0];

    if (entry === undefined) continue;

    if (!(entry instanceof File)) {
      throw new InvalidPreparationError(
        `Invalid ${kind} attachment.`
      );
    }

    const error = await validateUploadedAttachment(
      entry,
      kind
    );

    if (error) {
      throw new InvalidPreparationError(
        `${kind}: ${error}`
      );
    }

    fingerprintAttachments[kind] = entry;

    attachments.push({
      filename: entry.name,
      content: Buffer.from(await entry.arrayBuffer()),
      ...(entry.type
        ? { contentType: entry.type }
        : {}),
    });
  }

  const validated = parsed.data.drafts.map(draft => ({
    draft,
    validationMessages: validateEmailDraft(draft),
  }));

  const rejected = validated.filter(
    item => item.validationMessages.length > 0
  );

  const ready = validated.filter(
    item => item.validationMessages.length === 0
  );

  const preparedDrafts = await Promise.all(
    ready.map(async ({ draft }) => ({
      recipientId: draft.recipientId,
      to: draft.to,
      fingerprint: await fingerprintGmailDraft(
        draft,
        fingerprintAttachments
      ),
      raw: await buildGmailRawMessage(
        draft,
        attachments
      ),
    }))
  );

  return {
    count: preparedDrafts.length,
    rejectedCount: rejected.length,
    acceptedAttachmentCount: attachments.length,
    drafts: preparedDrafts,
    rejectedDrafts: rejected.map(
      ({ draft, validationMessages }) => ({
        recipientId: draft.recipientId,
        to: draft.to,
        validationMessages,
      })
    ),
  };
}
