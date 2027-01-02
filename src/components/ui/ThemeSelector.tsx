"use client";

import { useId } from "react";

import {
  useTheme,
  type ThemeMode,
} from "@/lib/ThemeContainer";

import {
  ThemeBar,
  ThemeSelect,
} from "./ThemeSelector.styled";

export default function ThemeSelector() {
  const id = useId();
  const { mode, setMode } = useTheme();

  return (
    <ThemeBar>
      <label htmlFor={id}>Appearance</label>

      <ThemeSelect
        id={id}
        value={mode}
        onChange={event =>
          setMode(event.target.value as ThemeMode)
        }
      >
        <option value="dark">Dark</option>
        <option value="light">Light</option>
        <option value="system">System</option>
      </ThemeSelect>
    </ThemeBar>
  );
}
