
import {
  createGmailDraft,
  GmailNotConnectedError,
} from "@/lib/server/createGmailDraft";

import {
  prepareGmailMessages,
  InvalidPreparationError,
} from "@/lib/server/prepareGmailMessages";

import {
  getDraftOperation,
  reserveDraftOperation,
  markDraftOperationCreated,
  markDraftOperationUncertain,
} from "@/lib/server/gmailDraftOperations";

import {
  getConnectedGmailAccountKey,
} from "@/lib/server/getConnectedGmailAccountKey";

const MAX_REQUEST_BYTES = 12 * 1024 * 1024;

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return new Response("Not found", { status: 404 });
  }

  const origin = request.headers.get("origin");
  const expectedOrigin = new URL(request.url).origin;

  if (origin !== expectedOrigin) {
    return Response.json(
      { error: "Invalid request origin." },
      { status: 403 }
    );
  }

  if (
    !request.headers
      .get("content-type")
      ?.startsWith("multipart/form-data")
  ) {
    return Response.json(
      { error: "Expected multipart form data." },
      { status: 415 }
    );
  }

  const contentLength = request.headers.get(
    "content-length"
  );

  if (
    contentLength &&
    Number(contentLength) > MAX_REQUEST_BYTES
  ) {
    return Response.json(
      { error: "Request is too large." },
      { status: 413 }
    );
  }

  try {
    // 1. Validate and prepare exactly one message.
    const prepared = await prepareGmailMessages(
      await request.formData()
    );

    if (
      prepared.count !== 1 ||
      prepared.rejectedCount !== 0
    ) {
      return Response.json(
        { error: "Exactly one valid draft is required." },
        { status: 400 }
      );
    }

    const draft = prepared.drafts[0];

    // 2. Identify the authenticated Gmail account.
    const accountKey =
      await getConnectedGmailAccountKey();

    // 3. Attempt an atomic reservation in MongoDB.
    const reservation = await reserveDraftOperation({
      accountKey,
      fingerprint: draft.fingerprint,
      recipientEmail: draft.to,
      snapshot: draft.snapshot,
    });

    if (reservation === "already-exists") {
      const existing = await getDraftOperation(
        accountKey,
        draft.fingerprint
      );

      const message = existing?.status === "created"
        ? "This exact Gmail draft was already created."
        : (
            "This Gmail draft already has an operation " +
            "record. Its result may be pending or " +
            "uncertain. Check Gmail Drafts."
          );

      return Response.json(
        {
          error: message,
          status: existing?.status ?? "unknown",
        },
        { status: 409 }
      );
    }

    // 4. Only the successful reservation reaches Gmail.
    let id: string;

    try {
      id = await createGmailDraft(draft.raw);
    } catch (error) {
      // A thrown error does not prove Gmail did nothing.
      console.error(
        "Gmail draft creation outcome uncertain:",
        error
      );

      try {
        await markDraftOperationUncertain(
          accountKey,
          draft.fingerprint
        );
      } catch (trackingError) {
        console.error(
          "Unable to record uncertain operation:",
          trackingError
        );
      }

      return Response.json(
        {
          error:
            "Gmail draft creation could not be confirmed. " +
            "Check Gmail Drafts before taking further action.",
          status: "uncertain",
        },
        { status: 502 }
      );
    }

    // 5. Gmail returned a draft ID. Persist success.
    try {
      await markDraftOperationCreated(
        accountKey,
        draft.fingerprint,
        id
      );
    } catch (error) {
      console.error(
        "Gmail draft created but tracking update failed:",
        error
      );

      // Don't tell the browser that Gmail creation failed.
      // We know Gmail returned a successful result.
      return Response.json(
        {
          id,
          created: true,
          fingerprint: draft.fingerprint,
          trackingWarning:
            "Draft created in Gmail, but its database " +
            "record could not be updated.",
        },
        { status: 201 }
      );
    }

    return Response.json(
      {
        id,
        created: true,
        fingerprint: draft.fingerprint,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    if (error instanceof InvalidPreparationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    if (error instanceof GmailNotConnectedError) {
      return Response.json(
        { error: error.message },
        { status: 401 }
      );
    }

    console.error("Draft creation request failed:", error);

    return Response.json(
      { error: "Unable to process Gmail draft request." },
      { status: 502 }
    );
  }
}
