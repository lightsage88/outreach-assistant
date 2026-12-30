
import type { Collection } from "mongodb";

import { getDraftOperation } from "./gmailDraftOperations";
import { getMongoClient } from "./mongodb";
import {
  createReconciliationReviewEvent,
  type ReconciliationReviewEvent,
  type ReviewChoice,
} from "./reconciliationReview";

let collectionPromise:
  Promise<Collection<ReconciliationReviewEvent>> | undefined;

async function getReviewCollection() {
  if (!collectionPromise) {
    collectionPromise = (async () => {
      const client = await getMongoClient();

      const collection = client
        .db(process.env.MONGODB_DB_NAME || "outreach_assistant")
        .collection<ReconciliationReviewEvent>(
          "reconciliationReviewEvents"
        );

      await collection.createIndex(
        {
          accountKey: 1,
          fingerprint: 1,
          reviewedAt: -1,
        },
        {
          name: "reviews_by_account_and_fingerprint",
        }
      );

      return collection;
    })().catch(error => {
      collectionPromise = undefined;
      throw error;
    });
  }

  return collectionPromise;
}

type RecordReviewInput = {
  accountKey: string;
  fingerprint: string;
  choice: ReviewChoice;
  now?: Date;
};

export async function recordReconciliationReview(
  input: RecordReviewInput
): Promise<ReconciliationReviewEvent> {
  // Consult the actual operation instead of trusting a
  // status supplied by the caller.
  const operation = await getDraftOperation(
    input.accountKey,
    input.fingerprint
  );

  if (!operation) {
    throw new Error("Draft operation not found.");
  }

  // The existing factory performs structural validation.
  const event = createReconciliationReviewEvent({
    accountKey: input.accountKey,
    fingerprint: input.fingerprint,
    status: operation.status,
    choice: input.choice,
    now: input.now ?? new Date(),
  });

  const collection = await getReviewCollection();

  // Append a separate record.
  // Never overwrite the original Gmail operation.
  await collection.insertOne(event);

  return event;
}

export async function listReconciliationReviews(
  accountKey: string,
  fingerprint: string
): Promise<ReconciliationReviewEvent[]> {
  if (!accountKey.trim() || !/^[a-f0-9]{64}$/.test(fingerprint)) {
    throw new Error("Invalid review lookup.");
  }

  const collection = await getReviewCollection();

  return collection
    .find(
      { accountKey, fingerprint },
      { projection: { _id: 0 } }
    )
    .sort({ reviewedAt: -1 })
    .limit(50)
    .toArray();
}
