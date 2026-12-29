
import { google } from "googleapis";
import { compareGmailDraftBody } from
  "@/lib/server/compareGmailDraftBody";
import {
  getConnectedGmailAccountKey,
} from "@/lib/server/getConnectedGmailAccountKey";

import {
  getDraftOperation,
} from "@/lib/server/gmailDraftOperations";

import {
  getGmailSession,
} from "@/lib/server/gmailSession";

import {
  createGoogleOAuthClient,
} from "@/lib/server/googleOAuth";

import {
  GmailNotConnectedError,
} from "@/lib/server/createGmailDraft";

export async function GET(request: Request) {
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
    // Step 1: Identify the connected Gmail account.
    const accountKey =
      await getConnectedGmailAccountKey();

    // Step 2: Find its uncertain MongoDB operation.
    const operation = await getDraftOperation(
      accountKey,
      fingerprint
    );

    if (!operation || operation.status !== "uncertain") {
      return Response.json(
        { error: "Uncertain operation not found." },
        { status: 404 }
      );
    }

    // Old records might not have a snapshot.
    if (!operation.snapshot?.to) {
      return Response.json(
        { error: "This operation has no saved draft snapshot." },
        { status: 409 }
      );
    }

    // Step 3: Authenticate with Gmail.
    const session = await getGmailSession();
    const tokens = session.gmailTokens;

    if (!tokens?.accessToken && !tokens?.refreshToken) {
      throw new GmailNotConnectedError();
    }

    const auth = createGoogleOAuthClient();

    auth.setCredentials({
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      expiry_date: tokens.expiryDate,
    });

    const gmail = google.gmail({
      version: "v1",
      auth,
    });

    // Step 4: Search drafts by recipient.
    const recipient = operation.snapshot.to;

    const response = await gmail.users.drafts.list({
      userId: "me",
      q: `to:${recipient}`,
      maxResults: 50,
    });

    // Step 5: Retrieve headers for a small number of candidates.
    const listedDrafts = response.data.drafts ?? [];

    const candidates = [];

    for (const draft of listedDrafts.slice(0, 10)) {
      if (!draft.id) continue;

      const details = await gmail.users.drafts.get({
        userId: "me",
        id: draft.id,
        format: "metadata",
      });

      const headers =
        details.data.message?.payload?.headers ?? [];

      const subject =
        headers.find(
          header =>
            header.name?.toLowerCase() === "subject"
        )?.value ?? "";

            
      const subjectMatches =
        subject.trim() ===
        operation.snapshot.subject.trim();

      let bodyComparison:
        | "match"
        | "different"
        | "unavailable"
        | "not-checked" = "not-checked";

      if (subjectMatches) {
        // Only download the full message when
        // its subject passes the cheaper comparison.
        const fullDraft = await gmail.users.drafts.get({
          userId: "me",
          id: draft.id,
          format: "full",
        });

        bodyComparison = compareGmailDraftBody(
          fullDraft.data.message?.payload,
          operation.snapshot.bodyMarkdown
        );
      }

      candidates.push({
        draftId: draft.id,
        messageId: details.data.message?.id,
        subject,
        subjectMatches,
        bodyComparison,
      });
    }

    return Response.json(
      {
        fingerprint,
        recipient,
        comparisonLevel: "subject-and-body",
        candidates,
        hasMore:
          Boolean(response.data.nextPageToken) ||
          listedDrafts.length > 10,
      },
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

    console.error("Draft candidate lookup failed:", error);

    return Response.json(
      { error: "Unable to search Gmail drafts." },
      { status: 502 }
    );
  }
}
