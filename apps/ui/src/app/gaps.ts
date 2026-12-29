import { overviewName } from "./names.js";
import type { Overview, Summary } from "./api.js";
import { T } from "./i18n/index.js";

/** Wording for what is missing. A gap that is not said would look like a complete result. */

const some = (paths: readonly string[]) => T().overview.some(paths.slice(0, 3).join(", "), Math.max(0, paths.length - 3));

export function overviewNotes(o: Pick<Overview, "uncovered" | "coverage" | "limits"> & Partial<Pick<Overview, "stages">>): string[] {
  const { unassigned, twice, unknown } = o.coverage;
  const t = T().overview;
  return [
    ...(o.uncovered.length > 0 ? [t.uncovered(some(o.uncovered))] : []),
    ...(unassigned.length > 0 ? [t.unassigned(some(unassigned))] : []),
    ...(twice.length > 0 ? [t.twice(some(twice))] : []),
    ...(unknown.length > 0 ? [t.unknown(some(unknown))] : []),
    ...(o.limits.length > 0 ? [t.limits(o.limits.map(overviewName).join(" · "))] : []),
    ...(o.stages && o.stages.length > 0 ? [t.stages(o.stages.map((stage) => stage.length), o.stages[0]!.map((group) => group.join(", ")))] : []),
  ];
}

/** Gaps of a project by reason, the most frequent first. */
export function gapGroups(gaps: Summary["gaps"]): { reason: string; paths: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const gap of gaps) groups.set(gap.reason, [...(groups.get(gap.reason) ?? []), gap.path]);
  return [...groups].map(([reason, paths]) => ({ reason, paths })).sort((a, b) => b.paths.length - a.paths.length);
}

export function rangesText(ranges: readonly (readonly [number, number])[]): string {
  return ranges.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(", ");
}
