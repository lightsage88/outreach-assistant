import FormField from "./ui/FormField";
import TextInput from "./ui/TextInput";
import TextArea from "./ui/TextArea";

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

    <FormField
    id="subject-template"
    label="Subject"
    description="Use recipient variables to personalize the subject line."
    >
    {controlProps => (
        <TextInput
        {...controlProps}
        type="text"
        value={subject}
        disabled={disabled}
        onChange={event =>
            onSubjectChange(event.target.value)
        }
        />
    )}
    </FormField>

      <FormField
        id="body-template"
        label="Message"
        description="Use recipient variables to personalize this message."
        >
        {controlProps => (
            <TextArea
            {...controlProps}
            value={body}
            disabled={disabled}
            onChange={event =>
                onBodyChange(event.target.value)
            }
            rows={10}
            />
        )}
      </FormField>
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