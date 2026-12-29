import type { Location, Overview } from "./api.js";
import { T } from "./i18n/index.js";
import { linesOf, placeSays } from "./places.js";

/**
 * The checks without AI beside each single cited place of an overview. The service checks; here
 * is only how a place is recognised and what is said beside it. A mark says that a quote does not
 * stand where cited, or that a summary formed a place of its own; no mark is never "true".
 */

/** Must give the same key as `locationKey` of the core (packages/core/src/answers.ts); a test holds both to one example. */
export function locationKey(location: Pick<Location, "datei" | "zeilen" | "zitat">): string {
  return `${String(location.datei)}|${String(location.zeilen).replace(/\s+/g, "")}|${String(location.zitat ?? "").replace(/\s+/g, " ").trim()}`;
}

const OK = new Set(["ok", "ok_multiline"]);

/** What stands beside one place, or null when there is nothing to mark: what happened, with the lines, and what one can do. */
export function locationNote(overview: Pick<Overview, "checks" | "notFromParts" | "placeDetails">, location: Pick<Location, "datei" | "zeilen" | "zitat">): string | null {
  const t = T().overview.place;
  const key = locationKey(location);
  const status = overview.checks?.[key];
  const notes: string[] = [];
  const says = status === undefined ? null : placeSays({ status, lines: linesOf(location.zeilen), quote: String(location.zitat ?? ""), ...overview.placeDetails?.[key] }, "overview");
  if (says) notes.push(`${says.what} ${says.todo}`);
  if (overview.notFromParts?.includes(key)) notes.push(t.notFromParts);
  return notes.length > 0 ? notes.join(" · ") : null;
}

/** The lines above the overview for the marks below: how many, never which are right. */
export function placeNotes(overview: Pick<Overview, "checks" | "notFromParts" | "offPath">): string[] {
  const t = T().overview;
  const bad = Object.values(overview.checks ?? {}).filter((s) => !OK.has(s)).length;
  return [
    ...(bad > 0 ? [t.badPlaces(bad)] : []),
    ...((overview.notFromParts?.length ?? 0) > 0 ? [t.notFromParts(overview.notFromParts!.length)] : []),
    ...((overview.offPath?.length ?? 0) > 0 ? [t.offPath(overview.offPath.length)] : []),
  ];
}
