import { google } from "googleapis";
import { GET } from
  "../app/api/gmail/sent-candidates/route";

jest.mock("googleapis", () => ({
  google: { gmail: jest.fn() },
}));

jest.mock("@/lib/server/getConnectedGmailAccountKey", () => ({
  getConnectedGmailAccountKey: jest.fn(
    async () => "test-account"
  ),
}));

jest.mock("@/lib/server/gmailDraftOperations", () => ({
  getDraftOperation: jest.fn(async () => ({
    status: "uncertain",
    snapshot: {
      to: "director@example.com",
      subject: "Expected subject",
      bodyMarkdown: "Hello",
      attachments: [],
    },
  })),
}));

jest.mock("@/lib/server/gmailSession", () => ({
  getGmailSession: jest.fn(async () => ({
    gmailTokens: { accessToken: "fake-token" },
  })),
}));

jest.mock("@/lib/server/googleOAuth", () => ({
  createGoogleOAuthClient: jest.fn(() => ({
    setCredentials: jest.fn(),
  })),
}));

describe("Sent message candidate pagination", () => {
  const fingerprint = "a".repeat(64);

  const baseUrl =
    `http://localhost/api/gmail/sent-candidates?fingerprint=${fingerprint}`;

  const previousEnv = process.env.NODE_ENV;

  beforeAll(() => {
    process.env.NODE_ENV = "development";
  });

  afterAll(() => {
    process.env.NODE_ENV = previousEnv;
  });

  it("retrieves consecutive Sent pages and verifies headers", async () => {
    const list = jest.fn()
      .mockResolvedValueOnce({
        data: {
          messages: [
            { id: "sent-1" },
            { id: "sent-2" },
          ],
          nextPageToken: "page-two",
        },
      })
      .mockResolvedValueOnce({
        data: {
          messages: [{ id: "sent-3" }],
        },
      });

    const get = jest.fn(
      async ({ id }: { id: string }) => ({
        data: {
          id,
          payload: {
            headers: [
              {
                name: "To",
                value: id === "sent-2"
                  ? "other@example.com"
                  : "director@example.com",
              },
              {
                name: "Subject",
                value: id === "sent-2"
                  ? "Different subject"
                  : "Expected subject",
              },
            ],
          },
        },
      })
    );

    (google.gmail as jest.Mock).mockReturnValue({
      users: {
        messages: { list, get },
      },
    });

    const first = await GET(new Request(baseUrl));

    expect(first.status).toBe(200);

    const firstData = await first.json();

    expect(firstData).toMatchObject({
      searchScope: "sent",
      comparisonLevel: "headers-only",
      hasMore: true,
      nextPageToken: "page-two",
    });

    expect(firstData.candidates).toEqual([
      {
        messageId: "sent-1",
        subjectLine: "Expected subject",
        recipient: "match",
        subject: "match",
      },
      {
        messageId: "sent-2",
        subjectLine: "Different subject",
        recipient: "different",
        subject: "different",
      },
    ]);

    const second = await GET(
      new Request(
        `${baseUrl}&pageToken=page-two`
      )
    );

    expect(second.status).toBe(200);

    const secondData = await second.json();

    expect(secondData.candidates).toHaveLength(1);
    expect(secondData.candidates[0].messageId).toBe("sent-3");
    expect(secondData.hasMore).toBe(false);
    expect(secondData.nextPageToken).toBeNull();

    expect(list).toHaveBeenNthCalledWith(1, {
      userId: "me",
      labelIds: ["SENT"],
      q: "to:director@example.com",
      maxResults: 10,
    });

    expect(list).toHaveBeenNthCalledWith(2, {
      userId: "me",
      labelIds: ["SENT"],
      q: "to:director@example.com",
      maxResults: 10,
      pageToken: "page-two",
    });

    expect(get).toHaveBeenCalledWith({
      userId: "me",
      id: "sent-1",
      format: "metadata",
      metadataHeaders: ["To", "Subject"],
    });

    expect(get).toHaveBeenCalledTimes(3);
  });
});
