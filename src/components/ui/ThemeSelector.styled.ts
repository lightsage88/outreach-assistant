import styled from "styled-components";

export const ThemeBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;

  width: 100%;
  padding: 12px 24px;

  background: var(--surface);
  border-bottom: ${({ theme }) => theme.controls.border};
`;

export const ThemeSelect = styled.select`
  font: inherit;
  font-size: 0.9rem;

  color: var(--foreground);
  background: var(--control-background);

  border: ${({ theme }) => theme.controls.border};
  border-radius: ${({ theme }) => theme.controls.radius};

  padding: 8px 12px;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid
      ${({ theme }) => theme.controls.focus};
    outline-offset: 2px;
  }
`;
