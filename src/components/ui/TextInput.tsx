import {
  forwardRef,
  type ComponentPropsWithoutRef,
} from "react";

import styles from "./TextInput.module.css";

type TextInputProps = ComponentPropsWithoutRef<"input">;

const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  function TextInput({ className, ...props }, ref) {
    return (
      <input
        {...props}
        ref={ref}
        className={[
          styles.input,
          className,
        ].filter(Boolean).join(" ")}
      />
    );
  }
);

export default TextInput;
