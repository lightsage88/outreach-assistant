import {
  forwardRef,
  type ComponentPropsWithoutRef,
} from "react";

import styles from "./TextArea.module.css";

type TextAreaProps =
  ComponentPropsWithoutRef<"textarea">;

const TextArea = forwardRef<
  HTMLTextAreaElement,
  TextAreaProps
>(function TextArea({ className, ...props }, ref) {
  return (
    <textarea
      {...props}
      ref={ref}
      className={[
        styles.textarea,
        className,
      ].filter(Boolean).join(" ")}
    />
  );
});

export default TextArea;
