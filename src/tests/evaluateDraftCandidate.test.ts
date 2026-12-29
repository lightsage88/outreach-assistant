
import {
  evaluateDraftCandidate,
  type CandidateEvidence,
} from "../lib/server/evaluateDraftCandidate";

const allMatching: CandidateEvidence = {
  recipient: "match",
  subject: "match",
  body: "match",
  attachments: "match",
};

describe("evaluateDraftCandidate", () => {
  it("recognizes fully matching content", () => {
    expect(
      evaluateDraftCandidate(allMatching)
    ).toBe("matching-content");
  });

  it("rejects a confirmed mismatch", () => {
    expect(
      evaluateDraftCandidate({
        ...allMatching,
        attachments: "different",
      })
    ).toBe("different");
  });

  it("does not accept unavailable evidence", () => {
    expect(
      evaluateDraftCandidate({
        ...allMatching,
        attachments: "unavailable",
      })
    ).toBe("inconclusive");
  });

  it("does not accept unchecked comparisons", () => {
    expect(
      evaluateDraftCandidate({
        ...allMatching,
        recipient: "not-checked",
      })
    ).toBe("inconclusive");
  });

  it("prioritizes a definite mismatch", () => {
    expect(
      evaluateDraftCandidate({
        ...allMatching,
        subject: "different",
        attachments: "unavailable",
      })
    ).toBe("different");
  });
});
