type EmailTemplateEditorProps = {
  subject: string;
  body: string;
  disabled?: boolean;
  onSubjectChange: (value: string) => void;
  onBodyChange: (value: string) => void;
};

const availableVariables = [
  "greeting",
  "firstName",
  "lastName",
  "organization",
  "email",
] as const;

export default function EmailTemplateEditor({
  subject,
  body,
  disabled = false,
  onSubjectChange,
  onBodyChange,
}: EmailTemplateEditorProps) {
  return (
    <section>
      <h2>Email Template</h2>

      <div>
        <label htmlFor="subject-template">
          Subject
        </label>

        <input
          id="subject-template"
          type="text"
          value={subject}
          disabled={disabled}
          onChange={event =>
            onSubjectChange(event.target.value)
          }
        />
      </div>

      <div>
        <label htmlFor="body-template">
          Message
        </label>

        <textarea
          id="body-template"
          value={body}
          disabled={disabled}
          onChange={event =>
            onBodyChange(event.target.value)
          }
          rows={10}
          style={{ width: "100%" }}
        />
      </div>

      <p>
        Available Variables:{" "}
        {availableVariables.map(variable => (
          <code key={variable}>
            {`{{${variable}}}`}
          </code>
        ))}
      </p>
    </section>
  );
}