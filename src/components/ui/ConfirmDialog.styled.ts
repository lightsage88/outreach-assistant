import styled from "styled-components";

export const StyledDialog = styled.dialog`
  margin: auto;
  width: min(440px, calc(100vw - 32px));
  padding: 24px;

  color: var(--foreground);
  background: var(--surface);

  border: 1px solid var(--panel-border);
  border-radius: 14px;

  box-shadow: 0 24px 64px rgb(0 0 0 / 0.35);

  &::backdrop {
    background: rgb(2 6 23 / 0.72);
  }

  h2 {
    margin-bottom: 12px;
  }

  p {
    line-height: 1.6;
  }
`;

export const DialogActions = styled.div`
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 24px;

  > button {
    margin: 0;
  }
`;
