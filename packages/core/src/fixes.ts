import { answerList, answerNotes, checkLocation, isLocation, locationKey, locationsIn, parseLines, type PlaceDetail } from "./answers.js";
import { inputTokens } from "./estimate.js";
import { linesOf } from "./facts.js";
import { T } from "./i18n.js";
import { claimedLayers, type LayerBreak } from "./layers.js";
import { numbered, withGuidanceNote, type PromptFile } from "./prompts.js";
import type { Estimate, LocationStatus } from "./types.js";

/**
 * Work instructions for contradictions (user request, 2026-12-05; decision 45).
 * The contradictions themselves are read without AI from a stored overview: layer breaks, cited
 * locations whose quote does not stand where cited, and the contradictions between guidance files
 * that the overview's model named. A model is asked, only on the user's click, how each could be
 * resolved; its answer is a claim like every other. Contracts:
 * - The model never decides a contradiction and never says that something is resolved; the prompt
 *   says so, and the answer is shown as an AI statement.
 * - Every contradiction asked about is answered, as an instruction or as "not handled" with a
 *   reason; an answer that leaves one out, names one twice or one not asked is discarded whole.
 * - Code goes along only as excerpts around the places named, so a location the model cites is
 *   checked against exactly the lines it saw (`seenTexts`).
 * - Stored values are data, never sentences: the text of a contradiction is said in the language
 *   shown when it is shown.
 */

export type ContradictionKind = "schicht" | "fundstelle" | "vorgabe";

export interface FixPlace { readonly path: string; readonly first: number; readonly last: number }

/** One contradiction as data; `key` tells it apart by its content, never by a title. */
export type Contradiction =
  | { readonly kind: "schicht"; readonly key: string; readonly brk: LayerBreak }
  | { readonly kind: "fundstelle"; readonly key: string; readonly question: string; readonly path: string; readonly lines: string; readonly quote: string; readonly status: LocationStatus; readonly detail?: PlaceDetail }
  | { readonly kind: "vorgabe"; readonly key: string; readonly claim: string; readonly places: readonly FixPlace[]; readonly incomplete?: true; readonly index?: number };

/** How many contradictions one call asks about; the rest is named, never dropped unsaid. */
export const MAX_FIX_ITEMS = 30;
/** The form allows this many locations per instruction; far more is no answer in that form. */
export const MAX_FIX_PLACES = 4;
const HARD_FIX_PLACES = 10;
/** Lines of code sent before and after each place named. */
export const FIX_CONTEXT = 8;

const BAD: ReadonlySet<LocationStatus> = new Set(["malformed", "bad_file", "bad_lines", "quote_not_found", "quote_within_5_lines", "quote_elsewhere_in_file"]);

type Raw = Record<string, unknown>;
const record = (value: unknown): Raw => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Raw) : {});
const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

function placeOf(location: unknown): FixPlace | null {
  if (!isLocation(location)) return null;
  const span = parseLines(location.zeilen);
  return span && typeof location.datei === "string" ? { path: location.datei, first: span[0], last: span[1] } : null;
}

/**
 * The contradictions of an overview, in the order the app shows them: layer breaks, then cited
 * locations not confirmed (per question, each once), then contradictions between guidance files.
 * `checks` is the check of every single location by its key, as the service computes it against
 * the files as they are now; a location left out of it (its file changed) is not counted here.
 */
export function contradictionsOf(answer: unknown, breaks: readonly LayerBreak[], checks: Readonly<Record<string, LocationStatus>>, details: Readonly<Record<string, PlaceDetail>> = {}): Contradiction[] {
  const out: Contradiction[] = breaks.map((brk) => ({ kind: "schicht", key: `schicht|${brk.from}|${brk.line}|${brk.to}`, brk }));
  const seen = new Set<string>();
  for (const [question, value] of Object.entries(record(answer))) {
    if (question === "vorgabe_widersprueche") continue;
    for (const location of locationsIn(value)) {
      if (!isLocation(location)) continue;
      const key = locationKey(location) ?? "";
      const status = checks[key];
      if (status === undefined || !BAD.has(status) || seen.has(`${question}|${key}`)) continue;
      seen.add(`${question}|${key}`);
      const detail = details[key];
      out.push({ kind: "fundstelle", key: `fundstelle|${question}|${key}`, question, path: String(location.datei), lines: String(location.zeilen), quote: String(location.zitat), status, ...(detail ? { detail } : {}) });
    }
  }
  const conflicts = record(answer)["vorgabe_widersprueche"];
  (Array.isArray(conflicts) ? conflicts.map(record) : []).forEach((raw, index) => {
    const claim = text(raw["aussage"]);
    if (claim === "") return;
    const places = locationsIn(raw["fundstellen"]).map(placeOf).filter((p): p is FixPlace => p !== null);
    const incomplete = !Array.isArray(raw["fundstellen"]) || raw["fundstellen"].length !== places.length
      || places.some((p) => !p.path.trim() || p.first < 1 || p.last < p.first);
    out.push({ kind: "vorgabe", ...(incomplete ? { incomplete: true } : {}), key: `vorgabe|${claim}|${places.map((p) => `${p.path}:${p.first}-${p.last}`).join(",")}`, claim, places, index });
  });
  return out;
}

/** The places of the code a contradiction names, to send the lines around them. */
export function placesOf(c: Contradiction): FixPlace[] {
  if (c.kind === "schicht") return [{ path: c.brk.from, first: c.brk.line, last: c.brk.line }];
  if (c.kind === "fundstelle") {
    const span = parseLines(c.lines);
    return span ? [{ path: c.path, first: span[0], last: span[1] }] : [];
  }
  return [...c.places];
}

/** Whether a tool read it or a model said it; the app and the prompt show it with every contradiction. */
export const byTool = (c: Contradiction): boolean => c.kind !== "vorgabe";

/** The contradiction as one sentence in the language now set. */
export function contradictionText(c: Contradiction): string {
  const t = T().fixes.item;
  if (c.kind === "schicht") return t.layer(c.brk.from, c.brk.line, c.brk.to, c.brk.fromLayer, c.brk.toLayer);
  if (c.kind === "fundstelle") {
    const found = c.detail?.found;
    const more = found ? " " + T().fixes.found(found[0] === found[1] ? String(found[0]) : `${found[0]}-${found[1]}`)
      : c.detail?.fileLines !== undefined ? " " + T().fixes.fileLines(c.detail.fileLines) : "";
    return t.place(c.question, c.path, c.lines, c.quote, T().fixes.status[c.status]) + more;
  }
  return t.guidance(c.claim) + (c.places.length ? " " + t.places(c.places.map((p) => `${p.path}:${p.first === p.last ? p.first : `${p.first}-${p.last}`}`).join(", ")) : "");
}

/** The ids the prompt gives the contradictions it asks about; the same in every language. */
export const fixIds = (count: number): string[] => Array.from({ length: count }, (_, i) => `W${i + 1}`);

/** Line ranges per file that go along: each place widened by FIX_CONTEXT, overlapping ranges joined. */
export function excerptRanges(places: readonly FixPlace[], lineCount: (path: string) => number | null): Map<string, (readonly [number, number])[]> {
  const out = new Map<string, (readonly [number, number])[]>();
  for (const path of [...new Set(places.map((p) => p.path))].sort()) {
    const total = lineCount(path);
    if (total === null || total === 0) continue;
    const spans = places.filter((p) => p.path === path && p.first >= 1 && p.first <= total)
      .map((p) => [Math.max(1, p.first - FIX_CONTEXT), Math.min(total, Math.max(p.first, p.last) + FIX_CONTEXT)] as const)
      .sort((a, b) => a[0] - b[0]);
    const joined: [number, number][] = [];
    for (const [a, b] of spans) {
      const last = joined.at(-1);
      if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b);
      else joined.push([a, b]);
    }
    if (joined.length > 0) out.set(path, joined);
  }
  return out;
}

/** The lines of the ranges with their numbers in the file; "…" where lines are left out. */
export function excerptText(fileText: string, ranges: readonly (readonly [number, number])[]): string {
  const lines = linesOf(fileText);
  const parts = ranges.map(([a, b]) => lines.slice(a - 1, b).map((line, i) => `${String(a + i).padStart(4)}| ${line}`).join("\n"));
  const head = ranges[0] && ranges[0][0] > 1 ? "   …\n" : "";
  const tail = ranges.at(-1) && (ranges.at(-1) as readonly [number, number])[1] < lines.length ? "\n   …" : "";
  return head + parts.join("\n   …\n") + tail;
}

/**
 * The texts a cited location is checked against: guidance whole, code with every line that did not
 * go along emptied. A quote from a line the model never saw is then "not found", as it should be.
 */
export function seenTexts(guidance: readonly PromptFile[], code: ReadonlyMap<string, string>, ranges: ReadonlyMap<string, readonly (readonly [number, number])[]>): Map<string, string> {
  const out = new Map(guidance.map((g) => [g.entry.path, g.text]));
  for (const [path, spans] of ranges) {
    const lines = linesOf(code.get(path) ?? "");
    out.set(path, lines.map((line, i) => (spans.some(([a, b]) => i + 1 >= a && i + 1 <= b) ? line : "")).join("\n"));
  }
  return out;
}

/** The fix prompt with its material as text, filled from the project or with placeholders. */
export interface FixSlots {
  readonly state: string;
  readonly items: string;
  /** The claimed layers as list lines; empty when no layer break is asked about. */
  readonly layers: string;
  readonly guidance: string;
  readonly excerpts: string;
}

export function fixText(slots: FixSlots): string {
  const p = T().prompts;
  const t = T().fixes;
  return [
    t.task,
    p.subjectHeading + "\n\n" + t.subject(slots.state),
    t.itemsHeading + "\n\n" + slots.items + "\n",
    ...(slots.layers ? [t.layersHeading + "\n\n" + slots.layers + "\n"] : []),
    p.guidanceHeading + "\n\n" + p.numberedNote + "\n\n" + slots.guidance + "\n",
    t.excerptsHeading + "\n\n" + t.excerptsNote + "\n\n" + slots.excerpts + "\n",
    t.form(MAX_FIX_PLACES),
  ].join("\n");
}

export interface FixInput {
  readonly state: string;
  readonly answer: unknown;
  readonly items: readonly Contradiction[];
  readonly guidance: readonly PromptFile[];
  /** What the guidance rests on (decision 86); empty when nothing is to be said. */
  readonly guidanceNote?: string;
  /** Full texts of the code files the places name; only the excerpts go along. */
  readonly code: ReadonlyMap<string, string>;
}

export function fixRanges(items: readonly Contradiction[], code: ReadonlyMap<string, string>, guidance: readonly PromptFile[]) {
  const inGuidance = new Set(guidance.map((g) => g.entry.path));
  return excerptRanges(items.flatMap(placesOf).filter((p) => !inGuidance.has(p.path)), (path) => (code.has(path) ? linesOf(code.get(path) ?? "").length : null));
}

/** Also checked for possible secrets before handing over the prompt. */
export function fixLayers(input: FixInput): string {
  const t = T().fixes;
  return input.items.some((c) => c.kind === "schicht")
    ? claimedLayers(input.answer).map((l) => t.layerLine(l.name, l.paths.join(", "), l.mayUse.join(", ") || t.layerNone)).join("\n") : "";
}

export function fixPrompt(input: FixInput): string {
  const t = T().fixes;
  const ids = fixIds(input.items.length);
  const layers = fixLayers(input);
  const ranges = fixRanges(input.items, input.code, input.guidance);
  const excerpts = [...ranges].map(([path, spans]) => `=== ${path} ===\n${excerptText(input.code.get(path) ?? "", spans)}`).join("\n\n");
  return fixText({
    state: input.state,
    items: input.items.map((c, i) => `## ${ids[i]} (${byTool(c) ? t.item.byTool : t.item.byAi})\n${contradictionText(c)}`).join("\n\n"),
    layers,
    guidance: withGuidanceNote(input.guidance.map((g) => `=== ${g.entry.path} ===\n${numbered(g.text)}`).join("\n\n") || T().prompts.noGuidance, input.guidanceNote),
    excerpts: excerpts || t.noExcerpts,
  });
}

export const FIX_OUTPUT_FIXED = 800;
export const FIX_OUTPUT_PER_ITEM = 500;

export function estimateFix(promptBytes: number, items: number): Estimate {
  return { inputTokens: inputTokens(0, 0, promptBytes), outputTokens: FIX_OUTPUT_FIXED + FIX_OUTPUT_PER_ITEM * items, outputBasis: T().fixes.estimateBasis };
}

export interface FixLocation { readonly path: string; readonly lines: string; readonly quote: string; readonly status: LocationStatus }
export interface FixInstruction { readonly id: string; readonly task: string; readonly verify: string; readonly places: readonly FixLocation[]; readonly unsure: string }
export interface FixAnswer {
  readonly instructions: readonly FixInstruction[];
  readonly skipped: readonly { readonly id: string; readonly reason: string }[];
  readonly unseen: readonly string[];
}

/**
 * Reads a model's answer for the ids asked. Taken whole or refused whole, never repaired.
 * `texts` holds exactly what went along (see `seenTexts`); every location is checked against it.
 */
export function readFixAnswer(answer: unknown, asked: readonly string[], texts: ReadonlyMap<string, string>): FixAnswer {
  const t = T().fixes.answer;
  const raw = record(answer);
  const given = answerList(raw["anweisungen"], "anweisungen");
  const left = answerList(raw["nicht_bearbeitet"], "nicht_bearbeitet");
  if (given.length === 0 && left.length === 0) throw new Error(t.empty);
  const named = new Set<string>();
  const take = (value: unknown): string => {
    const id = text(value);
    if (!asked.includes(id)) throw new Error(t.unknown(id));
    if (named.has(id)) throw new Error(t.twice(id));
    named.add(id);
    return id;
  };
  const instructions = given.map((item): FixInstruction => {
    const id = take(item["widerspruch"]);
    const task = text(item["aufgabe"]);
    if (task === "") throw new Error(t.noTask(id));
    const places = answerList(item["fundstellen"], "fundstellen");
    if (places.length > HARD_FIX_PLACES) throw new Error(t.tooManyPlaces(id));
    return {
      id, task, verify: text(item["danach_pruefen"]), unsure: text(item["unsicher"]),
      places: places.map((loc) => { const l = record(loc); return { path: String(l["datei"] ?? ""), lines: String(l["zeilen"] ?? ""), quote: String(l["zitat"] ?? ""), status: checkLocation(texts, loc) }; }),
    };
  });
  const skipped = left.map((item) => {
    const id = take(item["widerspruch"]);
    const reason = text(item["grund"]);
    if (reason === "") throw new Error(t.noReason(id));
    return { id, reason };
  });
  const missing = asked.filter((id) => !named.has(id));
  if (missing.length > 0) throw new Error(t.missing(missing.join(", ")));
  const unseen = answerNotes(raw["nicht_gesehen"], "nicht_gesehen");
  return { instructions, skipped, unseen };
}

// ------------------------------------------------------------------ contradictions marked irrelevant (decision 85)

/**
 * The user can mark a contradiction irrelevant, with a reason. A marked contradiction does not
 * count, is not sent for work instructions and drops out of the places that show it as open; it
 * stays listed as marked, also in the report, so that nothing goes unsaid. Contracts:
 * - The mark is the user's verdict, never the model's, and needs a reason.
 * - It is bound to the hashes of the files the contradiction rests on and to the overview it came
 *   from; a changed file or a new overview reopens it. Nothing is reset or deleted.
 * - Cited locations whose quote does not stand are no contradiction in the project but in the
 *   overview's answer; they cannot be marked and go away with a new overview.
 */
export const isMarkable = (c: Contradiction): boolean => c.kind !== "fundstelle";

/** The files a contradiction rests on: both ends of a layer break, every place of the others. */
export function filesOf(c: Contradiction): string[] {
  if (c.kind === "schicht") return [...new Set([c.brk.from, c.brk.to])].sort();
  if (c.kind === "fundstelle") return [c.path];
  return [...new Set(c.places.map((p) => p.path))].sort();
}

/** A partial binding could otherwise keep a conflict hidden when an unread file reappears. */
export function markProblem(c: Contradiction, files: ReadonlyMap<string, string>): string | null {
  if (!isMarkable(c)) return null;
  const t = T().fixes.marks;
  if (c.kind === "vorgabe" && (c.incomplete || !c.places.length)) return t.noPlace;
  const missing = filesOf(c).filter((path) => !files.get(path));
  return missing.length ? t.unbound(missing.join(", ")) : null;
}

export interface StoredMark {
  readonly reason: string;
  readonly at: string;
  /** Path to SHA-256 of the files it rests on, when marked. */
  readonly files: Readonly<Record<string, string>>;
  /** The time of the overview it was marked in. */
  readonly overviewAt: string;
  /** Earlier marks carried only the timestamp. */
  readonly overviewKey?: string;
}
export interface StoredMarks { readonly marks: Readonly<Record<string, StoredMark>> }
export const emptyMarks = (): StoredMarks => ({ marks: {} });

const MAX_MARK_REASON = 1000;

/** Reads the stored marks; a file that is not in this form is refused whole, never repaired. */
export function readMarks(raw: unknown): StoredMarks {
  const invalid = () => new Error(T().fixes.marks.unreadable);
  const object = (value: unknown) => typeof value === "object" && value !== null && !Array.isArray(value);
  if (!object(raw)) throw invalid();
  const data = record(raw);
  if (!Object.keys(data).length) return emptyMarks();
  if (!object(data["marks"])) throw invalid();
  const marks = record(data["marks"]);
  for (const [key, value] of Object.entries(marks)) {
    const m = record(value);
    if (!key.trim() || !text(m["reason"]) || !text(m["at"]) || !text(m["overviewAt"]) || !object(m["files"])
      || (m["overviewKey"] !== undefined && !text(m["overviewKey"]))
      || !Object.entries(record(m["files"])).every(([path, hash]) => path.trim() && text(hash))) throw invalid();
  }
  return { marks: marks as Record<string, StoredMark> };
}

/** A mark set with a reason, or taken back with `reason: null`. */
export interface MarkChange { readonly key: string; readonly reason: string | null }

export function readMarkChange(input: unknown): MarkChange | null {
  const r = record(input);
  if (Object.keys(r).some((k) => k !== "key" && k !== "reason")) return null;
  if (typeof r["key"] !== "string" || r["key"] === "") return null;
  if (r["reason"] !== null && typeof r["reason"] !== "string") return null;
  return { key: r["key"], reason: r["reason"] as string | null };
}

/** Whether a contradiction's mark holds now; where it no longer does, why. */
export interface MarkState { readonly mark: StoredMark | null; readonly holds: boolean; readonly reopened: readonly string[] }

export function markState(c: Contradiction, stored: StoredMarks, now: ReadonlyMap<string, string>, overviewAt: string, overviewKey?: string): MarkState {
  const mark = stored.marks[c.key] ?? null;
  if (!mark || !isMarkable(c)) return { mark: null, holds: false, reopened: [] };
  const t = T().fixes.marks;
  const changed = Object.entries(mark.files).filter(([path, hash]) => now.get(path) !== hash).map(([path]) => path).sort();
  const binding = markProblem(c, new Map(Object.entries(mark.files)));
  const reopened = [
    ...(binding ? [binding] : []),
    ...(mark.overviewAt !== overviewAt || (mark.overviewKey !== undefined && mark.overviewKey !== overviewKey) ? [t.newOverview] : []),
    ...(changed.length ? [t.changed(changed.join(", "))] : []),
  ];
  return { mark, holds: reopened.length === 0, reopened };
}

/**
 * Sets or takes back a mark. Setting needs a reason and a markable contradiction of the overview as
 * it is now; taking back works for any key stored, so that an old mark can always be removed.
 */
export function changedMarks(stored: StoredMarks, change: MarkChange, now: readonly Contradiction[], files: ReadonlyMap<string, string>, overviewAt: string, at: string, overviewKey?: string): StoredMarks {
  const t = T().fixes.marks;
  if (change.reason === null) {
    const { [change.key]: _, ...rest } = stored.marks;
    return { marks: rest };
  }
  const c = now.find((x) => x.key === change.key);
  if (!c) throw new Error(t.unknown);
  if (!isMarkable(c)) throw new Error(t.notMarkable);
  const reason = change.reason.replace(/\s+/g, " ").trim();
  if (reason === "") throw new Error(t.reason);
  if (reason.length > MAX_MARK_REASON) throw new Error(t.long(MAX_MARK_REASON));
  const problem = markProblem(c, files);
  if (problem) throw new Error(problem);
  const bound = Object.fromEntries(filesOf(c).map((p) => [p, files.get(p)!]));
  return { marks: { ...stored.marks, [c.key]: { reason, at, files: bound, overviewAt, ...(overviewKey ? { overviewKey } : {}) } } };
}
