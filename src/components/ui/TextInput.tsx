import {
  forwardRef,
  type ComponentPropsWithoutRef,
} from "react";

import { StyledInput } from "./TextInput.styled";

type TextInputProps = ComponentPropsWithoutRef<"input">;

const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  function TextInput(props, ref) {
    return <StyledInput {...props} ref={ref} />;
  }
);

export default TextInput;
