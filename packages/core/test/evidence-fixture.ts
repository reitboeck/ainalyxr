import { changeTestEvidence, type ReviewInput, type StoredReview } from "../src/index.js";

/** A reviewer explicitly assessed an invented result for the given scope. */
export function evidenced(s: StoredReview, input: ReviewInput, target = "DF2"): StoredReview {
  const report = { id: "run", version: 1 };
  const draft = changeTestEvidence(s, input, { kind: "test", ...report, source: "lab", state: "build 1" }, () => "fixture")!;
  return changeTestEvidence(draft.current, input, { kind: "result", id: "case1", version: 1, test: report, target,
    area: "scenario", result: "ok", limits: "full", matched: true, paths: [input.scoped[0]!],
    outcome: "passed", sufficient: true }, () => "fixture")!.current;
}
