export const BASE_THEME = {
  controls: {
    background: "var(--control-background)",
    text: "var(--foreground)",
    border: "1px solid var(--control-border)",
    focus: "var(--control-focus)",
    radius: "8px",
    padding: "10px 12px",
  },
} as const;

const lightColors = {
  background: "#f8fafc",
  foreground: "#0f172a",
  surface: "#ffffff",
  controlBackground: "#ffffff",
  controlBorder: "#94a3b8",
  controlFocus: "#4f46e5",
};

const darkColors = {
  background: "#0b1220",
  foreground: "#e2e8f0",
  surface: "#182438",
  controlBackground: "#111b2d",
  controlBorder: "#475569",
  controlFocus: "#a5b4fc",
};

export type AppTheme = {
  name: "light" | "dark";
  controls: typeof BASE_THEME.controls;
  colors: {
    [K in keyof typeof lightColors]: string;
  };
};

export const LIGHT_THEME: AppTheme = {
  ...BASE_THEME,
  name: "light",
  colors: lightColors,
};

export const DARK_THEME: AppTheme = {
  ...BASE_THEME,
  name: "dark",
  colors: darkColors,
};

// Backward-compatible default for our existing tests.
export const theme: AppTheme = DARK_THEME;
