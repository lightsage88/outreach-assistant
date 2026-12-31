import { getConnectedGmailAccountKey } from
  "@/lib/server/getConnectedGmailAccountKey";

import { getDraftOperation } from
  "@/lib/server/gmailDraftOperations";

import { listReconciliationReviews } from
  "@/lib/server/reconciliationReviewStore";

import { GmailNotConnectedError } from
  "@/lib/server/createGmailDraft";

export async function GET(request: Request) {
  // Private development-only Gmail functionality.
  if (process.env.NODE_ENV !== "development") {
    return new Response("Not found", { status: 404 });
  }

  const fingerprint = new URL(request.url)
    .searchParams.get("fingerprint");

  if (!fingerprint || !/^[a-f0-9]{64}$/.test(fingerprint)) {
    return Response.json(
      { error: "A valid fingerprint is required." },
      { status: 400 }
    );
  }

  try {
    // Never accept the Gmail account identity
    // as a query parameter from the browser.
    const accountKey = await getConnectedGmailAccountKey();

    const operation = await getDraftOperation(
      accountKey,
      fingerprint
    );

    if (!operation) {
      return Response.json(
        { error: "Operation not found." },
        { status: 404 }
      );
    }

    const reviews = await listReconciliationReviews(
      accountKey,
      fingerprint
    );

    return Response.json(
      { fingerprint, reviews },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    if (error instanceof GmailNotConnectedError) {
      return Response.json(
        { error: "Connect Gmail first." },
        { status: 401 }
      );
    }

    console.error(
      "Unable to retrieve reconciliation reviews:",
      error
    );

    return Response.json(
      { error: "Unable to retrieve review history." },
      { status: 500 }
    );
  }
}
