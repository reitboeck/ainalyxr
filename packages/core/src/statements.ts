import { answerNotes, checkLocation, parseLines, quoteSpans } from "./answers.js";
import { inputTokens } from "./estimate.js";
import { linesOf } from "./facts.js";
import { T } from "./i18n.js";
import { numbered, type PromptFile } from "./prompts.js";
import { isKnownGuidanceName, isStoredSort, type GuidanceRole, type StoredSort } from "./sorting.js";
import type { Estimate, LocationStatus } from "./types.js";

/**
 * Stage 2 of the check points: the project's guidance split into statements, accepted at GD0,
 * and the check points that follow from it (user decision, 2026-12-05; docs/en/engineering/decisions.md section
 * 68). Decided before and only carried out here: every
 * checkable statement becomes a check point of the same form; ainalyxr proposes and the user
 * confirms; the user accepts the guidance as a whole and may strike or change single statements;
 * which statements are mandatory follows their kind (docs/en/engineering/catalogue.md).
 *
 * Contracts worth knowing:
 * - Only Markdown files of the root the user keeps are split (decision 83): every such file is a
 *   candidate, a model may propose which steer the build, and each needs the user's decision.
 * - A statement is a requirement a model named in its own words (decision 83), resting on a range
 *   of lines and a short verbatim quote from it; earlier statements are the quote alone.
 * - The quote is checked at its place. The quote is checked against the file as it is now,
 *   every time; one that does not stand there is shown and cannot be accepted, never repaired.
 * - Ids (GD1, GD2, …) are given when a statement is proposed and never given twice. A new split of
 *   a file replaces its earlier statements, which stay stored and marked; nothing is merged by
 *   wording, and a quote that stands word for word in two files is only shown as such.
 * - Lines of a guidance file that no statement covers are counted without AI and named.
 * - The acceptance is bound to the hashes of the guidance files; a change makes it stale and
 *   resets nothing. While it stands, the statements cannot be changed: it is taken back first.
 * - Changing a kind so that a mandatory point falls away needs a reason (user decision of the
 *   same day); the proposed kind stays visible.
 */

export type StatementKind = "ausschluss" | "sicherheit" | "verhalten" | "test" | "sonst";
export const STATEMENT_KINDS: readonly StatementKind[] = ["ausschluss", "sicherheit", "verhalten", "test", "sonst"];
/**
 * Who proposed a statement. Only a model does now (decision 78); "ohne-ki" stays readable for
 * statements an earlier version proposed by list items and words, marked until the file is split anew.
 */
export type SplitBy = "ki" | "ohne-ki";
export type Need = "normal" | "hoch";

/** Whether a statement of this kind is mandatory: docs/en/engineering/catalogue.md. */
export function kindIsMust(kind: StatementKind, need: Need, tragend: boolean): boolean {
  switch (kind) {
    case "ausschluss": case "sicherheit": return true;
    case "verhalten": return need === "hoch" || tragend;
    case "test": return need === "hoch";
    case "sonst": return false;
  }
}

/** The hashes the acceptance rests on: path to SHA-256. */
type Basis = Record<string, string>;

export interface StoredStatement {
  readonly id: string;
  readonly file: string;
  readonly lines: [number, number];
  /** What the model says the guidance requires here, in its own words (decision 83); absent in earlier splits. A claim, not the guidance. */
  readonly requirement?: string;
  readonly quote: string;
  /** The heading above it, read without AI; empty above the first heading. */
  readonly section: string;
  /** As proposed. */
  readonly kind: StatementKind;
  /** As proposed; empty where an earlier version proposed without AI (decision 78). */
  readonly question: string;
  readonly by: SplitBy;
  readonly at: string;
  /** The file's hash when it was proposed. */
  readonly fileHash: string;
  // The user's changes; each keeps its date.
  kindNow?: { kind: StatementKind; reason: string; at: string };
  questionNow?: { text: string; at: string };
  struck?: { reason: string; at: string };
  tragend?: { at: string };
  /**
   * The user bound the quote to the line where it stands word for word, after the model named
   * another (decision 80). The model's lines stay as proposed; nothing of its answer is changed.
   */
  placeNow?: { lines: [number, number]; at: string };
  /** By a new split of its file. */
  replaced?: { at: string };
}

export interface StoredSplitRun {
  readonly at: string;
  readonly by: SplitBy;
  /** The files split in this run, with their hashes then. */
  readonly files: Basis;
  readonly count: number;
  /** What the model said it left out; empty without AI. */
  readonly unseen: readonly string[];
  readonly run: unknown;
}

export interface StoredSplit {
  statements: StoredStatement[];
  nextId: number;
  runs: StoredSplitRun[];
  /** Guidance files taken out of the standard, with the reason. */
  excluded: Record<string, { reason: string; at: string }>;
  accepted: { at: string; files: Basis; ids: string[]; need: Need } | null;
  /** The model's last classification of the root's Markdown files (decision 83). */
  sort?: StoredSort | null;
  /** Markdown files of the root the user keeps as guidance; with `excluded` these are the user's decisions. */
  kept?: Record<string, { at: string }>;
}

export const emptySplit = (): StoredSplit => ({ statements: [], nextId: 1, runs: [], excluded: {}, accepted: null });

type Raw = Record<string, unknown>;
const record = (value: unknown): Raw => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Raw) : {});
const isRecord = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string";
const isBasis = (value: unknown): value is Basis => isRecord(value) && Object.values(value).every(isText);
const isSpan = (value: unknown): value is [number, number] => Array.isArray(value) && value.length === 2 && value.every((n) => Number.isInteger(n) && n >= 1) && (value[0] as number) <= (value[1] as number);
const isKind = (value: unknown): value is StatementKind => STATEMENT_KINDS.includes(value as StatementKind);

/** The stored split read whole, or an error: a damaged file is refused and never repaired. */
export function readSplit(raw: unknown): StoredSplit {
  if (raw === null || raw === undefined) return emptySplit();
  const t = T().statements.unreadable;
  const r = record(raw);
  if (!Array.isArray(r["statements"]) || typeof r["nextId"] !== "number" || !Array.isArray(r["runs"]) || !isRecord(r["excluded"])) throw new Error(t.shape);
  const nextId = r["nextId"];
  if (!Number.isSafeInteger(nextId) || nextId < 1) throw new Error(t.shape);
  const ids = new Set<string>();
  for (const s of r["statements"]) {
    const x = record(s);
    const ok = isText(x["id"]) && /^GD[1-9]\d*$/.test(x["id"]) && Number(x["id"].slice(2)) < nextId && !ids.has(x["id"])
      && isText(x["file"]) && isSpan(x["lines"]) && isText(x["quote"]) && isText(x["section"])
      && isKind(x["kind"]) && isText(x["question"]) && (x["by"] === "ki" || x["by"] === "ohne-ki") && isText(x["at"]) && isText(x["fileHash"])
      && (x["kindNow"] === undefined || (isKind(record(x["kindNow"])["kind"]) && isText(record(x["kindNow"])["reason"])))
      && (x["questionNow"] === undefined || isText(record(x["questionNow"])["text"]))
      && (x["struck"] === undefined || isText(record(x["struck"])["reason"]))
      && (x["placeNow"] === undefined || isSpan(record(x["placeNow"])["lines"]))
      && (x["requirement"] === undefined || isText(x["requirement"]));
    if (!ok) throw new Error(t.statement(isText(x["id"]) ? x["id"] : "?"));
    ids.add(x["id"] as string);
  }
  for (const run of r["runs"]) {
    const x = record(run);
    const count = x["count"];
    if (!isText(x["at"]) || !isBasis(x["files"]) || (x["by"] !== "ki" && x["by"] !== "ohne-ki") ||
        typeof count !== "number" || !Number.isSafeInteger(count) || count < 0 ||
        !Array.isArray(x["unseen"]) || !x["unseen"].every(isText)) throw new Error(t.run);
  }
  const a = r["accepted"];
  if (a !== null && a !== undefined) {
    const x = record(a);
    if (!isText(x["at"]) || !isBasis(x["files"]) || (x["need"] !== "hoch" && x["need"] !== "normal") ||
        !Array.isArray(x["ids"]) || !x["ids"].every((id) => ids.has(id)) || new Set(x["ids"]).size !== x["ids"].length) throw new Error(t.accepted);
  }
  const sort = r["sort"];
  if (sort !== undefined && sort !== null && !isStoredSort(sort)) throw new Error(t.sort);
  const kept = r["kept"];
  if (kept !== undefined && (!isRecord(kept) || !Object.values(kept).every((k) => isText(record(k)["at"])))) throw new Error(t.kept);
  for (const [path, value] of Object.entries(r["excluded"])) {
    const x = record(value);
    if (!isText(x["at"]) || !isText(x["reason"]) || !x["reason"].trim() || (kept && path in kept)) throw new Error(t.kept);
  }
  return {
    statements: r["statements"] as StoredStatement[], nextId: r["nextId"], runs: r["runs"] as StoredSplitRun[], excluded: r["excluded"] as StoredSplit["excluded"], accepted: (a ?? null) as StoredSplit["accepted"],
    ...(sort ? { sort } : {}), ...(kept ? { kept: kept as StoredSplit["kept"] & object } : {}),
  };
}

// ------------------------------------------------------------------ reading a guidance file

/** A guidance file as it is now. */
export interface GuidanceText { readonly path: string; readonly text: string; readonly hash: string }

const HEADING = /^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/;
const FENCE = /^\s{0,3}(```|~~~)/;

/** The heading each line stands under, read without AI; code blocks are passed over. */
export function sectionsOf(text: string): string[] {
  const out: string[] = [];
  let current = "";
  let fenced = false;
  for (const line of linesOf(text)) {
    if (FENCE.test(line)) fenced = !fenced;
    else if (!fenced) { const h = HEADING.exec(line); if (h) current = h[1]!.replace(/[*_`]/g, "").trim(); }
    out.push(current);
  }
  return out;
}

/** More statements than this from one proposal are refused, never cut. */
export const MAX_STATEMENTS = 1500;

export interface ProposedStatement {
  readonly file: string;
  readonly lines: [number, number];
  readonly requirement: string;
  readonly quote: string;
  readonly kind: StatementKind;
  readonly question: string;
}

// ------------------------------------------------------------------ asking a model

/** The form asks for at most this many statements per call, and asks what it left out. */
export const MAX_AI_STATEMENTS = 400;
const HARD_AI_STATEMENTS = 600;
/** The prompt asks for at most 200 characters; up to this many are taken, so that one long quote does not cost a whole answer. */
const MAX_QUOTE = 300;
const MAX_REQUIREMENT = 500;

export interface SplitSlots { readonly state: string; readonly files: string; readonly guidance: string }

/** The prompt to split the guidance, in the language now set (texts/<lang>/statements.ts). */
export function splitText(slots: SplitSlots): string {
  const p = T().prompts;
  const t = T().statements.prompt;
  return [
    t.task,
    p.subjectHeading + "\n\n" + t.subject(slots.state, slots.files),
    p.guidanceHeading + "\n\n" + p.numberedNote + "\n\n" + slots.guidance + "\n",
    t.form(MAX_AI_STATEMENTS),
  ].join("\n");
}

export function splitPrompt(input: { readonly state: string; readonly guidance: readonly PromptFile[] }): string {
  return splitText({
    state: input.state,
    files: input.guidance.map((f) => `${f.entry.path} (${f.entry.lines})`).join(", "),
    guidance: input.guidance.map((f) => `=== ${f.entry.path} ===\n${numbered(f.text)}`).join("\n\n"),
  });
}

export const SPLIT_OUTPUT_FIXED = 2000;
export const SPLIT_OUTPUT_PER_LINE = 25;
export const SPLIT_OUTPUT_MAX = 32_000;

export function estimateSplit(promptBytes: number, guidanceLines: number): Estimate {
  return {
    inputTokens: inputTokens(0, 0, promptBytes),
    outputTokens: Math.min(SPLIT_OUTPUT_MAX, SPLIT_OUTPUT_FIXED + SPLIT_OUTPUT_PER_LINE * guidanceLines),
    outputBasis: T().statements.estimateBasis,
  };
}

/** Statuses that are a fault of the form, not of the quote: the answer is refused for them. */
const FORM_FAULTS: ReadonlySet<LocationStatus> = new Set(["malformed", "bad_file", "bad_lines"]);

/**
 * Reads a model's split. Taken whole or refused whole: no list, too many statements, an unknown
 * kind, an empty quote or question, a file that was not sent or lines outside it make it no
 * answer in the form asked for. A quote that does not stand at its lines is kept as a statement
 * and marked; it cannot be accepted.
 */
export function readSplitAnswer(answer: unknown, texts: ReadonlyMap<string, string>): { statements: ProposedStatement[]; unseen: string[] } {
  const t = T().statements.answer;
  const a = record(answer);
  const items = a["aussagen"];
  if (!Array.isArray(items)) throw new Error(t.noList);
  if (items.length > HARD_AI_STATEMENTS) throw new Error(t.tooMany(items.length));
  const out: ProposedStatement[] = [];
  items.map(record).forEach((x, i) => {
    const kind = x["art"];
    if (!isKind(kind)) throw new Error(t.kind(i + 1));
    const requirement = typeof x["anforderung"] === "string" ? x["anforderung"].replace(/\s+/g, " ").trim() : "";
    const quote = typeof x["zitat"] === "string" ? x["zitat"].trim() : "";
    const question = typeof x["pruefrage"] === "string" ? x["pruefrage"].trim() : "";
    if (requirement === "") throw new Error(t.noRequirement(i + 1));
    if (quote === "" || question === "") throw new Error(t.empty(i + 1));
    if (quote.length > MAX_QUOTE) throw new Error(t.long(i + 1));
    if (requirement.length > MAX_REQUIREMENT) throw new Error(t.longRequirement(i + 1));
    const status = checkLocation(texts, { datei: x["datei"], zeilen: x["zeilen"], zitat: quote });
    if (FORM_FAULTS.has(status)) throw new Error(t.place(i + 1, String(x["datei"] ?? ""), String(x["zeilen"] ?? "")));
    out.push({ file: String(x["datei"]), lines: parseLines(x["zeilen"]) as [number, number], requirement, quote, kind, question });
  });
  const unseen = answerNotes(a["nicht_zerlegt"], "nicht_zerlegt");
  return { statements: out, unseen };
}

// ------------------------------------------------------------------ taking a proposal over

/**
 * The stored split with a proposal for the given files taken over: the earlier statements of
 * those files are marked as replaced, the new ones get new ids in the order of file and line.
 */
export function withProposal(stored: StoredSplit, proposed: readonly ProposedStatement[], ctx: { at: string; by: SplitBy; files: readonly GuidanceText[]; unseen: readonly string[]; run: unknown }): StoredSplit {
  if (stored.accepted) throw new Error(T().statements.refused.accepted);
  if (proposed.length > MAX_STATEMENTS) throw new Error(T().statements.refused.tooMany(proposed.length, MAX_STATEMENTS));
  const paths = new Set(ctx.files.map((f) => f.path));
  const hash = new Map(ctx.files.map((f) => [f.path, f.hash]));
  const sections = new Map(ctx.files.map((f) => [f.path, sectionsOf(f.text)]));
  const order = ctx.files.map((f) => f.path);
  const sorted = [...proposed].sort((a, b) => order.indexOf(a.file) - order.indexOf(b.file) || a.lines[0] - b.lines[0]);
  let n = stored.nextId;
  const fresh: StoredStatement[] = sorted.map((p) => ({
    id: `GD${n++}`, file: p.file, lines: p.lines, ...(p.requirement ? { requirement: p.requirement } : {}), quote: p.quote, section: sections.get(p.file)?.[p.lines[0] - 1] ?? "",
    kind: p.kind, question: p.question, by: ctx.by, at: ctx.at, fileHash: hash.get(p.file) ?? "",
  }));
  return {
    ...stored,
    statements: [...stored.statements.map((s) => (paths.has(s.file) && !s.replaced ? { ...s, replaced: { at: ctx.at } } : s)), ...fresh],
    nextId: n,
    runs: [...stored.runs, { at: ctx.at, by: ctx.by, files: Object.fromEntries(ctx.files.map((f) => [f.path, f.hash])), count: fresh.length, unseen: [...ctx.unseen], run: ctx.run }],
  };
}

// ------------------------------------------------------------------ the view

export interface StatementView {
  readonly id: string;
  readonly file: string;
  /** The lines that hold: the user's binding if there is one, else the model's. */
  readonly lines: [number, number];
  /** The lines as the model named them. */
  readonly proposedLines: [number, number];
  /** The user bound the quote to the line where it stands (decision 80). */
  readonly placeChanged: boolean;
  /** The model's requirement in its own words; empty for statements of earlier splits (decision 83). */
  readonly requirement: string;
  readonly quote: string;
  readonly section: string;
  readonly by: SplitBy;
  /**
   * Its file is a guidance file in scope and not taken out of the standard. Only these count for
   * acceptance and blockers; the others are shown only as a count (decision 80).
   */
  readonly inStandard: boolean;
  readonly proposedKind: StatementKind;
  readonly kind: StatementKind;
  readonly kindReason: string;
  readonly proposedQuestion: string;
  /** The question asked about it: the user's, else the proposed one, else a fixed one. */
  readonly question: string;
  readonly questionChanged: boolean;
  readonly tragend: boolean;
  readonly struck: { readonly reason: string; readonly at: string } | null;
  readonly must: boolean;
  readonly status: LocationStatus;
  readonly found: boolean;
  /** Where the quote stands now, if not at its lines: its first line, also across hard-wrapped lines. */
  readonly nowAt: number | null;
  /** The lines it would be bound to: where it stands, joined with the model's range where both overlap (decision 83). */
  readonly nowLines: [number, number] | null;
  /** Other live statements with the same quote, word for word, as "path:line". */
  readonly sameIn: readonly string[];
  /** Its file changed since it was proposed. */
  readonly fileChanged: boolean;
}

export interface GuidanceFileView {
  readonly path: string;
  readonly lines: number;
  readonly hash: string;
  /** A name agent tools or a guidance often carry: a hint, never the decision (decision 83). */
  readonly known: boolean;
  /** The user's decision: kept as guidance, taken out, or none yet. */
  readonly decided: "kept" | "excluded" | null;
  /** What the model's last classification says of it; stale when the file changed since. */
  readonly sorted: { readonly role: GuidanceRole; readonly steers: boolean; readonly reason: string; readonly stale: boolean; readonly cut: [number, number] | null } | null;
  readonly excluded: { readonly reason: string; readonly at: string } | null;
  /** A split covered it; when, and whether the file changed since. */
  readonly splitAt: string | null;
  readonly changedSinceSplit: boolean;
  readonly statements: number;
  /** Lines with text that no statement covers, as ranges. */
  readonly uncovered: readonly [number, number][];
  readonly uncoveredLines: number;
}

export interface SplitView {
  readonly need: Need;
  readonly files: readonly GuidanceFileView[];
  /** The statements that are neither replaced; struck ones stay in, marked. */
  readonly statements: readonly StatementView[];
  readonly replaced: number;
  readonly runs: readonly StoredSplitRun[];
  readonly accepted: { readonly at: string; readonly ids: readonly string[]; readonly need: Need; readonly stale: readonly string[] } | null;
  /** Accepted and still for the files as they are now. */
  readonly current: boolean;
  /** The model's last classification of the root's Markdown files; null before one. */
  readonly sort: { readonly at: string; readonly unseen: readonly string[]; readonly files: number } | null;
  /** Candidates without the user's decision; they are not split and block the acceptance. */
  readonly undecided: readonly string[];
  /** Why it cannot be accepted now; empty when it can. */
  readonly blockers: readonly string[];
}

const norm = (text: string) => text.replace(/\s+/g, " ").trim();

/**
 * Where a quote stands in a file now, as the lines it spans, or null. Lines are joined as the
 * quote check joins them, so that a sentence over hard-wrapped lines is found (decision 83).
 * The first place counts.
 */
export function findQuote(text: string, quote: string): [number, number] | null {
  return quoteSpans(text, quote)[0] ?? null;
}

/**
 * The lines to bind to: where the quote stands, joined with the model's range where both overlap,
 * so that a range named too short is extended and not cut to the quote. A range elsewhere is the
 * model's mistake and is not taken along.
 */
export function bindingOf(proposed: [number, number], found: [number, number]): [number, number] {
  const overlap = found[0] <= proposed[1] && found[1] >= proposed[0];
  return overlap ? [Math.min(proposed[0], found[0]), Math.max(proposed[1], found[1])] : found;
}

/** Ranges of lines with text that no span covers. */
export function uncoveredOf(text: string, spans: readonly [number, number][]): [number, number][] {
  const lines = linesOf(text);
  const covered = new Array<boolean>(lines.length + 1).fill(false);
  for (const [a, b] of spans) for (let i = Math.max(1, a); i <= Math.min(lines.length, b); i++) covered[i] = true;
  const out: [number, number][] = [];
  let start: number | null = null;
  let last = 0;
  // A blank line inside an uncovered stretch neither splits nor starts it; a covered line ends it.
  for (let i = 1; i <= lines.length; i++) {
    if (covered[i]) { if (start !== null) { out.push([start, last]); start = null; } continue; }
    if (lines[i - 1]!.trim() === "") continue;
    if (start === null) start = i;
    last = i;
  }
  if (start !== null) out.push([start, last]);
  return out;
}

/** The split as it stands now, against the guidance files as they are now. */
export function splitView(stored: StoredSplit, files: readonly GuidanceText[], need: Need): SplitView {
  const t = T().statements;
  const byPath = new Map(files.map((f) => [f.path, f]));
  const texts = new Map(files.map((f) => [f.path, f.text]));
  const kept = stored.kept ?? {};
  const standard = (path: string) => byPath.has(path) && kept[path] !== undefined && stored.excluded[path] === undefined;
  const live = stored.statements.filter((s) => !s.replaced);
  const statements = live.map((s): StatementView => {
    const file = byPath.get(s.file);
    const lines = s.placeNow?.lines ?? s.lines;
    const status: LocationStatus = file ? checkLocation(texts, { datei: s.file, zeilen: `${lines[0]}-${lines[1]}`, zitat: s.quote }) : "bad_file";
    const found = status === "ok" || status === "ok_multiline";
    const span = found || !file ? null : findQuote(file.text, s.quote);
    const kind = s.kindNow?.kind ?? s.kind;
    const tragend = s.tragend !== undefined;
    return {
      id: s.id, file: s.file, lines, proposedLines: s.lines, placeChanged: s.placeNow !== undefined, requirement: s.requirement ?? "", quote: s.quote, section: s.section, by: s.by,
      inStandard: standard(s.file),
      proposedKind: s.kind, kind, kindReason: s.kindNow?.reason ?? "",
      proposedQuestion: s.question, question: s.questionNow?.text || s.question || t.defaultQuestion,
      questionChanged: s.questionNow !== undefined, tragend, struck: s.struck ?? null,
      must: s.struck === undefined && kindIsMust(kind, need, tragend),
      status, found, nowAt: span?.[0] ?? null, nowLines: span ? bindingOf(s.lines, span) : null,
      sameIn: [], fileChanged: file !== undefined && file.hash !== s.fileHash,
    };
  });
  // The same quote word for word in another file is a fact; nothing is merged.
  const byQuote = new Map<string, StatementView[]>();
  for (const s of statements) if (!s.struck) byQuote.set(norm(s.quote), [...(byQuote.get(norm(s.quote)) ?? []), s]);
  const withSame = statements.map((s) => ({ ...s, sameIn: (byQuote.get(norm(s.quote)) ?? []).filter((o) => o.id !== s.id && o.file !== s.file).map((o) => `${o.file}:${o.lines[0]}`) }));

  const lastRun = (path: string) => [...stored.runs].reverse().find((r) => path in r.files) ?? null;
  const fileViews = files.map((f): GuidanceFileView => {
    const run = lastRun(f.path);
    const mine = withSame.filter((s) => s.file === f.path);
    const spans = mine.map((s): [number, number] => (s.found ? s.lines : s.nowLines ?? [0, -1]));
    const uncovered = run ? uncoveredOf(f.text, spans) : [];
    const item = stored.sort?.items.find((i) => i.file === f.path) ?? null;
    const sent = stored.sort?.sent[f.path];
    return {
      path: f.path, lines: linesOf(f.text).length, hash: f.hash, known: isKnownGuidanceName(f.path),
      decided: stored.excluded[f.path] ? "excluded" : kept[f.path] ? "kept" : null,
      sorted: item ? { role: item.role, steers: item.steers, reason: item.reason, stale: stored.sort!.files[f.path] !== f.hash, cut: sent && sent[0] < sent[1] ? sent : null } : null,
      excluded: stored.excluded[f.path] ?? null,
      splitAt: run?.at ?? null, changedSinceSplit: run !== null && run.files[f.path] !== f.hash, statements: mine.filter((s) => !s.struck).length,
      uncovered, uncoveredLines: uncovered.reduce((n, [a, b]) => n + linesOf(f.text).slice(a - 1, b).filter((l) => l.trim() !== "").length, 0),
    };
  });

  const inStandard = fileViews.filter((f) => standard(f.path));
  const undecided = fileViews.filter((f) => f.decided === null).map((f) => f.path);
  const a = stored.accepted;
  const stale = a ? [
    ...Object.entries(a.files).filter(([path, hash]) => byPath.get(path)?.hash !== hash).map(([path]) => t.stale.changed(path)),
    ...inStandard.filter((f) => !(f.path in a.files)).map((f) => t.stale.added(f.path)),
    // An open candidate invalidates acceptance before the reviewer decides its role (decision 100).
    ...undecided.map((path) => t.stale.undecided(path)),
    ...(a.need !== need ? [t.stale.need] : []),
  ] : [];
  const live2 = withSame.filter((s) => !s.struck && inStandard.some((f) => f.path === s.file));
  const blockers = [
    ...(files.length === 0 ? [t.blockers.noGuidance] : []),
    ...undecided.map((path) => t.blockers.undecided(path)),
    ...(files.length > 0 && undecided.length === 0 && inStandard.length === 0 ? [t.blockers.noneKept] : []),
    ...inStandard.filter((f) => f.splitAt === null).map((f) => t.blockers.notSplit(f.path)),
    ...live2.filter((s) => !s.found).map((s) => t.blockers.notFound(s.id)),
    ...(need === "normal" && live2.some((s) => s.kind === "verhalten") && !live2.some((s) => s.kind === "verhalten" && s.tragend) ? [t.blockers.noTragend] : []),
    ...(a && stale.length === 0 ? [t.blockers.already] : []),
  ];
  return {
    need, files: fileViews, statements: withSame, replaced: stored.statements.length - live.length, runs: stored.runs,
    accepted: a ? { at: a.at, ids: a.ids, need: a.need, stale } : null,
    current: a !== null && stale.length === 0, blockers,
    sort: stored.sort ? { at: stored.sort.at, unseen: stored.sort.unseen, files: stored.sort.items.length } : null,
    undecided,
  };
}

/** A statement as a check point once the guidance is accepted. */
export interface GuidancePoint {
  readonly id: string;
  readonly file: string;
  readonly line: number;
  /** The model's requirement in its own words; empty for statements of earlier splits. */
  readonly requirement: string;
  readonly quote: string;
  readonly section: string;
  readonly kind: StatementKind;
  readonly question: string;
  readonly must: boolean;
  readonly tragend: boolean;
}

/** The accepted statements as check points; none before the acceptance. A stale acceptance keeps them, marked at GD0. */
export function guidancePoints(view: SplitView): GuidancePoint[] {
  if (!view.accepted) return [];
  const ids = new Set(view.accepted.ids);
  return view.statements.filter((s) => ids.has(s.id) && !s.struck).map((s) => ({
    id: s.id, file: s.file, line: s.nowAt ?? s.lines[0], requirement: s.requirement, quote: s.quote, section: s.section, kind: s.kind, question: s.question, must: s.must, tragend: s.tragend,
  }));
}

// ------------------------------------------------------------------ the user's changes

export type SplitChange =
  | { readonly kind: { readonly id: string; readonly kind: StatementKind; readonly reason?: string } }
  | { readonly tragend: { readonly id: string; readonly on: boolean } }
  /** All behaviour statements of one section at once (decision 74); each stays changeable on its own. */
  | { readonly tragendSection: { readonly file: string; readonly section: string; readonly on: boolean } }
  | { readonly strike: { readonly id: string; readonly reason: string | null } }
  /** Binds the quote to the line where it stands word for word; null takes the binding back (decision 80). */
  | { readonly place: { readonly id: string; readonly line: number | null } }
  /** Every live statement of one kind in the standard to another kind at once (decision 80). */
  | { readonly kindGroup: { readonly from: StatementKind; readonly to: StatementKind; readonly reason?: string } }
  | { readonly question: { readonly id: string; readonly text: string | null } }
  | { readonly exclude: { readonly path: string; readonly reason: string | null } }
  /** Keeps a Markdown file of the root as guidance, or takes that decision back (decision 83). */
  | { readonly keep: { readonly path: string; readonly on: boolean } }
  /** Takes the model's classification over for every file without a decision whose classification is not stale (decision 83). */
  | { readonly takeSort: true }
  | { readonly accept: true }
  | { readonly withdraw: true };

const MAX_REASON = 1000;
const clean = (text: unknown) => (typeof text === "string" ? text.replace(/\s+/g, " ").trim() : "");

export function readSplitChange(input: unknown): SplitChange | null {
  const raw = record(input);
  const keys = Object.keys(raw);
  if (keys.length !== 1) return null;
  const v = record(raw[keys[0]!]);
  const id = isText(v["id"]) ? v["id"] : null;
  switch (keys[0]) {
    case "kind": return id && isKind(v["kind"]) && (v["reason"] === undefined || isText(v["reason"])) ? { kind: { id, kind: v["kind"], ...(isText(v["reason"]) ? { reason: v["reason"] } : {}) } } : null;
    case "tragend": return id && typeof v["on"] === "boolean" ? { tragend: { id, on: v["on"] } } : null;
    case "tragendSection": return isText(v["file"]) && typeof v["section"] === "string" && typeof v["on"] === "boolean" ? { tragendSection: { file: v["file"], section: v["section"], on: v["on"] } } : null;
    case "strike": return id && (v["reason"] === null || isText(v["reason"])) ? { strike: { id, reason: v["reason"] as string | null } } : null;
    case "place": return id && (v["line"] === null || (Number.isInteger(v["line"]) && (v["line"] as number) >= 1)) ? { place: { id, line: v["line"] as number | null } } : null;
    case "kindGroup": return isKind(v["from"]) && isKind(v["to"]) && (v["reason"] === undefined || isText(v["reason"])) ? { kindGroup: { from: v["from"], to: v["to"], ...(isText(v["reason"]) ? { reason: v["reason"] } : {}) } } : null;
    case "question": return id && (v["text"] === null || isText(v["text"])) ? { question: { id, text: v["text"] as string | null } } : null;
    case "exclude": return isText(v["path"]) && (v["reason"] === null || isText(v["reason"])) ? { exclude: { path: v["path"], reason: v["reason"] as string | null } } : null;
    case "keep": return isText(v["path"]) && typeof v["on"] === "boolean" ? { keep: { path: v["path"], on: v["on"] } } : null;
    case "takeSort": return raw["takeSort"] === true ? { takeSort: true } : null;
    case "accept": return raw["accept"] === true ? { accept: true } : null;
    case "withdraw": return raw["withdraw"] === true ? { withdraw: true } : null;
    default: return null;
  }
}

/**
 * The stored split after a change of the user's, or an error that says why it is refused.
 * Proposing is not a change here: only a model proposes, and the service takes its answer over
 * with `withProposal` (decision 78).
 */
export function changedSplit(stored: StoredSplit, change: SplitChange, view: SplitView, now: string): StoredSplit {
  const t = T().statements.refused;
  if ("withdraw" in change) {
    if (!stored.accepted) throw new Error(t.notAccepted);
    return { ...stored, accepted: null };
  }
  if ("accept" in change) {
    if (view.blockers.length > 0) throw new Error(t.cannotAccept(view.blockers.join("; ")));
    const inStandard = view.files.filter((f) => f.decided === "kept");
    return {
      ...stored,
      accepted: {
        at: now, need: view.need, files: Object.fromEntries(inStandard.map((f) => [f.path, f.hash])),
        ids: view.statements.filter((s) => !s.struck && inStandard.some((f) => f.path === s.file)).map((s) => s.id),
      },
    };
  }
  // Everything else changes what would be accepted; while an acceptance stands, it is taken back first.
  if (stored.accepted) throw new Error(t.accepted);
  if ("exclude" in change) {
    const { path } = change.exclude;
    if (!view.files.some((f) => f.path === path)) throw new Error(t.notGuidance(path));
    const reason = clean(change.exclude.reason);
    const excluded = { ...stored.excluded };
    const kept = { ...(stored.kept ?? {}) };
    if (change.exclude.reason === null) delete excluded[path];
    else { if (reason === "") throw new Error(t.reasonExclude); if (reason.length > MAX_REASON) throw new Error(t.tooLong(MAX_REASON)); excluded[path] = { reason, at: now }; delete kept[path]; }
    return { ...stored, excluded, kept };
  }
  if ("keep" in change) {
    const { path, on } = change.keep;
    if (!view.files.some((f) => f.path === path)) throw new Error(t.notGuidance(path));
    const kept = { ...(stored.kept ?? {}) };
    const excluded = { ...stored.excluded };
    if (on) { kept[path] = { at: now }; delete excluded[path]; } else delete kept[path];
    return { ...stored, kept, excluded };
  }
  if ("takeSort" in change) {
    // Only files without a decision: what the user decided stays; a stale line is not taken.
    const open = view.files.filter((f) => f.decided === null && f.sorted !== null && !f.sorted.stale);
    if (open.length === 0) throw new Error(t.sortNothing);
    const kept = { ...(stored.kept ?? {}) };
    const excluded = { ...stored.excluded };
    const roles = T().sorting.roles;
    for (const f of open) {
      const s = f.sorted!;
      if (s.steers) kept[f.path] = { at: now };
      else excluded[f.path] = { reason: T().sorting.takenReason(roles[s.role], s.reason).slice(0, MAX_REASON), at: now };
    }
    return { ...stored, kept, excluded };
  }
  if ("tragendSection" in change) {
    const { file, section, on } = change.tragendSection;
    const ids = new Set(view.statements.filter((x) => x.file === file && x.section === section && x.kind === "verhalten" && !x.struck).map((x) => x.id));
    if (ids.size === 0) throw new Error(t.tragendNone(section || file));
    const statements = stored.statements.map((x): StoredStatement => {
      if (!ids.has(x.id) || x.replaced) return x;
      const next: StoredStatement = { ...x };
      if (on) next.tragend = x.tragend ?? { at: now }; else delete next.tragend;
      return next;
    });
    return { ...stored, statements };
  }
  if ("kindGroup" in change) {
    const { from, to } = change.kindGroup;
    const reason = clean(change.kindGroup.reason);
    if (reason.length > MAX_REASON) throw new Error(t.tooLong(MAX_REASON));
    const group = view.statements.filter((x) => x.inStandard && !x.struck && x.kind === from);
    if (group.length === 0 || from === to) throw new Error(t.kindGroupNone);
    // Lowering mandatory kinds is a deselection in substance, for a group as for one (decision 80).
    const losing = group.filter((x) => x.must && !kindIsMust(to, view.need, x.tragend && to === "verhalten"));
    if (losing.length > 0 && reason === "") throw new Error(t.reasonKindGroup(losing.length));
    const ids = new Set(group.map((x) => x.id));
    const statements = stored.statements.map((x): StoredStatement => {
      if (!ids.has(x.id) || x.replaced) return x;
      const next: StoredStatement = { ...x };
      if (to === x.kind) delete next.kindNow; else next.kindNow = { kind: to, reason, at: now };
      if (to !== "verhalten") delete next.tragend;
      return next;
    });
    return { ...stored, statements };
  }
  const id = "kind" in change ? change.kind.id : "tragend" in change ? change.tragend.id : "strike" in change ? change.strike.id : "place" in change ? change.place.id : change.question.id;
  const at = stored.statements.findIndex((s) => s.id === id && !s.replaced);
  if (at < 0) throw new Error(t.unknown(id));
  const s: StoredStatement = { ...stored.statements[at]! };
  const viewed = view.statements.find((x) => x.id === id)!;
  if ("kind" in change) {
    const reason = clean(change.kind.reason);
    if (reason.length > MAX_REASON) throw new Error(t.tooLong(MAX_REASON));
    // Lowering a mandatory kind is a deselection in substance: it needs a reason (user decision, 2026-12-05).
    if (kindIsMust(viewed.kind, view.need, viewed.tragend) && !kindIsMust(change.kind.kind, view.need, viewed.tragend) && reason === "") throw new Error(t.reasonKind(id));
    if (change.kind.kind === s.kind) delete s.kindNow; else s.kindNow = { kind: change.kind.kind, reason, at: now };
    if (change.kind.kind !== "verhalten") delete s.tragend;
  } else if ("tragend" in change) {
    if (viewed.kind !== "verhalten") throw new Error(t.tragendOnly(id));
    if (change.tragend.on) s.tragend = { at: now }; else delete s.tragend;
  } else if ("place" in change) {
    if (change.place.line === null) delete s.placeNow;
    else {
      // Only where ainalyxr finds the quote word for word: the user confirms that place, never another.
      if (viewed.found || viewed.nowAt !== change.place.line || !viewed.nowLines) throw new Error(t.placeNot(id));
      s.placeNow = { lines: viewed.nowLines, at: now };
    }
  } else if ("strike" in change) {
    if (change.strike.reason === null) delete s.struck;
    else {
      const reason = clean(change.strike.reason);
      if (reason === "") throw new Error(t.reasonStrike);
      if (reason.length > MAX_REASON) throw new Error(t.tooLong(MAX_REASON));
      s.struck = { reason, at: now };
    }
  } else {
    const text = clean(change.question.text);
    if (text.length > MAX_REASON) throw new Error(t.tooLong(MAX_REASON));
    if (change.question.text === null || text === "") delete s.questionNow; else s.questionNow = { text, at: now };
  }
  const statements = [...stored.statements];
  statements[at] = s;
  return { ...stored, statements };
}
