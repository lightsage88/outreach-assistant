"use client";

import { useState, type ReactNode } from "react";
import { useServerInsertedHTML } from "next/navigation";

import {
  ServerStyleSheet,
  StyleSheetManager,
  ThemeProvider,
} from "styled-components";

import { theme } from "@/styles/theme";

type Props = {
  children: ReactNode;
};

export default function StyledComponentsRegistry({
  children,
}: Props) {
  const [sheet] = useState(() => new ServerStyleSheet());

  useServerInsertedHTML(() => {
    const styles = sheet.getStyleElement();
    sheet.instance.clearTag();

    return <>{styles}</>;
  });

  const themedChildren = (
    <ThemeProvider theme={theme}>
      {children}
    </ThemeProvider>
  );

  if (typeof window !== "undefined") {
    return themedChildren;
  }

  return (
    <StyleSheetManager sheet={sheet.instance}>
      {themedChildren}
    </StyleSheetManager>
  );
}
