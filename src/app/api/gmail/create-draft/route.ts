
import {
  createGmailDraft,
  GmailNotConnectedError,
} from "@/lib/server/createGmailDraft";

import {
  prepareGmailMessages,
  InvalidPreparationError,
} from "@/lib/server/prepareGmailMessages";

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

  const contentLength =
    request.headers.get("content-length");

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

    const id = await createGmailDraft(
      prepared.drafts[0].raw
    );

    return Response.json(
      { id, created: true },
      {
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

    return Response.json(
      { error: "Unable to save Gmail draft." },
      { status: 502 }
    );
  }
}
