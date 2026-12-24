# Outreach Assistant

**Turn spreadsheet contacts into personalized outreach—without repetitive copy-and-paste.**

[Explore the interactive demo](https://luminous-tulumba-6edb1a.netlify.app/demo) · [View the project landing page](https://luminous-tulumba-6edb1a.netlify.app/) · [Source code](https://github.com/lightsage88/outreach-assistant)

## Why I built it

As an opera singer and software developer, I frequently need to contact artistic administrators, agents, and casting teams. Each message needs personal details, the right recipient, and sometimes a résumé or headshot. Doing that manually is tedious and error-prone.

Outreach Assistant is a TypeScript/Next.js project that turns tab-separated contact lists into personalized, validated email drafts. Its public demo lets visitors explore the workflow using fictional contacts. Its private development workspace can create **Gmail drafts only**—it never sends messages.

## What it does

**Available in the public demo**
- Paste tab-separated (TSV) contacts, including custom spreadsheet columns.
- Edit and validate individual contacts; see which records need attention.
- Customize email subject and body templates with placeholders such as {{firstName}} and {{organization}}.
- Review individualized messages, including formatted Markdown and links.
- Export campaign data as CSV.
- Explore safely with fictional data; the demo does not connect to Gmail.

**Available in the local development workspace**
- Connect a Gmail account using OAuth.
- Attach a PDF résumé and an image headshot to a prepared message.
- Save individual personalized **Gmail drafts**, without sending email.
- Use MongoDB reservations keyed by Gmail account and SHA-256 message fingerprint to prevent competing requests from creating the same draft concurrently.
- Record completed and uncertain draft operations, rather than blindly retrying an outcome that might already have succeeded.
- Retain campaign input and browser-side draft receipts locally.

**Not yet implemented:** one-click multi-recipient Gmail draft creation, campaign-level progress/recovery, and a publicly authenticated private workspace.

## Engineering highlights

| Technology | Role |
| --- | --- |
| Next.js, React, TypeScript | App Router, reusable campaign editor, and typed server APIs |
| Zod | Server-side request validation |
| Papa Parse, Lodash | Spreadsheet parsing and data transformation |
| Gmail API, Google OAuth, Nodemailer | Authenticated draft creation and MIME message construction |
| MongoDB (Railway) | Atomic reservations and Gmail draft operation tracking |
| Jest, React Testing Library | Unit and UI tests |
| Netlify | Public project landing page and interactive demo |

Key design choices:

- **Separation of concerns:** parsing, validation, template rendering, MIME preparation, Gmail access, and database operations live in distinct modules.
- **Server authority:** the server validates incoming drafts and computes its own fingerprint, including attachment contents; it does not trust a client-provided fingerprint.
- **Duplicate protection:** a MongoDB unique index on account identity and message fingerprint permits only one reservation for a given account and draft. This is not a guarantee of exactly-once execution across Gmail and MongoDB.
- **Conservative failure handling:** if Gmail's response is uncertain, the app records an uncertain operation and does not automatically create another copy.
- **Privacy boundary:** the hosted demo uses fictional contacts and does not expose Gmail or database credentials.

## Run locally

Prerequisites: a Node.js version supported by Next.js 16 and npm.

~~~bash
git clone https://github.com/lightsage88/outreach-assistant.git
cd outreach-assistant
npm install
npm run dev
~~~

Open http://localhost:3000/demo for the fictional-contact demo, or http://localhost:3000/workspace for the development-only private workspace.

For Gmail or MongoDB development, copy the variable names in **.env.example** into a local **.env.local** and supply your own credentials:

- GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET
- GOOGLE_REDIRECT_URI
- SESSION_PASSWORD (at least 32 characters)
- MONGODB_URI (a MongoDB connection string accessible from your machine)

Never commit **.env.local** or share live database/OAuth secrets. Local Gmail integration also requires an appropriately configured Google OAuth application and a running MongoDB database.

## Checks

~~~bash
npm test -- --runInBand
npx tsc --noEmit
npm run lint
npm run build
~~~

## Project structure

- **src/components/OutreachWorkspace.tsx** — campaign editing, validation feedback, and previews
- **src/lib/** — spreadsheet parsing, templating, attachment validation, and draft preparation
- **src/lib/server/** — Gmail OAuth, MongoDB connection, draft reservation/tracking, and Gmail API calls
- **src/app/api/gmail/** — development-only Gmail preparation/creation endpoints
- **src/app/demo/** — public fictional-data demo
- **src/app/workspace/** — local development-only private workspace

## Coming next

1. Automated tests of duplicate handling and ambiguous Gmail outcomes.
2. Multi-recipient draft creation with progress and per-recipient results.
3. Safe recovery/reconciliation of interrupted campaigns.
4. UI polish, stronger documentation, and a clear personal portfolio case study.
5. Optional research assistance for validating professional contacts.

The public demo is intentionally separate from the private Gmail workflow. Production Gmail functionality would require additional authentication and security work.

## About the developer

Created by **Adrian Rosales**, a software developer and professional opera singer.

[GitHub](https://github.com/lightsage88) · [Developer portfolio](https://adrian-rosales.tech) · [Performing arts site](https://adrian-rosales.art)
