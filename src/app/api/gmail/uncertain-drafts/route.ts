import { getConnectedGmailAccountKey } from "@/lib/server/getConnectedGmailAccountKey";
import { listUncertainDraftOperations } from "@/lib/server/gmailDraftOperations";
import { GmailNotConnectedError } from "@/lib/server/createGmailDraft";

export async function GET() {
    // Keep private Gmail functionality off our public site
    if (process.env.NODE_ENV !== "development") {
        return new Response("Not found", { status: 404 });
    }

    try {
        // Which Gmail account is connected?
        const accountKey = await getConnectedGmailAccountKey();

        // Find only its uncertain operations
        const operations = await listUncertainDraftOperations(accountKey);

        return Response.json(
            {operations},
            {
                headers: {
                    "Cache-Control": "no-store",
                },
            }
        );

    } catch (error) {
        if (error instanceof GmailNotConnectedError) {
            return Response.json(
                {error: "Connect Gmail first."},
                {status: 401}
            );
        }

        console.error("Unable to retrieve uncertain drafts:", error);

        return Response.json(
            {error: "Unable to retrieve uncertain drafts."},
            {status: 500}
        );
    }
}