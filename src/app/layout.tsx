import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import StyledComponentsRegistry from "@/lib/StyledComponentsRegistry";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Outreach Assistant",
  description: "A personalized email campaign builder featuring " +
    "recipient imports, dynamic templates, validation, " +
    "and campaign previews.",
};

const themeBootstrapScript = `
(function () {
  var mode = "dark";

  try {
    var saved = localStorage.getItem(
      "outreach-assistant-theme"
    );

    if (
      saved === "dark" ||
      saved === "light" ||
      saved === "system"
    ) {
      mode = saved;
    }
  } catch (error) {
    // Fall back to dark when storage is unavailable.
  }

  var prefersDark = window.matchMedia(
    "(prefers-color-scheme: dark)"
  ).matches;

  var resolved = mode === "system"
    ? (prefersDark ? "dark" : "light")
    : mode;

  document.documentElement.dataset.theme = resolved;
})();
`;

export default function RootLayout({children}: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: themeBootstrapScript,
          }}
        />
      </head>

      <body>
        <StyledComponentsRegistry>
          {children}
        </StyledComponentsRegistry>
      </body>
    </html>
  );
}
