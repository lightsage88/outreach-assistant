import type {
  PropsWithChildren,
  ReactElement,
} from "react";

import {
  render,
  type RenderOptions,
} from "@testing-library/react";

import { ThemeProvider } from "styled-components";

import { theme } from "../styles/theme";

function WithTheme({ children }: PropsWithChildren) {
  return (
    <ThemeProvider theme={theme}>
      {children}
    </ThemeProvider>
  );
}

export function renderWithTheme(
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">
) {
  return render(ui, {
    ...options,
    wrapper: WithTheme,
  });
}
