import { answerNotes } from "./answers.js";
import { inputTokens } from "./estimate.js";
import { linesOf } from "./facts.js";
import { T } from "./i18n.js";
import { isGuidance } from "./scope.js";
import type { Estimate } from "./types.js";

/**
 * Which Markdown files in the project's root steer its build (decision 83). Every Markdown file in
 * the root is a candidate for GD0; which of them is an instruction for agents, a specification or
 * a test specification, and which is a protocol, a todo list, a status or a plan, a model proposes
 * in a small call of its own, and the user takes it over or decides otherwise, file by file. Only
 * files the user keeps are split.
 *
 * Contracts worth knowing:
 * - A known name (AGENTS.md, CLAUDE.md, SPEC.md, …) is a fact the prompt names, never the decision.
 * - Every file sent is classified exactly once, with a reason; an answer that leaves one out,
 *   names one twice or names one not sent is refused whole, never repaired.
 * - A long file goes along only to a fixed size, cut at a line; the prompt says where it was cut.
 * - The classification is bound to the hashes of the files; a changed file makes its line stale.
 */

export type GuidanceRole = "anweisung" | "spezifikation" | "test" | "plan" | "protokoll" | "todo" | "status" | "beschreibung" | "sonst";
export const GUIDANCE_ROLES: readonly GuidanceRole[] = ["anweisung", "spezifikation", "test", "plan", "protokoll", "todo", "status", "beschreibung", "sonst"];

/** Names that agent tools or a guidance often carry. Only a hint: a file of another name may steer, one of these may not. */
export const KNOWN_GUIDANCE_NAMES: readonly string[] = ["AGENTS.md", "CLAUDE.md", "GEMINI.md", "SPEC.md", "SPECIFICATION.md", "TESTING.md", "CONVENTIONS.md"];

export const isKnownGuidanceName = (path: string): boolean => KNOWN_GUIDANCE_NAMES.some((n) => n.toLowerCase() === path.toLowerCase());

/** A Markdown file in the project's root: a candidate for GD0. */
export function isRootMarkdown(path: string): boolean {
  return !path.includes("/") && /\.(md|markdown)$/i.test(path);
}

/** Each file goes along up to this size, cut at a line. The beginning of a file says what it is. */
export const SORT_FILE_BYTES = 6000;
const MAX_REASON = 400;

export interface SortFile { readonly path: string; readonly text: string }

export interface SortSent {
  readonly path: string;
  readonly lines: number;
  /** Lines sent; less than `lines` where the file was cut. */
  readonly sentLines: number;
  readonly known: boolean;
  readonly text: string;
}

/** UTF-8 length of a text; core has neither Buffer nor TextEncoder. */
function utf8Bytes(text: string): number {
  let n = 0;
  for (const ch of text) { const c = ch.codePointAt(0)!; n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; }
  return n;
}

/** The part of a file that goes along: whole, or cut at the last line that fits. */
export function sortExcerpt(file: SortFile): SortSent {
  const lines = linesOf(file.text);
  let bytes = 0;
  let n = 0;
  for (const line of lines) {
    const size = utf8Bytes(line) + 1;
    if (bytes + size > SORT_FILE_BYTES && n > 0) break;
    bytes += size;
    n += 1;
  }
  return { path: file.path, lines: lines.length, sentLines: n, known: isKnownGuidanceName(file.path), text: lines.slice(0, n).join("\n") };
}

export interface SortSlots { readonly state: string; readonly files: string; readonly material: string }

/** The prompt to classify the root's Markdown files, in the language now set (texts/<lang>/sorting.ts). */
export function sortText(slots: SortSlots): string {
  const t = T().sorting.prompt;
  return [t.task, t.subjectHeading + "\n\n" + t.subject(slots.state, slots.files), t.materialHeading + "\n\n" + slots.material + "\n", t.form].join("\n");
}

export function sortPrompt(input: { readonly state: string; readonly files: readonly SortFile[] }): { prompt: string; sent: SortSent[] } {
  const t = T().sorting.prompt;
  const sent = input.files.map(sortExcerpt);
  const prompt = sortText({
    state: input.state,
    files: sent.map((s) => s.path).join(", "),
    material: sent.map((s) => `=== ${s.path} ===\n${t.header(s.lines, s.sentLines, s.known)}\n\n${s.text}`).join("\n\n"),
  });
  return { prompt, sent };
}

export const SORT_OUTPUT_FIXED = 300;
export const SORT_OUTPUT_PER_FILE = 120;

export function estimateSort(promptBytes: number, files: number): Estimate {
  return { inputTokens: inputTokens(0, 0, promptBytes), outputTokens: SORT_OUTPUT_FIXED + SORT_OUTPUT_PER_FILE * files, outputBasis: T().sorting.estimateBasis };
}

export interface SortItem {
  readonly file: string;
  readonly role: GuidanceRole;
  /** The model's statement whether the file steers the build. A claim, not a decision. */
  readonly steers: boolean;
  readonly reason: string;
}

type Raw = Record<string, unknown>;
const isRecord = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
const record = (value: unknown): Raw => isRecord(value) ? value : {};
const isRole = (value: unknown): value is GuidanceRole => GUIDANCE_ROLES.includes(value as GuidanceRole);

/** Reads a model's classification. Taken whole or refused whole: every file sent, exactly once, with role, yes or no and a reason. */
export function readSortAnswer(answer: unknown, sent: readonly string[]): { items: SortItem[]; unseen: string[] } {
  const t = T().sorting.answer;
  const a = record(answer);
  const list = a["dateien"];
  if (!Array.isArray(list)) throw new Error(t.noList);
  const items: SortItem[] = [];
  const named = new Set<string>();
  list.map(record).forEach((x, i) => {
    const file = typeof x["datei"] === "string" ? x["datei"].trim() : "";
    if (!sent.includes(file)) throw new Error(t.notSent(i + 1, file));
    if (named.has(file)) throw new Error(t.twice(file));
    if (!isRole(x["rolle"])) throw new Error(t.role(file));
    if (typeof x["steuert"] !== "boolean") throw new Error(t.steers(file));
    const reason = typeof x["grund"] === "string" ? x["grund"].replace(/\s+/g, " ").trim() : "";
    if (reason === "") throw new Error(t.reason(file));
    if (reason.length > MAX_REASON) throw new Error(t.long(file));
    named.add(file);
    items.push({ file, role: x["rolle"], steers: x["steuert"], reason });
  });
  const missing = sent.filter((p) => !named.has(p));
  if (missing.length > 0) throw new Error(t.missing(missing.join(", ")));
  const unseen = answerNotes(a["nicht_gesehen"], "nicht_gesehen");
  return { items, unseen };
}

/** A classification as stored: bound to the hashes of the files sent, and to how much of each went along. */
export interface StoredSort {
  readonly at: string;
  /** Path to hash when sent. */
  readonly files: Record<string, string>;
  /** Path to the lines sent and the lines the file had; equal where nothing was cut. */
  readonly sent: Record<string, [number, number]>;
  readonly items: readonly SortItem[];
  readonly unseen: readonly string[];
  readonly run: unknown;
}

export function isStoredSort(value: unknown): value is StoredSort {
  const r = record(value);
  const files = r["files"];
  const sent = r["sent"];
  if (!isRecord(files) || !isRecord(sent) || !Array.isArray(r["items"])) return false;
  const paths = new Set(r["items"].map((item) => record(item)["file"]));
  if (paths.size !== r["items"].length || Object.keys(files).length !== paths.size || Object.keys(sent).length !== paths.size ||
      !Object.keys(files).every((path) => paths.has(path) && Object.hasOwn(sent, path))) return false;
  return typeof r["at"] === "string" && Object.values(files).every((h) => typeof h === "string")
    && Object.values(sent).every((v) => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isInteger(n) && n >= 0))
    && r["items"].every((x) => { const i = record(x); return typeof i["file"] === "string" && isRole(i["role"]) && typeof i["steers"] === "boolean" && typeof i["reason"] === "string"; })
    && Array.isArray(r["unseen"]) && r["unseen"].every((u) => typeof u === "string");
}

// ------------------------------------------------------------------ what goes along as guidance (decision 86)

/** The user's decisions at GD0 as far as they decide what goes along as guidance. */
export interface GuidanceDecisions {
  readonly kept?: Readonly<Record<string, { readonly at: string }>>;
  readonly excluded: Readonly<Record<string, { readonly reason: string }>>;
}

/**
 * Which files go along as guidance in every prompt that carries guidance (decision 86). Once
 * every candidate of GD0 is decided, the kept files are the guidance and the ones taken out are
 * named with the user's reason, never sent as guidance. While one is open, or the decisions
 * cannot be read, the files with a known guidance name go along, and the prompt says so.
 */
export interface GuidanceBasis {
  readonly decided: boolean;
  readonly files: readonly string[];
  readonly out: readonly { readonly path: string; readonly reason: string }[];
  readonly open: readonly string[];
}

export function guidanceBasis(candidates: readonly string[], byName: readonly string[], decisions: GuidanceDecisions | null): GuidanceBasis {
  const kept = decisions?.kept ?? {};
  const excluded = decisions?.excluded ?? {};
  const open = candidates.filter((p) => !(p in kept) && !(p in excluded));
  if (decisions === null || open.length > 0) return { decided: false, files: [...byName], out: [], open: decisions === null ? [...candidates] : open };
  return {
    decided: true,
    files: candidates.filter((p) => p in kept && !(p in excluded)),
    out: candidates.filter((p) => p in excluded).map((p) => ({ path: p, reason: excluded[p]!.reason })),
    open: [],
  };
}

/** What a prompt says under its guidance about where the guidance comes from; "" when nothing is to be said. */
export function guidanceNote(basis: GuidanceBasis): string {
  const t = T().prompts.basis;
  if (!basis.decided) return t.open(basis.files.join(", ") || t.none, basis.open.join(", ") || t.none);
  return basis.out.length === 0 ? "" : t.out(basis.out.map((o) => t.outLine(o.path, o.reason)).join("\n"));
}

/**
 * The files by which the guidance a result was made with differs from the guidance now: a file
 * that goes along now and did not then, or one that went along then as guidance and goes along
 * neither as guidance nor as code now. A result with such a file rests on another guidance.
 */
export function guidanceShift(files: Readonly<Record<string, string>>, guidanceNow: readonly string[], codeNow: ReadonlySet<string>): string[] {
  const now = new Set(guidanceNow);
  const added = guidanceNow.filter((p) => !(p in files));
  const left = Object.keys(files).filter((p) => !now.has(p) && !codeNow.has(p) && (isRootMarkdown(p) || isGuidance(p)));
  return [...added, ...left].sort();
}
