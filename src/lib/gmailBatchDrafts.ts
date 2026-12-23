import type { EmailDraft } from "@/app/types/emailDraft";
import type { AttachmentKind } from "@/lib/validateAttachment";

export const MAX_BATCH_DRAFTS = 25;

export type GmailDraftAttachments = Record<AttachmentKind, File | null>;

export type GmailBatchStatus =
  | "pending"
  | "saving"
  | "created"
  | "duplicate"
  | "failed"
  | "uncertain"
  | "not-attempted";

export type GmailBatchResult = {
  recipientId: string;
  to: string;
  status: GmailBatchStatus;
  message?: string;
  id?: string;
  fingerprint?: string;
  trackingWarning?: string;
  stopBatch?: boolean;
};

type SaveDraft = (
  draft: EmailDraft,
  attachments: GmailDraftAttachments
) => Promise<GmailBatchResult>;

type BatchOptions = {
  onUpdate?: (result: GmailBatchResult) => void;
  shouldStop?: () => boolean;
  saveDraft?: SaveDraft;
};

function readableError(
  data: unknown,
  fallback: string
): string {
  if (data && typeof data === "object" &&
      "error" in data && typeof data.error === "string") {
    return data.error;
  }
  return fallback;
}

// The API creates one Gmail DRAFT (never sends), protected by a
// per-account MongoDB fingerprint reservation.
export async function saveGmailDraftRequest(
  draft: EmailDraft,
  attachments: GmailDraftAttachments,
  fetcher: typeof fetch = fetch
): Promise<GmailBatchResult> {
  const identity = { recipientId: draft.recipientId, to: draft.to };
  const body = new FormData();
  body.append("drafts", JSON.stringify({ drafts: [draft] }));

  if (attachments.resume) body.append("resume", attachments.resume);
  if (attachments.headshot) body.append("headshot", attachments.headshot);

  let response: Response;
  try {
    response = await fetcher("/api/gmail/create-draft", {
      method: "POST",
      body,
    });
  } catch {
    // Network failures do not prove Gmail did not create a draft.
    return {
      ...identity,
      status: "uncertain",
      message: "Connection lost; check Gmail Drafts before attempting again.",
      stopBatch: true,
    };
  }

  let data: {
    id?: unknown;
    error?: unknown;
    status?: unknown;
    fingerprint?: unknown;
    trackingWarning?: unknown;
  };

  try {
    const payload: unknown = await response.json();
    data = payload && typeof payload === "object"
      ? (payload as typeof data)
      : {};
  } catch {
    return {
      ...identity,
      status: "uncertain",
      message: "Could not read Gmail's result. Check Drafts before retrying.",
      stopBatch: true,
    };
  }

  if (response.status === 409) {
    if (data.status === "created") {
      return {
        ...identity,
        status: "duplicate",
        message: readableError(data, "An identical draft already exists in Gmail."),
      };
    }
    return {
      ...identity,
      status: "uncertain",
      message: readableError(data, "A previous operation is pending or uncertain; check Gmail Drafts."),
      stopBatch: true,
    };
  }

  if (!response.ok) {
    const stopBatch =
      response.status === 401 ||
      response.status === 403 ||
      response.status === 429 ||
      response.status >= 500;

    const uncertain = response.status >= 500;
    return {
      ...identity,
      status: uncertain ? "uncertain" : "failed",
      message: readableError(
        data,
        uncertain
          ? "Draft creation may have succeeded. Check Gmail Drafts before retrying."
          : "Gmail rejected this draft."
      ),
      stopBatch,
    };
  }

  if (typeof data.id !== "string" || !data.id) {
    return {
      ...identity,
      status: "uncertain",
      message: "Gmail did not return a draft ID; check Gmail Drafts before retrying.",
      stopBatch: true,
    };
  }

  return {
    ...identity,
    status: "created",
    id: data.id,
    fingerprint: typeof data.fingerprint === "string" ? data.fingerprint : undefined,
    trackingWarning: typeof data.trackingWarning === "string" ? data.trackingWarning : undefined,
  };
}

export async function runGmailDraftBatch(
  drafts: EmailDraft[],
  attachments: GmailDraftAttachments,
  options: BatchOptions = {}
): Promise<GmailBatchResult[]> {
  if (drafts.length === 0 || drafts.length > MAX_BATCH_DRAFTS ||
      drafts.some(draft => !draft.isReady)) {
    throw new Error(`Select 1–${MAX_BATCH_DRAFTS} valid drafts for the batch.`);
  }

  const results: GmailBatchResult[] = [];
  const saveDraft = options.saveDraft ?? saveGmailDraftRequest;
  let stopped = false;

  for (const draft of drafts) {
    const identity = { recipientId: draft.recipientId, to: draft.to };

    if (stopped || options.shouldStop?.()) {
      const result: GmailBatchResult = {
        ...identity,
        status: "not-attempted",
        message: "Batch stopped before this recipient.",
      };
      results.push(result);
      options.onUpdate?.(result);
      continue;
    }

    options.onUpdate?.({ ...identity, status: "saving" });

    let result: GmailBatchResult;
    try {
      result = await saveDraft(draft, attachments);
    } catch {
      // Even a thrown exception cannot establish that Gmail did nothing.
      result = {
        ...identity,
        status: "uncertain",
        message: "Save outcome could not be confirmed. Check Gmail Drafts.",
        stopBatch: true,
      };
    }

    results.push(result);
    options.onUpdate?.(result);

    if (result.stopBatch || result.status === "uncertain") {
      stopped = true;
    }
  }

  return results;
}
