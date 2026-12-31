
import {
  MongoServerError,
  type Collection,
} from "mongodb";

import { getMongoClient } from "./mongodb";

export type GmailDraftSnapshot = {
  to: string;
  subject: string;
  bodyMarkdown: string;
  attachments: Array<{
    kind: "resume" | "headshot";
    filename: string;
    contentType: string;
    size: number;
    sha256: string;
  }>;
}

export type GmailDraftOperation = {
  accountKey: string;
  fingerprint: string;
  recipientEmail: string;
  status: "reserved" | "created" | "uncertain";
  gmailDraftId?: string;
  createdAt: Date;
  updatedAt: Date;
  snapshot?: GmailDraftSnapshot;
};

let collectionPromise:
  Promise<Collection<GmailDraftOperation>> | undefined;

export function getDraftOperationsCollection() {
  if (!collectionPromise) {
    collectionPromise = (async () => {
      const client = await getMongoClient();

      const collection = client
        .db(process.env.MONGODB_DB_NAME || "outreach_assistant")
        .collection<GmailDraftOperation>(
          "gmailDraftOperations"
        );

      // Only one operation per Gmail account
      // and message fingerprint.
      await collection.createIndex(
        { accountKey: 1, fingerprint: 1 },
        {
          unique: true,
          name: "unique_account_fingerprint",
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

type ReservationInput = Pick<
  GmailDraftOperation,
  "accountKey" | "fingerprint" | "recipientEmail" | "snapshot"
>;

export async function reserveDraftOperation(
  input: ReservationInput
): Promise<"reserved" | "already-exists"> {
  if (
    !input.accountKey ||
    !input.fingerprint ||
    !input.recipientEmail
  ) {
    throw new Error("Missing draft reservation fields.");
  }

  const collection = await getDraftOperationsCollection();
  const now = new Date();

  try {
    await collection.insertOne({
      ...input,
      status: "reserved",
      createdAt: now,
      updatedAt: now,
    });

    return "reserved";
  } catch (error) {
    // MongoDB duplicate-key error.
    if (
      error instanceof MongoServerError &&
      error.code === 11000
    ) {
      return "already-exists";
    }

    throw error;
  }
}


export async function getDraftOperation(
  accountKey: string,
  fingerprint: string
) {
  const collection = await getDraftOperationsCollection();
  return collection.findOne({
    accountKey,
    fingerprint,
  });
}

export async function markDraftOperationCreated(
  accountKey: string,
  fingerprint: string,
  gmailDraftId: string
): Promise<void> {
  const collection = await getDraftOperationsCollection();

  const result = await collection.updateOne(
    {
      accountKey,
      fingerprint,
      status: "reserved",
    },
    {
      $set: {
        status: "created",
        gmailDraftId,
        updatedAt: new Date(),
      },
    }
  );

  if (result.matchedCount !== 1) {
    throw new Error(
      "Could not confirm the draft operation in MongoDB."
    );
  }
}

export async function markDraftOperationUncertain(
  accountKey: string,
  fingerprint: string
): Promise<void> {
  const collection = await getDraftOperationsCollection();

  await collection.updateOne(
    {
      accountKey,
      fingerprint,
      status: "reserved",
    },
    {
      $set: {
        status: "uncertain",
        updatedAt: new Date(),
      },
    }
  );
}

export async function listUncertainDraftOperations(accountKey: string) {
  const collection = await getDraftOperationsCollection();

  return collection
    .find(
      {
        accountKey,
        status: "uncertain",
      },
      {
        projection: {
          _id: 0,
          fingerprint: 1,
          recipientEmail: 1,
          "snapshot.subject": 1,
          createdAt: 1,
          updatedAt: 1,
        },
      }
    )
    .sort({ updatedAt: -1 })
    .limit(25)
    .toArray();
}
