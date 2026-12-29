import { linesOf } from "./facts.js";
import { T } from "./i18n.js";
import { LIST_LIMITS, OVERVIEW_QUESTIONS } from "./prompts.js";
import type { AnchoredSections, CitedLocation, LocationStatus, Section } from "./types.js";

/**
 * Formal checks of an answer. They prove that a quote stands where it is cited and that an
 * explanation is attached to the line it claims. They never prove that a statement is true.
 */

const NEAR = 5;

function norm(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function parseLines(value: unknown): readonly [number, number] | null {
  const match = /^\s*(\d+)\s*(?:[-–]\s*(\d+))?\s*$/.exec(String(value ?? ""));
  if (!match) return null;
  const first = Number(match[1]);
  return [first, Number(match[2] ?? first)];
}

/** An empty list is explicit. Never infer one or discard individual entries of a malformed list. */
export function answerList(value: unknown, key: string): Record<string, unknown>[] {
  if (!Array.isArray(value) || !value.every((x) => x !== null && typeof x === "object" && !Array.isArray(x))) {
    throw new Error(T().answers.badList(key));
  }
  return value;
}

export function answerNotes(value: unknown, key: string): string[] {
  if (!Array.isArray(value) || !value.every((x) => typeof x === "string" && x.trim() !== "")) {
    throw new Error(T().answers.badList(key));
  }
  return value.map((x: string) => x.trim());
}

/** The model's text from the client's JSON envelope, with a code fence stripped if present. */
export function parseAnswer(resultText: string): unknown {
  try {
    return JSON.parse(resultText.trim().replace(/^```[a-z]*\s*|\s*```$/g, ""));
  } catch {
    // Never repaired: what a cut answer lost cannot be seen, and a filled-in rest is invented.
    throw new Error(T().answers.notJson);
  }
}

export function isLocation(value: unknown): value is CitedLocation {
  return typeof value === "object" && value !== null && "datei" in value && "zeilen" in value && "zitat" in value;
}

/** Every cited location anywhere inside an answer. */
export function locationsIn(value: unknown): unknown[] {
  if (Array.isArray(value)) return value.flatMap(locationsIn);
  if (typeof value !== "object" || value === null) return [];
  const own = "datei" in value && "zeilen" in value ? [value] : [];
  return [...own, ...Object.values(value).flatMap(locationsIn)];
}

/**
 * `texts` holds exactly the files that were in the prompt. A path outside of it is a
 * failure of its own kind: the model cited something it was never shown.
 */
export function checkLocation(texts: ReadonlyMap<string, string>, location: unknown): LocationStatus {
  if (!isLocation(location)) return "malformed";
  const text = texts.get(String(location.datei));
  if (text === undefined) return "bad_file";
  const lines = linesOf(text);
  const span = parseLines(location.zeilen);
  if (!span || span[0] < 1 || span[0] > span[1] || span[1] > lines.length) return "bad_lines";
  const [first, last] = span;
  const quote = norm(String(location.zitat));
  if (!quote) return "quote_not_found";
  const cited = lines.slice(first - 1, last);
  if (cited.some((line) => norm(line).includes(quote))) return "ok";
  if (norm(cited.join(" ")).includes(quote)) return "ok_multiline";
  // A quote a few lines off is a different failure than an invented one; keep them apart.
  if (lines.slice(Math.max(0, first - 1 - NEAR), last + NEAR).some((line) => norm(line).includes(quote))) return "quote_within_5_lines";
  return norm(lines.join(" ")).includes(quote) ? "quote_elsewhere_in_file" : "quote_not_found";
}

/**
 * Every place a quote stands in a file, as the lines each spans, in file order. Lines are joined
 * as the quote check joins them, so that a sentence over hard-wrapped lines is found (decision 83).
 */
export function quoteSpans(text: string, quote: string): [number, number][] {
  const q = norm(quote);
  if (q === "") return [];
  // Joined with one space between non-empty lines, with where each line starts.
  let joined = "";
  const starts: { at: number; line: number }[] = [];
  linesOf(text).map(norm).forEach((line, i) => {
    if (line === "") return;
    if (joined !== "") joined += " ";
    starts.push({ at: joined.length, line: i + 1 });
    joined += line;
  });
  const lineAt = (pos: number) => { let found = starts[0]!.line; for (const s of starts) { if (s.at > pos) break; found = s.line; } return found; };
  const out: [number, number][] = [];
  for (let hit = joined.indexOf(q); hit >= 0; hit = joined.indexOf(q, hit + 1)) out.push([lineAt(hit), lineAt(hit + q.length - 1)]);
  return out;
}

/**
 * What the check of a cited place found besides its status, so that a text can say what happened:
 * where the quote stands, nearest to the cited lines, when it does not stand at them; how many lines
 * the file has, when the cited lines are not in it. Empty when there is nothing to add.
 */
export interface PlaceDetail {
  readonly found?: [number, number];
  readonly fileLines?: number;
}

export function placeDetail(texts: ReadonlyMap<string, string>, location: unknown, status: LocationStatus): PlaceDetail {
  if (!isLocation(location)) return {};
  const text = texts.get(String(location.datei));
  if (text === undefined) return {};
  if (status === "bad_lines") return { fileLines: linesOf(text).length };
  if (status !== "quote_within_5_lines" && status !== "quote_elsewhere_in_file") return {};
  const first = parseLines(location.zeilen)?.[0] ?? 1;
  const spans = quoteSpans(text, String(location.zitat));
  const distance = (s: [number, number]) => Math.min(Math.abs(s[0] - first), Math.abs(s[1] - first));
  const nearest = spans.reduce<[number, number] | null>((best, s) => (best === null || distance(s) < distance(best) ? s : best), null);
  return nearest ? { found: nearest } : {};
}

export function countLocations(texts: ReadonlyMap<string, string>, answer: unknown): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const location of locationsIn(answer)) {
    const status = checkLocation(texts, location);
    counts[status] = (counts[status] ?? 0) + 1;
  }
  return counts;
}

/**
 * Explanations between the lines: one is shown only if its quote stands in the cited first
 * line, or within three lines of it (then it moves there and is counted). Anything else is
 * dropped, so no explanation can sit at a place it was not written for.
 */
export function anchorSections(fileText: string, sections: unknown): AnchoredSections {
  const lines = linesOf(fileText);
  const kept: Section[] = [];
  let moved = 0;
  let dropped = 0;
  for (const [index, raw] of (Array.isArray(sections) ? sections : []).entries()) {
    const item = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
    const span = parseLines(item["zeilen"]);
    const quote = norm(String(item["zitat"] ?? ""));
    if (!span || !quote) {
      dropped += 1;
      continue;
    }
    const [first, last] = span;
    const hit = [0, 1, -1, 2, -2, 3, -3].map((d) => first + d)
      .find((n) => n >= 1 && n <= lines.length && norm(lines[n - 1] ?? "").includes(quote));
    if (hit === undefined) {
      dropped += 1;
      continue;
    }
    if (hit !== first) moved += 1;
    kept.push({
      index,
      first: hit,
      last: Math.max(hit, Math.min(last, lines.length)),
      level: item["ebene"] === 2 ? 2 : 1,
      look: item["art"] === "hinsehen",
      title: String(item["titel"] ?? ""),
      text: String(item["erklaerung"] ?? ""),
    });
  }
  kept.sort((a, b) => a.first - b.first || a.level - b.level);
  return { sections: kept, moved, dropped };
}

type Raw = Record<string, unknown>;
const record = (value: unknown): Raw => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Raw) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const filled = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";

const shapes: readonly (readonly [string, (value: unknown) => boolean])[] = [
  ["L1", (v) => filled(record(v)["aussage"])],
  ["L2", Array.isArray],
  ["L3", Array.isArray],
  ["L4", (v) => filled(record(v)["aussage"])],
  ["L5", Array.isArray],
  ["L6", Array.isArray],
  ["L7", (v) => Array.isArray(record(v)["beziehungen"]) && Array.isArray(record(v)["wege"])],
  ["L8", Array.isArray],
  ["sicherheit", (v) => filled(record(v)["stufe"])],
  ["nicht_gesehen", Array.isArray],
];

/** What an overview lacks: absent, or there without the form that would make it an answer. */
export function missingOverviewKeys(answer: unknown): string[] {
  const object = record(answer);
  return shapes.filter(([key, ok]) => !ok(object[key])).map(([key]) => key);
}

/** True if none of the eight questions is answered; such an answer is not kept. */
export function isEmptyOverview(answer: unknown): boolean {
  const missing = new Set(missingOverviewKeys(answer));
  return OVERVIEW_QUESTIONS.every(([key]) => missing.has(key) || list(record(answer)[key]).length === 0 && Array.isArray(record(answer)[key]));
}

export interface Coverage {
  /** Files that were described but stand in no component. */
  readonly unassigned: readonly string[];
  readonly twice: readonly string[];
  /** Paths the answer names that were not among the files. */
  readonly unknown: readonly string[];
}

/** The rule "every file in exactly one component", checked instead of believed. */
export function componentCoverage(answer: unknown, paths: readonly string[]): Coverage {
  const count = new Map<string, number>();
  for (const component of list(record(answer)["L5"])) {
    for (const path of list(record(component)["dateien"])) count.set(String(path), (count.get(String(path)) ?? 0) + 1);
  }
  const given = new Set(paths);
  return {
    unassigned: paths.filter((path) => !count.has(path)),
    twice: [...count].filter(([, n]) => n > 1).map(([path]) => path),
    unknown: [...count.keys()].filter((path) => !given.has(path)),
  };
}

/** Lists of an overview that are as long as the form allows, so something may be left out. */
export function reachedLimits(answer: unknown): string[] {
  const a = record(answer);
  const lengths = { L2: list(a["L2"]).length, L7: list(record(a["L7"])["wege"]).length, L8: list(a["L8"]).length, VW: list(a["vorgabe_widersprueche"]).length };
  return (Object.keys(lengths) as (keyof typeof lengths)[]).filter((key) => lengths[key] >= LIST_LIMITS[key]);
}

/** Line ranges with text that no explanation covers. Blank lines alone are no gap. */
export function unexplainedRanges(fileText: string, sections: readonly Section[]): (readonly [number, number])[] {
  const lines = linesOf(fileText);
  const covered = new Set<number>();
  for (const s of sections) for (let n = s.first; n <= s.last; n++) covered.add(n);
  const open = lines.map((line, i) => [i + 1, line.trim() !== ""] as const).filter(([n, text]) => text && !covered.has(n)).map(([n]) => n);
  const out: [number, number][] = [];
  for (const n of open) {
    const last = out[out.length - 1];
    // Only blank or explained lines in between decide whether two gaps are one.
    if (last && lines.slice(last[1], n - 1).every((line, i) => line.trim() === "" && !covered.has(last[1] + 1 + i))) last[1] = n;
    else out.push([n, n]);
  }
  return out;
}

/** An explanation that explains nothing must not count as one. */
export function isExplanation(fileText: string, answer: unknown): boolean {
  const a = record(answer);
  if (!filled(record(a["datei"])["zweck"])) return false;
  return fileText.trim() === "" || anchorSections(fileText, a["abschnitte"]).sections.some((s) => s.text.trim() !== "");
}

/**
 * How one cited location is recognised again: file, lines and quote with its spaces evened out.
 * Used to show the check of each single location beside it, and to compare a summary's locations
 * with those of the answers it was built from. Null for something that is not a location.
 */
export function locationKey(location: unknown): string | null {
  if (!isLocation(location)) return null;
  return `${String(location.datei)}|${String(location.zeilen).replace(/\s+/g, "")}|${norm(String(location.zitat))}`;
}

/**
 * The check of every single location of an answer, by its key. `texts` holds the files the
 * answer may cite, as they are now; a location in a file that is cited but missing from `texts`
 * and named in `skip` is left out (a changed file: its check would say nothing about the answer).
 */
export function locationChecks(texts: ReadonlyMap<string, string>, answer: unknown, skip: ReadonlySet<string> = new Set()): Record<string, LocationStatus> {
  const out: Record<string, LocationStatus> = {};
  for (const location of locationsIn(answer)) {
    const key = locationKey(location);
    if (key === null || (isLocation(location) && skip.has(String(location.datei)))) continue;
    out[key] = checkLocation(texts, location);
  }
  return out;
}

/** For each location whose check says more than its status, what it says (see `placeDetail`), by its key. */
export function locationDetails(texts: ReadonlyMap<string, string>, answer: unknown, skip: ReadonlySet<string> = new Set()): Record<string, PlaceDetail> {
  const out: Record<string, PlaceDetail> = {};
  for (const location of locationsIn(answer)) {
    const key = locationKey(location);
    if (key === null || (isLocation(location) && skip.has(String(location.datei)))) continue;
    const detail = placeDetail(texts, location, checkLocation(texts, location));
    if (detail.found || detail.fileLines !== undefined) out[key] = detail;
  }
  return out;
}

/**
 * The locations of a summary that stand in none of the answers to the parts. The summary is to
 * take them over unchanged and to form none of its own; this says where it did not, without AI.
 * Such a location may still stand in the code: that is checked apart and is no proof either way.
 */
export function locationsNotFromParts(summary: unknown, parts: readonly unknown[]): string[] {
  const known = new Set(parts.flatMap((answer) => locationsIn(answer).map(locationKey)).filter((k): k is string => k !== null));
  return [...new Set(locationsIn(summary).map(locationKey).filter((k): k is string => k !== null && !known.has(k)))];
}

/**
 * Entries of L8 whose locations lie in a file that their own way does not name. The way leads in
 * files from the entry point to where the effect happens, so a location outside of it does not
 * belong to that way, or the way is incomplete. Read without AI; it does not say which is so.
 */
export function offPathLocations(answer: unknown): { readonly entry: number; readonly files: readonly string[] }[] {
  const list = typeof answer === "object" && answer !== null ? (answer as Record<string, unknown>)["L8"] : undefined;
  if (!Array.isArray(list)) return [];
  return list.flatMap((raw, entry) => {
    const item = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
    const way = new Set((Array.isArray(item["weg"]) ? item["weg"] : []).map((step) => String(step).split(":")[0]));
    if (way.size === 0) return [];
    const files = [...new Set((Array.isArray(item["fundstellen"]) ? item["fundstellen"] : []).filter(isLocation).map((l) => String(l.datei)).filter((f) => !way.has(f)))];
    return files.length > 0 ? [{ entry, files }] : [];
  });
}

/** A place to look at more closely, as the file's info names it, with what its check found. */
export interface LookPlace {
  readonly zeile: number | null;
  readonly worauf: string;
  /**
   * "ok": the quote stands in the line. "moved": it stands within three lines and the line moved
   * there. "line_only": the answer has no quote (answers from before the quote was asked for); only
   * that the line exists is checked. "not_found": the quote is not near the line, so no line is
   * given; the pointer is kept as the model's text, never moved somewhere it was not written for.
   */
  readonly check: "ok" | "moved" | "line_only" | "not_found";
}

/**
 * The places under "look more closely" in a file's info, each checked like an explanation between
 * the lines: by its quote, within three lines of the line named. The rest of the info is kept as
 * it is; null stays null.
 */
export function anchorLooks(fileText: string, info: unknown): unknown {
  if (typeof info !== "object" || info === null || Array.isArray(info)) return info ?? null;
  const raw = (info as Record<string, unknown>)["hinsehen"];
  if (!Array.isArray(raw)) return info;
  const lines = linesOf(fileText);
  const looks = raw.map((value): LookPlace => {
    const item = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
    const worauf = String(item["worauf"] ?? "");
    const line = Number.isInteger(item["zeile"]) ? (item["zeile"] as number) : null;
    const valid = line !== null && line >= 1 && line <= lines.length ? line : null;
    const quote = norm(String(item["zitat"] ?? ""));
    if (!quote) return { zeile: valid, worauf, check: valid === null ? "not_found" : "line_only" };
    if (line === null) return { zeile: null, worauf, check: "not_found" };
    const hit = [0, 1, -1, 2, -2, 3, -3].map((d) => line + d).find((n) => n >= 1 && n <= lines.length && norm(lines[n - 1] ?? "").includes(quote));
    return hit === undefined ? { zeile: null, worauf, check: "not_found" } : { zeile: hit, worauf, check: hit === line ? "ok" : "moved" };
  });
  return { ...(info as Record<string, unknown>), hinsehen: looks };
}
