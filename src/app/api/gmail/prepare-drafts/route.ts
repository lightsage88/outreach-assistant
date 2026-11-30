
import {
  prepareGmailMessages,
  InvalidPreparationError,
} from "@/lib/server/prepareGmailMessages";

const MAX_REQUEST_BYTES = 12 * 1024 * 1024;

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return Response.json(
      { error: "Unavailable in the public demo." },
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
    const result = await prepareGmailMessages(
      await request.formData()
    );

    return Response.json(result);
  } catch (error) {
    if (error instanceof InvalidPreparationError) {
      return Response.json(
        { error: error.message },
        { status: error.status }
      );
    }

    return Response.json(
      { error: "Unable to prepare Gmail drafts." },
      { status: 500 }
    );
  }
}
