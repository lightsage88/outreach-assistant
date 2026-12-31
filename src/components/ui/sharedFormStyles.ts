import { css } from "styled-components";

export const sharedFormStyles = css`
  max-width: 100%;
  min-width: 0;

  font: inherit;
  line-height: 1.5;

  color: ${({ theme }) => theme.controls.text};
  background: ${({ theme }) => theme.controls.background};

  border: ${({ theme }) => theme.controls.border};
  border-radius: ${({ theme }) => theme.controls.radius};
  padding: ${({ theme }) => theme.controls.padding};

  &:focus {
    border-color: ${({ theme }) => theme.controls.focus};
  }

  &:focus-visible {
    outline: 2px solid
      ${({ theme }) => theme.controls.focus};
    outline-offset: 2px;
  }
`;
