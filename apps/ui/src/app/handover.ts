import type { FindingView } from "./api.js";

/**
 * Which findings are ticked at first (decision 75): those of the latest answers that hold, are
 * open or need a test, as in the check sheet. "Does not hold" and "irrelevant" go only when the
 * user ticks them.
 */
export function firstChosen(findings: readonly Pick<FindingView, "id" | "v" | "earlier" | "fixed">[]): string[] {
  return findings.filter((f) => !f.fixed && !f.earlier && (f.v === "stimmt" || f.v === "offen" || f.v === "test")).map((f) => f.id);
}

/** The ids in the order the findings stand, so that the text follows the list and not the clicks. */
export function inOrder(findings: readonly Pick<FindingView, "id">[], chosen: ReadonlySet<string>): string[] {
  return findings.filter((f) => chosen.has(f.id)).map((f) => f.id);
}
