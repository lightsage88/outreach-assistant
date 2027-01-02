
import { google } from "googleapis";
import {
  compareGmailDraftAttachments,
  type AttachmentComparison,
} from "@/lib/server/compareGmailDraftAttachments";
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

import {
  compareGmailDraftRecipient,
} from "@/lib/server/compareGmailDraftRecipient";

import {
  evaluateDraftCandidate,
  type CandidateEvidence,
} from "@/lib/server/evaluateDraftCandidate";


export async function GET(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return new Response("Not found", { status: 404 });
  }

  const searchParams = new URL(request.url).searchParams;
  const fingerprint = searchParams.get("fingerprint");
  const pageToken = searchParams.get("pageToken");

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
      maxResults: 10,
      ...(pageToken ? { pageToken } : {}),
    });

    // Step 5: Retrieve headers for a small number of candidates.
    const listedDrafts = response.data.drafts ?? [];

    const candidates = [];
        
    for (const draft of listedDrafts) {
      if (!draft.id) continue;

      // 1. Retrieve inexpensive message headers.
      const details = await gmail.users.drafts.get({
        userId: "me",
        id: draft.id,
        format: "metadata",
      });

      const headers =
        details.data.message?.payload?.headers ?? [];

      const getHeader = (name: string) =>
        headers.find(
          header => header.name?.toLowerCase() === name
        )?.value;

      const toHeader = getHeader("to");
      const subject = getHeader("subject");

      // 2. Compare the recipient and subject.
      const recipientComparison =
        compareGmailDraftRecipient(
          toHeader,
          operation.snapshot.to
        );

      const subjectComparison: CandidateEvidence["subject"] =
        typeof subject !== "string"
          ? "unavailable"
          : subject.trim() === operation.snapshot.subject.trim()
            ? "match"
            : "different";

      // 3. Begin with unchecked body/attachments.
      const evidence: CandidateEvidence = {
        recipient: recipientComparison,
        subject: subjectComparison,
        body: "not-checked",
        attachments: "not-checked",
      };

      // Only fetch the full message for promising candidates.
      if (
        recipientComparison === "match" &&
        subjectComparison === "match"
      ) {
        const fullDraft = await gmail.users.drafts.get({
          userId: "me",
          id: draft.id,
          format: "full",
        });

        const message = fullDraft.data.message;

        evidence.body = compareGmailDraftBody(
          message?.payload,
          operation.snapshot.bodyMarkdown
        );

        // Only download attachments if the body matches.
        if (evidence.body === "match") {
          evidence.attachments =
            await compareGmailDraftAttachments(
              message?.payload,
              operation.snapshot.attachments,
              async attachmentId => {
                if (!message?.id) return null;

                const response =
                  await gmail.users.messages.attachments.get({
                    userId: "me",
                    messageId: message.id,
                    id: attachmentId,
                  });

                return response.data.data ?? null;
              }
            );
        }
      }

      // 4. Evaluate all four pieces of evidence.
      const verdict = evaluateDraftCandidate(evidence);

      candidates.push({
        draftId: draft.id,
        messageId: details.data.message?.id,
        subjectLine: subject ?? null,
        subjectMatches: subjectComparison === "match",
        ...evidence,
        verdict,
      });
    }


    return Response.json(
      {
        fingerprint,
        recipient,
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

    console.error("Draft candidate lookup failed:", error);

    return Response.json(
      { error: "Unable to search Gmail drafts." },
      { status: 502 }
    );
  }
}
