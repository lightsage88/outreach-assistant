
import { google } from "googleapis";

import { compareGmailDraftRecipient } from
  "@/lib/server/compareGmailDraftRecipient";
import { getConnectedGmailAccountKey } from
  "@/lib/server/getConnectedGmailAccountKey";
import { getDraftOperation } from
  "@/lib/server/gmailDraftOperations";
import { getGmailSession } from
  "@/lib/server/gmailSession";
import { createGoogleOAuthClient } from
  "@/lib/server/googleOAuth";
import { GmailNotConnectedError } from
  "@/lib/server/createGmailDraft";
import { compareGmailDraftBody } from
  "@/lib/server/compareGmailDraftBody";
import { compareGmailDraftAttachments } from
  "@/lib/server/compareGmailDraftAttachments";
import {
  evaluateDraftCandidate,
  type CandidateEvidence,
} from "@/lib/server/evaluateDraftCandidate";

export async function GET(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return new Response("Not found", { status: 404 });
  }

  const params = new URL(request.url).searchParams;
  const fingerprint = params.get("fingerprint");
  const pageToken = params.get("pageToken");

  if (!fingerprint || !/^[a-f0-9]{64}$/.test(fingerprint)) {
    return Response.json(
      { error: "A valid fingerprint is required." },
      { status: 400 }
    );
  }

  if (
    pageToken !== null &&
    (!pageToken.trim() || pageToken.length > 2048)
  ) {
    return Response.json(
      { error: "Invalid page token." },
      { status: 400 }
    );
  }

  try {
    const accountKey = await getConnectedGmailAccountKey();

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

    const snapshot = operation.snapshot;

    if (!snapshot?.to || typeof snapshot.subject !== "string") {
      return Response.json(
        { error: "This operation has no usable snapshot." },
        { status: 409 }
      );
    }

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

    // Only retrieve messages bearing Gmail's SENT label.
    const response = await gmail.users.messages.list({
      userId: "me",
      labelIds: ["SENT"],
      q: `to:${snapshot.to}`,
      maxResults: 10,
      ...(pageToken ? { pageToken } : {}),
    });

    const candidates = [];

    for (const message of response.data.messages ?? []) {
      const messageId = message.id;
      if (!messageId) continue;
      // Read only the headers needed for this first stage.  
      const details = await gmail.users.messages.get({
        userId: "me",
        id: messageId,
        format: "metadata",
        metadataHeaders: ["To", "Subject"],
      });

      const headers = details.data.payload?.headers ?? [];

      const getHeader = (name: string) =>
        headers.find(
          header => header.name?.toLowerCase() === name
        )?.value;

      const toHeader = getHeader("to");
      const subject = getHeader("subject");

      const recipientComparison =
        compareGmailDraftRecipient(
          toHeader,
          snapshot.to
        );

      const subjectComparison: CandidateEvidence["subject"] =
        typeof subject !== "string"
          ? "unavailable"
          : subject.trim() === snapshot.subject.trim()
            ? "match"
            : "different";

      // Begin with the evidence we already know.
      const evidence: CandidateEvidence = {
        recipient: recipientComparison,
        subject: subjectComparison,
        body: "not-checked",
        attachments: "not-checked",
      };

      // Only examine full content when the headers match.
      if (
        recipientComparison === "match" &&
        subjectComparison === "match"
      ) {
        const fullMessage = await gmail.users.messages.get({
          userId: "me",
          id: messageId,
          format: "full",
        });

        const payload = fullMessage.data.payload;

        evidence.body = compareGmailDraftBody(
          payload,
          snapshot.bodyMarkdown
        );

        // Only examine attachments when the body matches.
        if (evidence.body === "match") {
          evidence.attachments =
            await compareGmailDraftAttachments(
              payload,
              snapshot.attachments,
              async attachmentId => {
                const attachment =
                  await gmail.users.messages.attachments.get({
                    userId: "me",
                    messageId,
                    id: attachmentId,
                  });

                return attachment.data.data ?? null;
              }
            );
        }
      }

      const verdict = evaluateDraftCandidate(evidence);

      candidates.push({
        messageId,
        subjectLine: subject ?? null,
        ...evidence,
        verdict,
      });
    }

    return Response.json(
      {
        fingerprint,
        searchScope: "sent",
        comparisonLevel: "complete-candidate-evaluation",
        candidates,
        nextPageToken: response.data.nextPageToken ?? null,
        hasMore: Boolean(response.data.nextPageToken),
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

    console.error("Sent candidate lookup failed:", error);

    return Response.json(
      { error: "Unable to search sent messages." },
      { status: 502 }
    );
  }
}
