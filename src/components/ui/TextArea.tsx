import {
  forwardRef,
  type ComponentPropsWithoutRef,
} from "react";

import { StyledTextArea } from "./TextArea.styled";

type TextAreaProps =
  ComponentPropsWithoutRef<"textarea">;

const TextArea = forwardRef<
  HTMLTextAreaElement,
  TextAreaProps
>(function TextArea(props, ref) {
  return <StyledTextArea {...props} ref={ref} />;
});

export default TextArea;
