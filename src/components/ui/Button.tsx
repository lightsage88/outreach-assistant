import {
  forwardRef,
  type ComponentPropsWithoutRef,
} from "react";

import {
  StyledButton,
  type ButtonVariant,
} from "./Button.styled";

type ButtonProps = ComponentPropsWithoutRef<"button"> & {
  variant?: ButtonVariant;
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      type = "button",
      ...props
    },
    ref
  ) {
    return (
      <StyledButton
        {...props}
        ref={ref}
        type={type}
        $variant={variant}
      />
    );
  }
);

export default Button;
