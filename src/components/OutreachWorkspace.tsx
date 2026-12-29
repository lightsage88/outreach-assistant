"use client";
import { useEffect, useRef, useState } from "react";
import { saveCampaign, loadCampaign, clearCampaign } from "@/lib/schemas/campaignStorage";
import { groupBy } from "lodash";
import { parseRecipients } from "@/lib/parseRecipients";
import { validateRecipients } from "@/lib/validateRecipients";
import { renderTemplate } from "@/lib/renderTemplate";
import { buildEmailDrafts } from "@/lib/buildEmailDrafts";
import { buildEmailDraftCsv } from "@/lib/buildEmailDraftCsv";
import { demoCampaign } from "@/lib/demoCampaign";
import { renderEmailHtml } from "@/lib/renderHtmlEmail";
import { validateAttachment, type AttachmentKind } from "@/lib/validateAttachment";
import useLocalStorageState from "use-local-storage-state";
import { fingerprintGmailDraft } from "@/lib/fingerprintGmailDraft";
import {
  MAX_BATCH_DRAFTS,
  runGmailDraftBatch,
  type GmailBatchResult,
} from "@/lib/gmailBatchDrafts";
import styles from "./OutreachWorkspace.module.css";

import type { Recipient } from "@/app/types/recipient";

type OutreachWorkspaceProps = {
    mode?: "demo" | "private";
};

// a TS Union Type - variables of type EditableRecipientField
// can contain any one of those four strings, but nothing else
type EditableRecipientField = 
| "email"
| "firstName"
| "lastName"
| "organization"
| "greeting";

type GmailDraftReceipt = {
  id: string;
  savedAt: string;
};

export default function OutreachWorkspace({ mode = "private",}: OutreachWorkspaceProps) {
  const [input, setInput] = useState("");
  const [recipients, setRecipients] = useState<Recipient[]>(
    mode === "demo" ? demoCampaign.recipients : []
  );
  const [previewRecipientId, setPreviewRecipientId] = useState(
    mode === "demo"
      ? demoCampaign.recipients[0]?.id ?? ""
      : ""
  );
  const [error, setError] = useState("");
  // TODO: Placeholder subject and body templates for now
  const [subjectTemplate, setSubjectTemplate] = useState(
    mode === "demo"
      ? demoCampaign.subjectTemplate
      : "Introduction from {{firstName}}"
  );
  const [bodyTemplate, setBodyTemplate] = useState(
  mode === "demo"
    ? demoCampaign.bodyTemplate
    : "{{greeting}}\n\nI'm reaching out regarding an opportunity with {{organization}}."
);
  const [preparedDraftCount, setPreparedDraftCount] = useState<number | null>(null);
  const [gmailPreparationError, setGmailPreparationError] = useState("");
  const [isPreparingGmailDrafts, setIsPreparingGmailDrafts] = useState(false);
  const [campaignLoaded, setCampaignLoaded] = useState(mode === "demo");
  const [storageError, setStorageError] = useState("");
  const [attachments, setAttachments] = useState<
  Record<AttachmentKind, File | null>
>({
  resume: null,
  headshot: null,
});

const [attachmentError, setAttachmentError] = useState("");
const [gmailConnected, setGmailConnected] =
  useState<boolean | null>(null);

const [gmailConnectionError, setGmailConnectionError] =
  useState("");

  const [isSavingGmailDraft, setIsSavingGmailDraft] =
  useState(false);

const [savedGmailDraftId, setSavedGmailDraftId] =
  useState<string | null>(null);

const [gmailSaveError, setGmailSaveError] =
  useState("");

const [isSavingGmailBatch, setIsSavingGmailBatch] = useState(false);
const [isStoppingGmailBatch, setIsStoppingGmailBatch] = useState(false);
const [gmailBatchResults, setGmailBatchResults] = useState<GmailBatchResult[]>([]);
const [gmailBatchError, setGmailBatchError] = useState("");
const gmailBatchStopRequested = useRef(false);


const [draftReceipts, setDraftReceipts, {
  isPersistent: receiptsPersistent,
}] = useLocalStorageState<
  Record<string, GmailDraftReceipt>
>("outreach-assistant:gmail-draft-receipts:v1", {
  defaultValue: {},
});

// Guards against submitting twice before React
// finishes rendering the disabled button.
const gmailSaveInProgress = useRef(false);



useEffect(() => {
  if (mode !== "private") return;

  const controller = new AbortController();

  async function checkGmailConnection() {
    try {
      const response = await fetch("/api/gmail/status", {
        cache: "no-store",
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error("Unable to check Gmail connection.");
      }

      const result: { connected: boolean } =
        await response.json();

      if (!controller.signal.aborted) {
        setGmailConnected(result.connected);
      }
    } catch {
      if (!controller.signal.aborted) {
        setGmailConnectionError(
          "Unable to check Gmail connection."
        );
      }
    }
  }

  void checkGmailConnection();

  return () => controller.abort();
}, [mode]);


  useEffect(() => {
    if (mode !== "private") {
        //TODO: Calling setState synchronously can cause cascading renders that can hurt performance.
        setRecipients(demoCampaign.recipients);
        setSubjectTemplate(demoCampaign.subjectTemplate);
        setBodyTemplate(demoCampaign.bodyTemplate);
        setPreviewRecipientId(demoCampaign.recipients[0]?.id ?? "");
        setCampaignLoaded(true);
        return;
    }
    try {
      const saved = loadCampaign();
      if (saved) {
        setRecipients(saved.recipients)
        setSubjectTemplate(saved.subjectTemplate);
        setBodyTemplate(saved.bodyTemplate);
        setPreviewRecipientId(saved.recipients[0]?.id ?? "");
      }
    } catch {
      setStorageError("Unable to restore saved campaign.");
    } finally {
      setCampaignLoaded(true);
    }
  }, [mode])

  useEffect(() => {
    if (!campaignLoaded || mode === "demo") return;

    try {
      saveCampaign({
        version: 1,
        recipients,
        subjectTemplate,
        bodyTemplate
      });
      //TODO: Calling setState synchronously can cause cascading renders that can hurt performance.
      setStorageError("");
    } catch {
      setStorageError("Unable to save campaign locally.");
    }
  }, [campaignLoaded, recipients, subjectTemplate, bodyTemplate, mode]);

  // const previewRecipient = recipients[0];
  const previewRecipient = recipients.find(recipient => recipient.id === previewRecipientId) ?? recipients[0];
  // TODO: Make these into one function.
  const renderedSubject = previewRecipient ?
    renderTemplate(
      subjectTemplate,
      previewRecipient
    ) : "";

    const renderedBody = previewRecipient ?
    renderTemplate(
      bodyTemplate,
      previewRecipient
    ) : "";

  const handleResetDemo = () => {
    if (mode !== "demo") return;

    setRecipients(
      demoCampaign.recipients.map(recipient => ({
        ...recipient,
        customFields: recipient.customFields
        ? {...recipient.customFields}
        : undefined,
      }))
    );

    setSubjectTemplate(demoCampaign.subjectTemplate);
    setBodyTemplate(demoCampaign.bodyTemplate);
    setPreviewRecipientId(demoCampaign.recipients[0]?.id ?? "");

    setInput("");
    setError("");
    setPreparedDraftCount(null);
    setGmailPreparationError("");
    setAttachments({
      resume: null,
      headshot: null,
    });

    setAttachmentError("");
  }


const handleDisconnectGmail = async () => {
  setGmailConnectionError("");

  try {
    const response = await fetch("/api/gmail/status", {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error("Unable to disconnect Gmail.");
    }

    setGmailConnected(false);
  } catch (error) {
    setGmailConnectionError(
      error instanceof Error
        ? error.message
        : "Unable to disconnect Gmail."
    );
  }
};


  const handleAttachmentChange = (
    kind: AttachmentKind,
    file: File | undefined
  ) => {
    if (!file) return;

    const error = validateAttachment(file, kind);

    setAttachmentError(error ?? "");

    setAttachments(current => ({
      ...current,
      [kind]: error ? null : file,
    }));
  };

  const handleClearCampaign = () => {
    clearCampaign();
    setRecipients([]);
    setInput("");
    setPreviewRecipientId("");
    setSubjectTemplate("");
    setBodyTemplate("");
    setStorageError("");
    setAttachments({ resume: null, headshot: null });
    setAttachmentError("");
  }

  const handleDownloadReadyDrafts = () => {
    const csv = buildEmailDraftCsv(emailDrafts);
    // This takes your string and represents it as file-like data in browser memory
    const blob = new Blob(
      [csv],
      { type: "text/csv;charset=utf-8"

      }
    );
    // This creates a temporary URL pointing to blob
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "outreach-campaign.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const handleParse = () => {
    try {
      // Step 1: Convert spreadsheet text input into recipient objects
      const parsed = parseRecipients(input);
      // Step 2: Update our application state
      setRecipients(parsed);
      setPreviewRecipientId(parsed[0]?.id ?? "");
      setError("");
    } catch (err) {
      // If an error is caught, we clear the recipients and validation issues
      setRecipients([]);
      // and then we set an error message
      setError(
        err instanceof Error ? err.message : "Something went wrong while parsing."
      )
    }
  }

  const handleRecipientFieldChange = (
    recipientId: string,
    field: EditableRecipientField,
    value: string
  ) => {
    // React sees that instead of passing a new array to setRecipients, we are passing a function that takes the current state and returns a new state. 
    // This is important because it ensures that we are always working with the most up-to-date state, 
    // especially in cases where multiple updates might be happening in quick succession.
    // tl;dr: Don't trip, 'currentRecipients' is a standin for 'recipients'
    setRecipients(currentRecipients => 
      currentRecipients.map(recipient => 
        recipient.id === recipientId
        ? {
          ...recipient,
          [field]: value,
        }
        : recipient
      )
    );
  };

  const handlePrepareGmailDrafts = async () => {
    setIsPreparingGmailDrafts(true);
    setGmailPreparationError("");
    setPreparedDraftCount(null);

        try {
          const formData = new FormData();

    formData.append(
      "drafts",
      JSON.stringify({ drafts: emailDrafts })
    );

    if (attachments.resume) {
      formData.append("resume", attachments.resume);
    }

    if (attachments.headshot) {
      formData.append("headshot", attachments.headshot);
    }
      const response = await fetch("/api/gmail/prepare-drafts",
        {
          method: "POST",
          body: formData,
        }
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ??
        "Unable to prepare Gmail drafts."
        )
      }

      setPreparedDraftCount(result.count);

    } catch (error) {
      setGmailPreparationError(
        error instanceof Error ? error.message : "Unable to prepare Gmail drafts."
      );
    } finally {
      setIsPreparingGmailDrafts(false);
    }
  }



const handleSaveSelectedDraft = async () => {
  if (gmailSaveInProgress.current) return;

  const selectedDraft = emailDrafts.find(
    draft => draft.recipientId === previewRecipient?.id
  );

  if (!selectedDraft?.isReady) {
    setGmailSaveError(
      "Select a recipient with a valid email draft."
    );
    return;
  }

  gmailSaveInProgress.current = true;
  setIsSavingGmailDraft(true);
  setGmailSaveError("");
  setSavedGmailDraftId(null);

  try {
    // Identify this exact message and its attachments.
    const fingerprint = await fingerprintGmailDraft(
      selectedDraft,
      attachments
    );

    // Read any previous receipt from persisted React state.
    const previous = draftReceipts[fingerprint];

    const confirmationMessage = previous
  ? (
      `Your browser remembers an identical Gmail draft ` +
      `saved on ${new Date(previous.savedAt).toLocaleString()}.\n\n` +
      `Continue checking with the server? ` +
      `It will block duplicates for the same Gmail account.`
    )
  : (
      `Save a Gmail draft addressed to ` +
      `${selectedDraft.to}?\n\n` +
      `No email will be sent.`
    );

    if (!window.confirm(confirmationMessage)) {
      return;
    }

    const formData = new FormData();

    formData.append(
      "drafts",
      JSON.stringify({ drafts: [selectedDraft] })
    );

    if (attachments.resume) {
      formData.append("resume", attachments.resume);
    }

    if (attachments.headshot) {
      formData.append("headshot", attachments.headshot);
    }

    // The server prepares the message and creates
    // the actual Gmail draft in one request.
    const response = await fetch(
      "/api/gmail/create-draft",
      {
        method: "POST",
        body: formData,
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error ?? "Unable to save Gmail draft."
      );
    }

    if (
      typeof result.id !== "string" ||
      !result.id
    ) {
      throw new Error(
        "Gmail did not return a draft ID."
      );
    }

    // Gmail successfully created the draft.
    setSavedGmailDraftId(result.id);
    
    if (result.trackingWarning) {
      setGmailSaveError(result.trackingWarning);
    }

    // Remember the receipt using our installed library.
    setDraftReceipts(current => ({
      ...current,
      [fingerprint]: {
        id: result.id,
        savedAt: new Date().toISOString(),
      },
    }));
  } catch (error) {
    setGmailSaveError(
      error instanceof Error
        ? error.message
        : "Unable to save Gmail draft."
    );
  } finally {
    gmailSaveInProgress.current = false;
    setIsSavingGmailDraft(false);
  }
};


  const handleSaveGmailBatch = async () => {
    // This ref is shared with the single-draft button to prevent overlapping saves.
    if (gmailSaveInProgress.current) return;

    const readyDrafts = emailDrafts.filter(draft => draft.isReady);

    if (!gmailConnected) {
      setGmailBatchError("Connect Gmail before creating a batch of drafts.");
      return;
    }
    if (readyDrafts.length === 0 || readyDrafts.length > MAX_BATCH_DRAFTS) {
      setGmailBatchError(
        `Select between 1 and ${MAX_BATCH_DRAFTS} ready drafts for a batch.`
      );
      return;
    }

    const approved = window.confirm(
      `Create ${readyDrafts.length} Gmail drafts, one at a time?\n\n` +
      "No emails will be sent. Existing identical drafts will be blocked. " +
      "If a result is uncertain, the remaining batch will stop."
    );
    if (!approved) return;

    gmailSaveInProgress.current = true;
    gmailBatchStopRequested.current = false;
    setIsSavingGmailBatch(true);
    setIsStoppingGmailBatch(false);
    setGmailBatchError("");
    setGmailSaveError("");
    setSavedGmailDraftId(null);

    setGmailBatchResults(
      readyDrafts.map(draft => ({
        recipientId: draft.recipientId,
        to: draft.to,
        status: "pending",
      }))
    );

    try {
      await runGmailDraftBatch(readyDrafts, attachments, {
        shouldStop: () => gmailBatchStopRequested.current,
        onUpdate: result => {
          setGmailBatchResults(current =>
            current.map(item =>
              item.recipientId === result.recipientId ? result : item
            )
          );

          // A successful response includes the server's authoritative fingerprint.
          // Browser receipts are advisory; MongoDB remains the duplicate guard.
          if (result.status === "created" && result.id && result.fingerprint) {
            const draftId = result.id;
            const fingerprint = result.fingerprint;
            setDraftReceipts(current => ({
              ...current,
              [fingerprint]: {
                id: draftId,
                savedAt: new Date().toISOString(),
              },
            }));
          }
        },
      });
    } catch (error) {
      setGmailBatchError(
        error instanceof Error ? error.message : "Unable to process the draft batch."
      );
    } finally {
      gmailSaveInProgress.current = false;
      setIsSavingGmailBatch(false);
      setIsStoppingGmailBatch(false);
      gmailBatchStopRequested.current = false;
    }
  };

  // Validation of recipients is done after parsing so we can still display them in the UI
  // through the machinations that follow
  const validationIssues = validateRecipients(recipients);
  const emailDrafts = buildEmailDrafts(
    recipients,
    subjectTemplate,
    bodyTemplate,
    validationIssues
  );

  const readyDraftCount = emailDrafts.filter(
    draft => draft.isReady
  ).length;

  const blockedDraftCount = emailDrafts.length - readyDraftCount;

  const batchProcessedCount = gmailBatchResults.filter(result =>
    ["created", "duplicate", "failed", "uncertain"].includes(result.status)
  ).length;
  const batchNotAttemptedCount = gmailBatchResults.filter(
    result => result.status === "not-attempted"
  ).length;
  const batchCreatedCount = gmailBatchResults.filter(
    result => result.status === "created"
  ).length;
  const batchDuplicateCount = gmailBatchResults.filter(
    result => result.status === "duplicate"
  ).length;

  // Count how many distinct recipients have problems
  const invalidRecipientIds = new Set(validationIssues.map((issue)=> issue.recipientId));
  // The 'readyCount' gives us the number of recipients total minus the number of recipients that have a problem
  const readyCount = recipients.length - invalidRecipientIds.size;
  const issuesByRecipient = groupBy(validationIssues, issue => issue.recipientId);
  return (
    <main className={styles.workspace}>
      {mode === "demo" && (
        <div>
          <p>
            Interactive Demo - Fictional contacts.
            Changes are not saved, and no emails are sent.
          </p>
          <button type="button" onClick={handleResetDemo}>
            Reset Demo
          </button>
        </div>
      )}
      <h1>Outreach Assistant</h1>
      <p>
        Paste recipient data from a spreadsheet to preview and validate imported contacts.
      </p>
      <section>
        <h2>Import Recipients</h2>
        {mode === "private" && (
        <>
            <p>
                Campaign data is saved in this browser.
                Avoid using shared devices for private contact lists.
            </p>

            {storageError && (
                <p role="alert">{storageError}</p>
            )}
        </>
        )}
        {mode === "private" && (
        <button type="button" onClick={handleClearCampaign} disabled={isSavingGmailBatch}>
          Clear Campaign
        </button>
        )}
        <textarea
          value={input}
          disabled={isSavingGmailBatch}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Tab" && !event.shiftKey) {
              event.preventDefault();

              const textarea = event.currentTarget;

              textarea.setRangeText(
                "\t",
                textarea.selectionStart,
                textarea.selectionEnd,
                "end"
              );

              setInput(textarea.value);
            }
          }}
          placeholder="Paste spreadsheet rows here..."
          rows={8}
          // TODO: Make more bespoke styling useing styled-components later!
          style={{width: "100%" }}
        />
        <button type="button" onClick={handleParse} disabled={isSavingGmailBatch}>
          Parse Recipients
        </button>

      </section>
      {error && (
        <p role="alert">{error}</p>
      )}
      <section aria-live="polite">
        <h2>Import Summary</h2>
        <p>Total recipients: {recipients.length}</p>
        <p>Recipients ready: {readyCount}</p>
        <p>Validation issues: {validationIssues.length}</p>
        {validationIssues.length > 0 && (
          <>
            <h3>Issues Found</h3>
            <ul>
              {validationIssues.map((issue) => (
                <li key={`${issue.recipientId}-${issue.type}`}>
                  <strong>{issue.recipientId}:</strong>{" "}
                  {issue.message}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <section>
        <h2>Parsed Recipients ({recipients.length})</h2>
        {recipients.length === 0 ? (
          <p>No recipients parsed yet.</p>
        ) : (
          <div className={styles.tableScroll}>
          <table>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Organization</th>
                <th scope="col">Greeting</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {recipients.map(recipient => {
              const issues = issuesByRecipient[recipient.id] ?? [];
                return (
                  <tr key={recipient.id}>
                    <td>
                      <input
                        type="text"
                        aria-label={`First name for ${recipient.id}`}
                        disabled={isSavingGmailBatch}
                        placeholder="First name"
                        value={recipient.firstName ?? ''}
                        onChange={event => handleRecipientFieldChange(recipient.id, "firstName", event.target.value)}
                    />
                    <input
                      type="text"
                      aria-label={`Last name for ${recipient.id}`}
                        disabled={isSavingGmailBatch}
                      placeholder="Last name"
                      value={recipient.lastName ?? ''}
                      onChange={event => handleRecipientFieldChange(recipient.id, "lastName", event.target.value)}
                      
                    />
                    </td>
                    <td>
                      <input 
                        type="email"
                        value={recipient.email}
                        aria-label={`Email for ${recipient.id}`}
                        disabled={isSavingGmailBatch}
                        onChange={(event => handleRecipientFieldChange(recipient.id, "email", event.target.value))}
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        aria-label={`Organization for ${recipient.id}`}
                        disabled={isSavingGmailBatch}
                        value={recipient.organization ?? ''}
                        onChange={event => handleRecipientFieldChange(recipient.id, "organization", event.target.value)}
                        />
                    </td>
                    <td>
                      <input 
                        type="text"
                        aria-label={`Greeting for ${recipient.id}`}
                        disabled={isSavingGmailBatch}
                        placeholder="Dear..."
                        value={recipient.greeting ?? ''}
                        onChange={event => handleRecipientFieldChange(recipient.id, "greeting", event.target.value)}
                      />
                    </td>
                    <td>
                      {issues.length === 0 ?(<span>Ready</span>) : (
                        <ul>
                     {issues.map(issue => (
                      <li key={`${issue.recipientId}-${issue.type}`}>
                        {issue.message}
                      </li>
                     ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          </div>
        )}
        <section>
          <h2>Email Template</h2>
          <div>
            <label htmlFor="subject-template">Subject</label>
            <input
              id="subject-template"
              type="text"
              value={subjectTemplate}
              disabled={isSavingGmailBatch}
              onChange={event => setSubjectTemplate(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="body-template">
              Message
            </label>
            <textarea 
              id="body-template"
              value={bodyTemplate}
              disabled={isSavingGmailBatch}
              onChange={event => setBodyTemplate(event.target.value)}
              rows={10}
              // TODO: Update this with styled-components later!
              style={{width: "100%"}}
            />
          </div>
          <p>
            Available Variables:
            {" "}
            <code>{"{{greeting}}"}</code>
            {" "}
            <code>{"{{firstName}}"}</code>
            {" "}
            <code>{"{{lastName}}"}</code>
            {" "}
            <code>{"{{organization}}"}</code>
            {" "}
            <code>{"{{email}}"}</code>
          </p>
        </section>
        <section>
          <h2>Attachments</h2>
          <p>
            Select a résumé and headshot (5 MB maximum each).
Selected files will be included when preparing Gmail-compatible drafts in the private workspace. In the public demo, files remain in your browser.          </p>

          <label htmlFor="resume-file">
            Résumé (PDF)
          </label>
          <input
            id="resume-file"
            type="file"
            accept=".pdf,application/pdf"
            disabled={isSavingGmailBatch}
            onChange={event => {
              handleAttachmentChange(
                "resume",
                event.currentTarget.files?.[0]
              );
              event.currentTarget.value = "";
            }}
          />

          {attachments.resume && (
            <p>
              Selected: {attachments.resume.name}
              <button
                type="button"
                disabled={isSavingGmailBatch}
                onClick={() =>
                  setAttachments(current => ({
                    ...current,
                    resume: null,
                  }))
                }
              >
                Remove résumé
              </button>
            </p>
          )}

          <label htmlFor="headshot-file">
            Headshot (JPG or PNG)
          </label>
          <input
            id="headshot-file"
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            disabled={isSavingGmailBatch}
            onChange={event => {
              handleAttachmentChange(
                "headshot",
                event.currentTarget.files?.[0]
              );
              event.currentTarget.value = "";
            }}
          />

          {attachments.headshot && (
            <p>
              Selected: {attachments.headshot.name}
              <button
                type="button"
                disabled={isSavingGmailBatch}
                onClick={() =>
                  setAttachments(current => ({
                    ...current,
                    headshot: null,
                  }))
                }
              >
                Remove headshot
              </button>
            </p>
          )}

          {attachmentError && (
            <p role="alert">{attachmentError}</p>
          )}
        </section>
        <section>
          <h2>Email Preview</h2>

          {previewRecipient? (
            <>
            <div>
              <label htmlFor="preview-recipient">
                Preview Recipient
              </label>
              <select
              id="preview-recipient"
              value={previewRecipient.id}
              onChange={event => setPreviewRecipientId(event.target.value)}
              >
                {recipients.map(recipient => {
                  const fullName = [
                    recipient.firstName,
                    recipient.lastName
                  ].filter(Boolean).join(" ");

                  return (
                    <option
                      key={recipient.id}
                      value={recipient.id}
                    >
                      {fullName || recipient.email || recipient.id}
                    </option>
                  );
                })}
              </select>
            </div>
              <p>
                Previewing email for{" "}
                <strong>
                  {previewRecipient.email}
                </strong>
              </p>

              <h3>Subject</h3>
              <p>{renderedSubject}</p>

              <h3>Message</h3>
              <div
                className={styles.emailPreview}
                role="region"
                aria-label="Rendered email preview"
                dangerouslySetInnerHTML={{
                  __html: renderEmailHtml(renderedBody),
                }}
              />
            </>
          ): (
            <p>Import at least one recipient to preview the email.

            </p>
          )}
        </section>
        <section>
          <h2>Campaign Drafts</h2>
          {emailDrafts.length === 0 ? (
            <p>Import recipients to generate campaign drafts</p>
          ) : (
            <>
              <p>
                Ready: {readyDraftCount}
              </p>
              <p>
                Needs attention: {blockedDraftCount}
              </p>
              {emailDrafts.map(draft => (
                <article key={draft.recipientId}>
                  <h3>
                    {draft.to || "Missing email address"}
                  </h3>
                  <p>
                    <strong>Status:</strong>{" "}
                    {draft.isReady
                      ? "Ready"
                      : "Needs attention"
                    }
                  </p>
                  {!draft.isReady && (
                    <>
                      <h4>Problems</h4>
                      <ul>
                        {draft.validationMessages.map((message, index) => (
                          <li key={index}>
                            {message}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <p>
                    <strong>Subject:</strong>{" "}
                    {draft.subject}
                  </p>
                  <details>
                    <summary>View message</summary>
                    {/* TODO: Use styled-components to update this lookswise */}
                    <pre style={{whiteSpace: "pre-wrap"}}>
                      {draft.body}
                    </pre>
                  </details>
                </article>
              ))}
            </>
          )}
          <button
            type="button"
            onClick={handleDownloadReadyDrafts}
            disabled={readyDraftCount === 0}
          >
            Export Ready Drafts
          </button>
          {mode === "private" && (
            <div>
              <p role="status">
                Gmail:{" "}
                {gmailConnected === null
                  ? "Checking connection..."
                  : gmailConnected
                    ? "Connected (local session)"
                    : "Not connected"}
              </p>

              {gmailConnected ? (
                <button
                  type="button"
                  onClick={handleDisconnectGmail}
                  disabled={isSavingGmailBatch}
                >
                  Disconnect Gmail Locally
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    window.location.assign(
                      "/api/auth/google/start"
                    );
                  }}
                >
                  Connect Gmail
                </button>
              )}
              {gmailConnectionError && (
                <p role="alert">{gmailConnectionError}</p>
              )}
            </div>
          )}
          {mode === "private" && (
          <button
            type="button"
            onClick={handlePrepareGmailDrafts}
            disabled={readyDraftCount === 0 || isPreparingGmailDrafts || isSavingGmailBatch}
          >
            {isPreparingGmailDrafts ? "Preparing Gmail Drafts..." : "Prepare Gmail Drafts"}
          </button>
          )}

{mode === "private" && (
  <div>
    <button
      type="button"
      onClick={handleSaveSelectedDraft}
      disabled={
        isSavingGmailDraft ||
        isSavingGmailBatch ||
        !gmailConnected ||
        !emailDrafts.some(
          draft =>
            draft.recipientId === previewRecipient?.id &&
            draft.isReady
        )
      }
    >
      {isSavingGmailDraft
        ? "Saving to Gmail..."
        : "Save Previewed Draft to Gmail"}
    </button>
    {!receiptsPersistent && (
      <p role="alert">
        Gmail draft history cannot be saved in this browser.
        Duplicate warnings may not survive a refresh.
      </p>
    )}
    {savedGmailDraftId && (
      <p role="status">
        Draft successfully saved to Gmail!{" "}
        <a
          href="https://mail.google.com/mail/#drafts"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open Gmail Drafts
        </a>
      </p>
    )}

    {gmailSaveError && (
      <p role="alert">{gmailSaveError}</p>
    )}
  </div>
)}

          {mode === "private" && (
            <div className={styles.gmailBatchPanel}>
              <h3>Save a batch of Gmail drafts</h3>
              <p>
                Create up to {MAX_BATCH_DRAFTS} ready drafts sequentially.
                Nothing is sent. MongoDB blocks identical drafts for the same Gmail account.
              </p>
              <button
                type="button"
                onClick={handleSaveGmailBatch}
                disabled={
                  isSavingGmailBatch ||
                  isSavingGmailDraft ||
                  !gmailConnected ||
                  readyDraftCount === 0 ||
                  readyDraftCount > MAX_BATCH_DRAFTS
                }
              >
                {isSavingGmailBatch
                  ? "Creating Gmail Drafts..."
                  : `Create ${readyDraftCount} Gmail Draft${readyDraftCount === 1 ? "" : "s"}`}
              </button>
              {isSavingGmailBatch && (
                <button
                  type="button"
                  onClick={() => {
                    gmailBatchStopRequested.current = true;
                    setIsStoppingGmailBatch(true);
                  }}
                  disabled={isStoppingGmailBatch}
                >
                  {isStoppingGmailBatch ? "Stopping after current draft..." : "Stop after current draft"}
                </button>
              )}
              {readyDraftCount > MAX_BATCH_DRAFTS && (
                <p role="status">
                  This first version supports up to {MAX_BATCH_DRAFTS} ready drafts per batch.
                  Use a smaller contact list to continue.
                </p>
              )}
              {gmailBatchError && <p role="alert">{gmailBatchError}</p>}
              {gmailBatchResults.length > 0 && (
                <div className={styles.gmailBatchResults}>
                  <p role="status" aria-live="polite">
                    Attempted {batchProcessedCount} of {gmailBatchResults.length}:
                    {" "}{batchCreatedCount} created, {batchDuplicateCount} already existed
                    {batchNotAttemptedCount > 0
                      ? `, ${batchNotAttemptedCount} not attempted.`
                      : "."}
                  </p>
                  <ul aria-label="Gmail batch results">
                    {gmailBatchResults.map(result => (
                      <li key={result.recipientId}>
                        <strong>{result.to || result.recipientId}</strong>
                        <span className={styles.gmailBatchStatus}>{result.status.replace("-", " ")}</span>
                        {(result.message || result.trackingWarning) && (
                          <span className={styles.gmailBatchDetail}>
                            {result.message || result.trackingWarning}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                  <a href="https://mail.google.com/mail/#drafts" target="_blank" rel="noopener noreferrer">
                    Review drafts in Gmail
                  </a>
                </div>
              )}
            </div>
          )}

          {preparedDraftCount !== null && (
            <p>
              Prepared {preparedDraftCount}{" "}
              Gmail-compatible draft
              {preparedDraftCount === 1 ? "" : "s"}.
            </p>
          )}
          {gmailPreparationError && mode === "private" && (
            <p role="alert">
              {gmailPreparationError}
            </p>
          )}
        </section>
      </section>
    </main>
  );
}