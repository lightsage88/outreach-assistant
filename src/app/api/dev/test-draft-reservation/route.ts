import {
  getDraftOperationsCollection,
  reserveDraftOperation,
} from "@/lib/server/gmailDraftOperations";

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return new Response("Not found", { status: 404 });
  }

  // Only accept requests from our own local app.
  if (
    request.headers.get("origin") !==
    new URL(request.url).origin
  ) {
    return Response.json(
      { error: "Invalid request origin." },
      { status: 403 }
    );
  }

  // Unique test fingerprint. No real email is used.
  const input = {
    accountKey: "development-test",
    fingerprint: crypto.randomUUID(),
    recipientEmail: "test@example.invalid",
  };

  try {
    // Simulate two requests arriving at the same time.
    const results = await Promise.all([
      reserveDraftOperation(input),
      reserveDraftOperation(input),
    ]);

    const passed =
      results.filter(r => r === "reserved").length === 1 &&
      results.filter(r => r === "already-exists").length === 1;

    return Response.json(
      { passed, results },
      { status: passed ? 200 : 500 }
    );
  } catch (error) {
    console.error("Draft reservation test failed:", error);

    return Response.json(
      { passed: false },
      { status: 503 }
    );
  } finally {
    // Remove the temporary test record.
    try {
      const collection =
        await getDraftOperationsCollection();

      await collection.deleteOne({
        accountKey: input.accountKey,
        fingerprint: input.fingerprint,
      });
    } catch (error) {
      console.error("Test cleanup failed:", error);
    }
  }
}
