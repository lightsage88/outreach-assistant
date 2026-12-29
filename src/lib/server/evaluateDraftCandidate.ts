
export type ComparisonResult =
  | "match"
  | "different"
  | "unavailable"
  | "not-checked";

export type CandidateEvidence = {
  recipient: ComparisonResult;
  subject: ComparisonResult;
  body: ComparisonResult;
  attachments: ComparisonResult;
};

export type CandidateVerdict =
  | "matching-content"
  | "different"
  | "inconclusive";

export function evaluateDraftCandidate(
  evidence: CandidateEvidence
): CandidateVerdict {
  const results = Object.values(evidence);

  // One confirmed mismatch is enough to reject
  // this candidate.
  if (results.includes("different")) {
    return "different";
  }

  // Every comparison must pass.
  if (results.every(result => result === "match")) {
    return "matching-content";
  }

  // Missing or unchecked evidence means
  // we cannot make a confident determination.
  return "inconclusive";
}
