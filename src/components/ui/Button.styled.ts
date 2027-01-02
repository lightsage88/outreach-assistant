import styled, { css } from "styled-components";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "danger";

const variantStyles = {
  primary: css`
    color: var(--button-primary-text);
    background: var(--button-primary-background);
    border-color: var(--button-primary-background);

    &:hover:not(:disabled) {
      background: var(--button-primary-hover);
      border-color: var(--button-primary-hover);
    }
  `,

  secondary: css`
    color: var(--button-secondary-text);
    background: var(--button-secondary-background);
    border-color: var(--button-secondary-border);

    &:hover:not(:disabled) {
      background: var(--button-secondary-hover);
    }
  `,

  danger: css`
    color: var(--button-danger-text);
    background: var(--button-danger-background);
    border-color: var(--button-danger-background);

    &:hover:not(:disabled) {
      background: var(--button-danger-hover);
      border-color: var(--button-danger-hover);
    }
  `,
};

export const StyledButton = styled.button<{
  $variant: ButtonVariant;
}>`
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;

  margin: 12px 10px 0 0;
  padding: 11px 18px;

  border: 1px solid transparent;
  border-radius: 9px;

  font: inherit;
  font-weight: 600;
  line-height: 1.5;

  cursor: pointer;

  transition:
    background-color 150ms ease,
    border-color 150ms ease;

  ${({ $variant }) => variantStyles[$variant]}

  &:focus-visible {
    outline: 2px solid var(--control-focus);
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
