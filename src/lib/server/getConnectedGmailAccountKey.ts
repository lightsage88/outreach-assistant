
import { google } from "googleapis";

import { createGoogleOAuthClient } from "./googleOAuth";
import { getGmailSession } from "./gmailSession";
import { GmailNotConnectedError } from "./createGmailDraft";

export async function getConnectedGmailAccountKey():
  Promise<string> {
  const session = await getGmailSession();
  const tokens = session.gmailTokens;

  if (!tokens?.accessToken && !tokens?.refreshToken) {
    throw new GmailNotConnectedError();
  }

  const auth = createGoogleOAuthClient();

  auth.setCredentials({
    access_token: tokens.accessToken,
    refresh_token: tokens.refreshToken,
    expiry_date: tokens.expiryDate,
  });

  const gmail = google.gmail({
    version: "v1",
    auth,
  });

  const response = await gmail.users.getProfile({
    userId: "me",
  });

  const email = response.data.emailAddress
    ?.trim()
    .toLowerCase();

  if (!email) {
    throw new Error(
      "Could not identify the connected Gmail account."
    );
  }

  return email;
}
