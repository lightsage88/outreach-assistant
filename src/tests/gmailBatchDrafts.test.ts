/**
 * @jest-environment node
 */

import type { EmailDraft } from "@/app/types/emailDraft";
import {
  MAX_BATCH_DRAFTS,
  runGmailDraftBatch,
  saveGmailDraftRequest,
} from "@/lib/gmailBatchDrafts";

const draft = (recipientId: string): EmailDraft => ({
  recipientId,
  to: recipientId + "@example.com",
  subject: "Hello",
  body: "A personalized message",
  isReady: true,
  validationMessages: [],
});

const attachments = { resume: null, headshot: null };

describe("sequential Gmail draft batches", () => {
  it("creates one draft at a time and reports each recipient", async () => {
    const order: string[] = [];
    const updates: string[] = [];
    let active = false;
    const saveDraft = jest.fn(async (item: EmailDraft) => {
      expect(active).toBe(false);
      active = true;
      order.push(item.recipientId);
      await Promise.resolve();
      active = false;
      return {
        recipientId: item.recipientId,
        to: item.to,
        status: "created" as const,
        id: "gmail-" + item.recipientId,
      };
    });

    const results = await runGmailDraftBatch(
      [draft("one"), draft("two"), draft("three")],
      attachments,
      {
        saveDraft,
        onUpdate: value => updates.push(value.recipientId + ":" + value.status),
      }
    );

    expect(order).toEqual(["one", "two", "three"]);
    expect(results.map(result => result.status)).toEqual([
      "created", "created", "created",
    ]);
    expect(updates).toEqual([
      "one:saving", "one:created",
      "two:saving", "two:created",
      "three:saving", "three:created",
    ]);
  });

  it("continues after a confirmed duplicate", async () => {
    const saveDraft = jest.fn()
      .mockResolvedValueOnce({
        recipientId: "one", to: "one@example.com", status: "duplicate",
      })
      .mockResolvedValueOnce({
        recipientId: "two", to: "two@example.com", status: "created", id: "new",
      });

    const results = await runGmailDraftBatch(
      [draft("one"), draft("two")],
      attachments,
      { saveDraft }
    );

    expect(results.map(result => result.status)).toEqual(["duplicate", "created"]);
    expect(saveDraft).toHaveBeenCalledTimes(2);
  });

  it("halts and leaves other drafts unattempted after an uncertain result", async () => {
    const saveDraft = jest.fn().mockResolvedValue({
      recipientId: "one",
      to: "one@example.com",
      status: "uncertain",
      stopBatch: true,
    });

    const results = await runGmailDraftBatch(
      [draft("one"), draft("two"), draft("three")],
      attachments,
      { saveDraft }
    );

    expect(results.map(result => result.status)).toEqual([
      "uncertain", "not-attempted", "not-attempted",
    ]);
    expect(saveDraft).toHaveBeenCalledTimes(1);
  });

  it("allows a stop request between individual draft operations", async () => {
    let stop = false;
    const saveDraft = jest.fn(async (item: EmailDraft) => {
      stop = true;
      return { recipientId: item.recipientId, to: item.to, status: "created" as const, id: "one" };
    });

    const results = await runGmailDraftBatch(
      [draft("one"), draft("two")],
      attachments,
      { saveDraft, shouldStop: () => stop }
    );

    expect(results.map(result => result.status)).toEqual(["created", "not-attempted"]);
    expect(saveDraft).toHaveBeenCalledTimes(1);
  });

  it("rejects oversized batches and invalid drafts without sending requests", async () => {
    const saveDraft = jest.fn();
    await expect(
      runGmailDraftBatch(Array.from(
        { length: MAX_BATCH_DRAFTS + 1 },
        (_, i) => draft(String(i))
      ), attachments, { saveDraft })
    ).rejects.toThrow(/valid drafts/);

    await expect(
      runGmailDraftBatch([{ ...draft("one"), isReady: false }], attachments, { saveDraft })
    ).rejects.toThrow(/valid drafts/);

    expect(saveDraft).not.toHaveBeenCalled();
  });
});

describe("single-draft API responses", () => {
  function mockResponse(status: number, data: object) {
    return jest.fn().mockResolvedValue({
      status,
      ok: status >= 200 && status < 300,
      json: async () => data,
    }) as unknown as typeof fetch;
  }

  it("sends only one draft to the existing draft endpoint", async () => {
    const fetcher = mockResponse(201, { id: "draft-123", fingerprint: "fingerprint-123" });
    const result = await saveGmailDraftRequest(draft("one"), attachments, fetcher);
    expect(result.status).toBe("created");
    expect(result.fingerprint).toBe("fingerprint-123");
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, options] = (fetcher as jest.Mock).mock.calls[0];
    expect(url).toBe("/api/gmail/create-draft");
    expect(options.method).toBe("POST");
    expect(JSON.parse((options.body as FormData).get("drafts") as string).drafts)
      .toHaveLength(1);
  });

  it("treats a server-confirmed duplicate as skipped", async () => {
    const result = await saveGmailDraftRequest(draft("one"), attachments,
      mockResponse(409, { status: "created", error: "Already exists" }));
    expect(result.status).toBe("duplicate");
    expect(result.stopBatch).toBeUndefined();
  });

  it("stops after authentication or rate-limit failures", async () => {
    for (const status of [401, 429]) {
      const result = await saveGmailDraftRequest(
        draft("one"),
        attachments,
        mockResponse(status, { error: "Connection or quota unavailable" })
      );
      expect(result.status).toBe("failed");
      expect(result.stopBatch).toBe(true);
    }
  });

  it("halts on pending duplicate, server uncertainty, and network error", async () => {
    const pending = await saveGmailDraftRequest(draft("one"), attachments,
      mockResponse(409, { status: "pending" }));
    const serverFailure = await saveGmailDraftRequest(draft("two"), attachments,
      mockResponse(502, { error: "Could not confirm." }));
    const networkFailure = await saveGmailDraftRequest(
      draft("three"),
      attachments,
      jest.fn().mockRejectedValue(new Error("connection lost")) as unknown as typeof fetch
    );

    expect([pending.status, serverFailure.status, networkFailure.status])
      .toEqual(["uncertain", "uncertain", "uncertain"]);
    expect([pending.stopBatch, serverFailure.stopBatch, networkFailure.stopBatch])
      .toEqual([true, true, true]);
  });
});
