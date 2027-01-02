"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {  ThemeProvider } from "styled-components";

import {
  DARK_THEME,
  LIGHT_THEME,
} from "@/styles/theme";

export type ThemeMode = "dark" | "light" | "system";
type ResolvedTheme = "dark" | "light";

type ThemeContextValue = {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
};

const STORAGE_KEY = "outreach-assistant-theme";
const CHANGE_EVENT = "outreach-theme-change";
const MEDIA_QUERY = "(prefers-color-scheme: dark)";

const ThemeContext = createContext<ThemeContextValue | null>(
  null
);

function readStoredMode(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);

    if (
      stored === "dark" ||
      stored === "light" ||
      stored === "system"
    ) {
      return stored;
    }
  } catch {
    // Storage may be unavailable in private browsing.
  }

  return "dark";
}

function getSnapshot(): string {
  const mode = readStoredMode();
  const systemTheme = window.matchMedia(MEDIA_QUERY).matches
    ? "dark"
    : "light";

  return `${mode}:${systemTheme}`;
}

function getServerSnapshot(): string {
  return "dark:dark";
}

function subscribe(onStoreChange: () => void) {
  const media = window.matchMedia(MEDIA_QUERY);

  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  media.addEventListener("change", onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
    media.removeEventListener("change", onStoreChange);
  };
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useTheme must be used inside ThemeContainer"
    );
  }

  return context;
}

export default function ThemeContainer({
  children,
}: {
  children: ReactNode;
}) {
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const [mode, systemTheme] = snapshot.split(":") as [
    ThemeMode,
    ResolvedTheme,
  ];

  const resolvedTheme: ResolvedTheme =
    mode === "system" ? systemTheme : mode;

  const setMode = useCallback((nextMode: ThemeMode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, nextMode);
    } catch {
      // We'll handle storage restrictions separately.
    }

    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

    useLayoutEffect(() => {
    // Read the actual browser preference, rather than
    // applying React's initial server-side snapshot.
    const storedMode = readStoredMode();

    const prefersDark = window.matchMedia(
        MEDIA_QUERY
    ).matches;

    const currentTheme =
        storedMode === "system"
        ? (prefersDark ? "dark" : "light")
        : storedMode;

    document.documentElement.dataset.theme =
        currentTheme;
    }, [resolvedTheme]);

  const activeTheme =
    resolvedTheme === "dark" ? DARK_THEME : LIGHT_THEME;

  return (
    <ThemeContext.Provider
      value={{ mode, resolvedTheme, setMode }}
    >
      <ThemeProvider theme={activeTheme}>
        {children}
      </ThemeProvider>
    </ThemeContext.Provider>
  );
}
