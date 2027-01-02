/* eslint-disable @typescript-eslint/no-require-imports --
   This QA utility is intentionally executed by Node as CommonJS.
*/
const { MongoClient } = require("mongodb");
const { createHash } = require("node:crypto");

const QA_DB = "outreach_assistant_qa";
const FIXTURE_TAG = "reconciliation-e2e-qa-v1";

const action = process.argv[2];
const dbName = process.env.MONGODB_DB_NAME;
const accountKey = process.env.QA_GMAIL_ACCOUNT
  ?.trim()
  .toLowerCase();

if (dbName !== QA_DB) {
  throw new Error(
    `Refusing to run: MONGODB_DB_NAME must be ${QA_DB}`
  );
}

if (!process.env.MONGODB_URI || !accountKey) {
  throw new Error(
    "MONGODB_URI and QA_GMAIL_ACCOUNT are required."
  );
}

if (!["seed", "cleanup"].includes(action)) {
  throw new Error("Use either 'seed' or 'cleanup'.");
}

const fingerprint = createHash("sha256")
  .update(`${FIXTURE_TAG}:${accountKey}`)
  .digest("hex");

async function main() {
  const client = new MongoClient(process.env.MONGODB_URI);

  try {
    await client.connect();

    const db = client.db(QA_DB);
    const operations = db.collection("gmailDraftOperations");
    const reviews = db.collection("reconciliationReviewEvents");

    const identity = { accountKey, fingerprint };

    if (action === "cleanup") {
      const removedReviews = await reviews.deleteMany({
        ...identity,
        qaFixture: FIXTURE_TAG,
      });

      const removedOperations = await operations.deleteMany({
        ...identity,
        qaFixture: FIXTURE_TAG,
      });

      console.log("QA cleanup complete.", {
        reviews: removedReviews.deletedCount,
        operations: removedOperations.deletedCount,
      });
      return;
    }

    if (
      await operations.findOne(identity) ||
      await reviews.findOne(identity)
    ) {
      throw new Error(
        "Fixture already exists. Clean it up before reseeding."
      );
    }

    const now = new Date();
    const recipient = "qa-recipient@example.invalid";

    await operations.insertOne({
      ...identity,
      qaFixture: FIXTURE_TAG,
      recipientEmail: recipient,
      status: "uncertain",
      snapshot: {
        to: recipient,
        subject: "QA: Review history test",
        bodyMarkdown: "Synthetic message for QA testing.",
        attachments: [],
      },
      createdAt: now,
      updatedAt: now,
    });

    await reviews.insertOne({
      ...identity,
      qaFixture: FIXTURE_TAG,
      reviewedAt: now.toISOString(),
      choice: {
        kind: "keep-uncertain",
        note: "Synthetic QA review. No Gmail operation performed.",
      },
    });

    console.log("QA fixture created successfully.");
    console.log("Fingerprint:", fingerprint);
  } finally {
    await client.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
