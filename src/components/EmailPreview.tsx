import type { Recipient } from "@/app/types/recipient";
import { renderEmailHtml } from "@/lib/renderHtmlEmail";

import styles from "./EmailPreview.module.css";

type EmailPreviewProps = {
  recipients: Recipient[];
  recipient?: Recipient;
  subject: string;
  body: string;
  onRecipientChange: (recipientId: string) => void;
};

export default function EmailPreview({
  recipients,
  recipient,
  subject,
  body,
  onRecipientChange,
}: EmailPreviewProps) {
  return (
    <section>
      <h2>Email Preview</h2>

      {recipient ? (
        <>
          <div>
            <label htmlFor="preview-recipient">
              Preview Recipient
            </label>

            <select
              id="preview-recipient"
              value={recipient.id}
              onChange={event =>
                onRecipientChange(event.target.value)
              }
            >
              {recipients.map(item => {
                const fullName = [
                  item.firstName,
                  item.lastName,
                ].filter(Boolean).join(" ");

                return (
                  <option key={item.id} value={item.id}>
                    {fullName || item.email || item.id}
                  </option>
                );
              })}
            </select>
          </div>

          <p>
            Previewing email for{" "}
            <strong>{recipient.email}</strong>
          </p>

          <h3>Subject</h3>
          <p>{subject}</p>

          <h3>Message</h3>
          <div
            className={styles.emailPreview}
            role="region"
            aria-label="Rendered email preview"
            dangerouslySetInnerHTML={{
              __html: renderEmailHtml(body),
            }}
          />
        </>
      ) : (
        <p>
          Import at least one recipient to preview the email.
        </p>
      )}
    </section>
  );
}
