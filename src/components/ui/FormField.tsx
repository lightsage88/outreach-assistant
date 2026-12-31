import { useId, type ReactNode } from "react";

type ControlProps = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
};

type FormFieldProps = {
  id?: string;
  label: string;
  description?: string;
  error?: string;
  children: (props: ControlProps) => ReactNode;
};

export default function FormField({
  id,
  label,
  description,
  error,
  children,
}: FormFieldProps) {
  const generatedId = useId();
  const controlId = id ?? `field-${generatedId}`;

  const descriptionId = description
    ? `${controlId}-description`
    : undefined;

  const errorId = error
    ? `${controlId}-error`
    : undefined;

  const describedBy = [
    descriptionId,
    errorId,
  ].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={controlId}>
        {label}
      </label>

      {description && (
        <p id={descriptionId}>
          {description}
        </p>
      )}

      {children({
        id: controlId,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
      })}

      {error && (
        <p id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
