
import { google } from "googleapis";

export const GMAIL_SCOPES = [
  // Create & manage gmail drafts
  "https://www.googleapis.com/auth/gmail.compose",
  // read messages, draft contents, sent messages, & attachments
  "https://www.googleapis.com/auth/gmail.readonly",
];

export function createGoogleOAuthClient() {
  const {
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI,
  } = process.env;

  if (
    !GOOGLE_CLIENT_ID ||
    !GOOGLE_CLIENT_SECRET ||
    !GOOGLE_REDIRECT_URI
  ) {
    throw new Error(
      "Missing Google OAuth configuration."
    );
  }

  return new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI
  );
}
