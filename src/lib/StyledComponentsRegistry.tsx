"use client";

import { useState, type ReactNode } from "react";
import { useServerInsertedHTML } from "next/navigation";

import {
  ServerStyleSheet,
  StyleSheetManager,
} from "styled-components";

import ThemeContainer from "./ThemeContainer";
import ThemeSelector from "@/components/ui/ThemeSelector";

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
    <ThemeContainer>
      <ThemeSelector/>
      {children}
    </ThemeContainer>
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
