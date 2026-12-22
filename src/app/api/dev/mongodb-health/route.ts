import { getMongoClient } from "@/lib/server/mongodb";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new Response("Not found", { status: 404 });
  }

  try {
    const client = await getMongoClient();

    await client.db("admin").command({ ping: 1 });

    return Response.json({
      connected: true,
    });
  } catch (error) {
    console.error("MongoDB health check failed:", error);

    return Response.json(
      { connected: false },
      { status: 503 }
    );
  }
}
