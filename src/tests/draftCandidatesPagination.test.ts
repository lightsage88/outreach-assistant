
import { google } from "googleapis";
import { GET } from "../app/api/gmail/draft-candidates/route";

// Keep this test completely isolated from Google and MongoDB.
jest.mock("googleapis", () => ({
  google: { gmail: jest.fn() },
}));

jest.mock("@/lib/server/getConnectedGmailAccountKey", () => ({
  getConnectedGmailAccountKey: jest.fn(async () => "test-account"),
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
    gmailTokens: { accessToken: "fake-test-token" },
  })),
}));

jest.mock("@/lib/server/googleOAuth", () => ({
  createGoogleOAuthClient: jest.fn(() => ({
    setCredentials: jest.fn(),
  })),
}));

describe("Gmail draft candidate pagination", () => {
  const fingerprint = "a".repeat(64);
  const baseUrl =
    `http://localhost/api/gmail/draft-candidates?fingerprint=${fingerprint}`;

  const previousEnv = process.env.NODE_ENV;

  beforeAll(() => {
    Reflect.set(process.env, "NODE_ENV", "development");
  });

  afterAll(() => {
    if (previousEnv === undefined) {
      Reflect.deleteProperty(process.env, "NODE_ENV");
    } else {
      Reflect.set(process.env, "NODE_ENV", previousEnv);
    }
  });

  it("retrieves consecutive pages without skipping candidates", async () => {
    const list = jest.fn()
      .mockResolvedValueOnce({
        data: {
          drafts: [{ id: "draft-1" }, { id: "draft-2" }],
          nextPageToken: "page-two",
        },
      })
      .mockResolvedValueOnce({
        data: {
          drafts: [{ id: "draft-3" }],
        },
      });

    // A different subject prevents unnecessary body downloads.
    const get = jest.fn(async ({ id }: { id: string }) => ({
      data: {
        message: {
          id: `message-${id}`,
          payload: {
            headers: [
              { name: "To", value: "director@example.com" },
              { name: "Subject", value: "Different subject" },
            ],
          },
        },
      },
    }));

    (google.gmail as jest.Mock).mockReturnValue({
      users: {
        drafts: { list, get },
      },
    });

    // First page
    const first = await GET(new Request(baseUrl));
    expect(first.status).toBe(200);

    const firstData = await first.json();
    expect(firstData.candidates[0]).toMatchObject({
    subjectLine: "Different subject",
    subject: "different",
    });
    expect(firstData.candidates.map(
      (candidate: { draftId: string }) => candidate.draftId
    )).toEqual(["draft-1", "draft-2"]);

    expect(firstData.hasMore).toBe(true);
    expect(firstData.nextPageToken).toBe("page-two");

    // Second page
    const second = await GET(
      new Request(
        `${baseUrl}&pageToken=${encodeURIComponent(firstData.nextPageToken)}`
      )
    );

    expect(second.status).toBe(200);

    const secondData = await second.json();

    expect(secondData.candidates.map(
      (candidate: { draftId: string }) => candidate.draftId
    )).toEqual(["draft-3"]);

    expect(secondData.hasMore).toBe(false);
    expect(secondData.nextPageToken).toBeNull();

    // Verify that we actually forwarded the token to Gmail.
    expect(list).toHaveBeenNthCalledWith(1, {
      userId: "me",
      q: "to:director@example.com",
      maxResults: 10,
    });

    expect(list).toHaveBeenNthCalledWith(2, {
      userId: "me",
      q: "to:director@example.com",
      maxResults: 10,
      pageToken: "page-two",
    });
  });
});
