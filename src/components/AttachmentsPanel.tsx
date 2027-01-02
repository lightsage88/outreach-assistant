"use client";

import type { AttachmentKind } from "@/lib/validateAttachment";
import Button from "./ui/Button";
type Attachments = Record<AttachmentKind, File | null>;

type AttachmentsPanelProps = {
  attachments: Attachments;
  mode: "demo" | "private";
  error: string;
  disabled?: boolean;
  onSelect: (
    kind: AttachmentKind,
    file: File | undefined
  ) => void;
  onRemove: (kind: AttachmentKind) => void;
};

const attachmentFields = [
  {
    kind: "resume",
    id: "resume-file",
    label: "Resume (PDF)",
    accept: ".pdf,application/pdf",
    removeLabel: "Remove resume",
  },
  {
    kind: "headshot",
    id: "headshot-file",
    label: "Headshot (JPG or PNG)",
    accept: ".jpg,.jpeg,.png,image/jpeg,image/png",
    removeLabel: "Remove headshot",
  },
] as const;

export default function AttachmentsPanel({
  attachments,
  mode,
  error,
  disabled = false,
  onSelect,
  onRemove,
}: AttachmentsPanelProps) {
  return (
    <section aria-labelledby="attachments-heading">
      <h2 id="attachments-heading">Attachments</h2>

      <p id="attachments-instructions">
        Select a resume and headshot (5 MB maximum each).{" "}
        {mode === "demo"
          ? "In the public demo, files remain in your browser."
          : "Selected files will be included when preparing Gmail-compatible drafts in the private workspace."}
      </p>

      {attachmentFields.map(field => {
        const selectedFile = attachments[field.kind];

        return (
          <div key={field.kind}>
            <label htmlFor={field.id}>
              {field.label}
            </label>

            <input
              id={field.id}
              type="file"
              accept={field.accept}
              disabled={disabled}
              aria-describedby="attachments-instructions"
              onChange={event => {
                onSelect(
                  field.kind,
                  event.currentTarget.files?.[0]
                );

                event.currentTarget.value = "";
              }}
            />

            {selectedFile && (
              <p>
                Selected: {selectedFile.name}{" "}
                <Button
                  type="button"
                  variant="secondary"
                  disabled={disabled}
                  onClick={() => onRemove(field.kind)}
                >
                  {field.removeLabel}
                </Button>
              </p>
            )}
          </div>
        );
      })}

      {error && <p role="alert">{error}</p>}
    </section>
  );
}
