# Safe Gmail batch drafts (local-only MVP)

The public `/demo` does not connect to Gmail. This workflow is only available in the **development-only** private workspace (`/workspace`) after you connect your Gmail account and configure MongoDB.

## What happens

1. Import contacts, inspect/repair validation issues, and write the subject and message templates.
2. Attach a résumé or headshot if needed. The same attachments apply to each draft.
3. Confirm the displayed recipient count. **Only valid/ready drafts** participate, up to **25** per run.
4. Click **Create N Gmail Drafts** and approve the browser confirmation. **No emails are sent**.
5. The client calls the existing `/api/gmail/create-draft` endpoint **one recipient at a time**; the server reserves the draft fingerprint in MongoDB for that Gmail account, creates a Gmail *draft*, and returns a receipt.
6. The status list reports **created**, **duplicate**, **failed**, **uncertain**, or **not attempted** for each recipient. You can request **Stop after current draft** while the queue is running.
7. After completion, **review drafts directly in Gmail** before manually sending anything.

## Why one at a time

The server already uses an atomic MongoDB reservation to block exact duplicates per Gmail account. Reusing that single-draft API keeps the reservation logic authoritative and limits the number of uncertain outcomes when a network or Gmail error occurs.

- **Created:** Gmail returned a draft ID. A browser receipt is also stored when the server returns a fingerprint.
- **Duplicate:** The server confirmed this exact draft was created earlier. The queue skips it and continues.
- **Failed:** The server explicitly rejected the request (for example, validation failure). Depending on the HTTP status the queue may continue to the next recipient.
- **Uncertain:** Network error, unconfirmed server error, malformed response, or pending reservation. **Stop the queue**; check Gmail Drafts and MongoDB state rather than retrying automatically.
- **Not attempted:** The queue stopped before this recipient (manual stop or an earlier blocking failure).

**Important:** Browser receipts are just a convenience; MongoDB remains the source of duplicate protection. Changing a message or attachment changes its fingerprint, and a different Gmail account has a different reservation namespace.

## Local smoke test

```bash
git fetch origin
git switch safe-sequential-gmail-batch-drafts
npm install
npm test -- --runInBand
npx tsc --noEmit
npm run lint
npm run build
npm run dev
```

Visit `http://localhost:3000/workspace`.

- Start with **two contacts you control** and no attachments. Confirm two drafts appear in Gmail (not Sent).
- Run the **same** batch again. Confirm both are reported as already existing, and no additional drafts appear.
- Change only one message body; confirm that the changed draft may be created once while the identical one is still blocked.
- Try a list with one invalid recipient; it must **not** receive a request.
- Test **Stop after current draft** on a small batch; confirm unattempted entries are labeled and no further requests start.
- Remove your Gmail connection and confirm the batch button is unavailable.
- Check `/demo` and the production deployment: **no Gmail create action** should be present or usable.

The queue has automated unit tests for sequential execution, duplicate results, stop requests, bounded input, and unknown/error responses. This PR still needs the local commands above and the real Gmail smoke test before merge.

## Limitations

- This is not an email-sending service. Draft review and sending remain **manual in Gmail**.
- A client disconnection after Gmail commits a draft may produce an uncertain result; **never blind-retry** that recipient.
- Batch results are shown for the current tab session. Browser receipts survive reload when localStorage is available, but are not a full audit-log UI.
- The workflow is intentionally limited to 25 ready drafts per run and one active queue.
