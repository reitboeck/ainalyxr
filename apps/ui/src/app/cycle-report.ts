import type { CycleReport, ProjectSummary, Proof, ReviewBasis } from "./api.js";
import { T } from "./i18n/index.js";
import { dateText, decisionLabel } from "./review.js";

export type SelectedReport = ReviewBasis & { report: CycleReport };

export function reportQuery(h: ReviewBasis, cycle?: string): URLSearchParams {
  const params = new URLSearchParams({ project: h.project, revision: String(h.revision), basis: h.basis });
  if (cycle) params.set("cycle", cycle);
  return params;
}

export function sameReportBasis(expected: ReviewBasis, now?: ReviewBasis): boolean {
  return !!now && expected.project === now.project && expected.revision === now.revision && expected.basis === now.basis;
}

/** The displayed request must still be current in the caller. A service rebuild
 * may advance only the response, within the same project and during this read. */
export function matchesReportRead(expected: ReviewBasis, result?: ReviewBasis, rebuiltFrom?: ReviewBasis): boolean {
  return sameReportBasis(expected, result) ||
    (!!result && expected.project === result.project && sameReportBasis(expected, rebuiltFrom));
}

export function cycleOptions(s: ProjectSummary) {
  const t = T().cycles;
  const labels = new Map(s.history?.states.map((x) => [x.id, x.name ?? decisionLabel(x.trigger === "manual" ? null : x.trigger)]));
  return (s.cycles ?? []).flatMap(({ cycle, action }) => {
    if (action.kind !== "start") return [];
    return [{ id: cycle.id, label: [labels.get(cycle.reference), dateText(cycle.at), cycle.id.slice(0, 8),
      s.cycle?.active.id === cycle.id ? t.live : t.closed].join(" · ") }];
  }).reverse();
}

export function proofLabel(p: Proof): string {
  const t = T().cycles;
  if (p.kind === "test") return [T().tests.title, p.id + " v" + p.version].join(" · ");
  if (p.kind === "external") return [t.external, t.evidence + " " + p.version].join(" · ");
  if (p.kind === "place") return [t.place, p.path + ":" + p.line].join(" · ");
  return [t.removed, p.path, t.callers, p.callers].join(" · ");
}

export function endLabel(end: CycleReport["end"]): string {
  const t = T().cycles;
  return end === null ? t.live : end === "end" ? t.ended : decisionLabel(end);
}
