
import { useId } from "react";

import type { Recipient } from "@/app/types/recipient";
import type { RecipientValidationIssue } from "@/lib/validateRecipients";
import TextInput from "./ui/TextInput";

import styles from "./RecipientsTable.module.css";

export type EditableRecipientField =
  | "firstName"
  | "lastName"
  | "email"
  | "organization"
  | "greeting";

type ChangeHandler = (
  recipientId: string,
  field: EditableRecipientField,
  value: string
) => void;

type RecipientsTableProps = {
  recipients: Recipient[];
  issuesByRecipient: Record<string, RecipientValidationIssue[]>;
  disabled?: boolean;
  onChange: ChangeHandler;
};

type EditableFieldProps = {
  recipient: Recipient;
  field: EditableRecipientField;
  label: string;
  onChange: ChangeHandler;
  disabled: boolean;
  type?: "text" | "email";
  placeholder?: string;
  errorId?: string;
  invalid?: boolean;
};

function EditableField({
  recipient,
  field,
  label,
  onChange,
  disabled,
  type = "text",
  placeholder,
  errorId,
  invalid,
}: EditableFieldProps) {
  return (
    <TextInput
      type={type}
      aria-label={`${label} for ${recipient.id}`}
      aria-invalid={invalid}
      aria-describedby={invalid ? errorId : undefined}
      placeholder={placeholder}
      disabled={disabled}
      value={recipient[field] ?? ""}
      onChange={event =>
        onChange(recipient.id, field, event.target.value)
      }
    />
  );
}

type RecipientRowProps = {
  recipient: Recipient;
  issues: RecipientValidationIssue[];
  disabled: boolean;
  onChange: ChangeHandler;
};

function RecipientRow({
  recipient,
  issues,
  disabled,
  onChange,
}: RecipientRowProps) {
  const errorId = useId();
  const invalid = issues.length > 0;

  const fieldProps = {
    recipient,
    disabled,
    onChange,
  };

  return (
    <tr>
      <td>
        <EditableField
          {...fieldProps}
          field="firstName"
          label="First name"
          placeholder="First name"
        />
        <EditableField
          {...fieldProps}
          field="lastName"
          label="Last name"
          placeholder="Last name"
        />
      </td>

      <td>
        <EditableField
          {...fieldProps}
          field="email"
          label="Email"
          type="email"
          invalid={invalid}
          errorId={errorId}
        />
      </td>

      <td>
        <EditableField
          {...fieldProps}
          field="organization"
          label="Organization"
        />
      </td>

      <td>
        <EditableField
          {...fieldProps}
          field="greeting"
          label="Greeting"
          placeholder="Dear..."
        />
      </td>

      <td>
        {invalid ? (
          <ul id={errorId}>
            {issues.map(issue => (
              <li key={`${issue.recipientId}-${issue.type}`}>
                {issue.message}
              </li>
            ))}
          </ul>
        ) : (
          <span>Ready</span>
        )}
      </td>
    </tr>
  );
}

export default function RecipientsTable({
  recipients,
  issuesByRecipient,
  disabled = false,
  onChange,
}: RecipientsTableProps) {
  if (recipients.length === 0) {
    return <p>No recipients parsed yet.</p>;
  }

  return (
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
          {recipients.map(recipient => (
            <RecipientRow
              key={recipient.id}
              recipient={recipient}
              issues={issuesByRecipient[recipient.id] ?? []}
              disabled={disabled}
              onChange={onChange}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
