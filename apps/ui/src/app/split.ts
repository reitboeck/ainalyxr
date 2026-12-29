import { STATEMENT_KINDS, type GuidanceFileView, type Overview, type SplitView, type StatementKind, type StatementView } from "./api.js";
import { locationNote } from "./overview.js";

/**
 * The logic of the split view that can be tested without Angular. It mirrors packages/core's
 * `kindIsMust`, which the UI does not import; the service decides and refuses, this only says
 * beforehand whether a change of kind needs a reason.
 */
export function kindIsMust(kind: StatementKind, need: SplitView["need"], tragend: boolean): boolean {
  if (kind === "ausschluss" || kind === "sicherheit") return true;
  if (kind === "verhalten") return need === "hoch" || tragend;
  if (kind === "test") return need === "hoch";
  return false;
}

/** Whether changing a statement to `kind` takes away its being mandatory: then a reason is asked for. */
export function kindNeedsReason(s: Pick<StatementView, "must" | "tragend">, kind: StatementKind, need: SplitView["need"]): boolean {
  return s.must && !kindIsMust(kind, need, s.tragend && kind === "verhalten");
}

/** What would be accepted now: the statements in the standard not struck, and how many of them are mandatory. */
export function acceptCount(view: Pick<SplitView, "statements">): { n: number; must: number } {
  const live = view.statements.filter((s) => s.inStandard && !s.struck);
  return { n: live.length, must: live.filter((s) => s.must).length };
}

/**
 * What needs the user before acceptance, at the top (decision 80): statements in the standard
 * whose quote does not stand at the lines the AI names. `at` is the first line where it stands
 * word for word in the same file, also across hard-wrapped lines, if it does anywhere; `span` is
 * what a binding would take (decision 83). The user may bind it there or strike it.
 */
export function toClarify(view: Pick<SplitView, "statements">): { s: StatementView; at: number | null; span: [number, number] | null }[] {
  return view.statements.filter((s) => s.inStandard && !s.struck && !s.found)
    .map((s) => ({ s, at: s.nowAt, span: s.nowAt === null ? null : s.nowLines ?? [s.nowAt, s.nowAt] }));
}

/** Where a Markdown file of the root stands (decision 83): the user's decision, or what is open. */
export type FileState = "kept" | "excluded" | "open";
export const fileState = (f: GuidanceFileView): FileState => (f.decided === "kept" ? "kept" : f.decided === "excluded" || (f.decided === undefined && f.excluded) ? "excluded" : f.decided === undefined ? "kept" : "open");

/** Files without a decision whose classification by the model is there and not stale: what "take over" would decide. */
export function sortTakeable(view: Pick<SplitView, "files">): GuidanceFileView[] {
  return view.files.filter((f) => fileState(f) === "open" && f.sorted && !f.sorted.stale);
}

/** Blockers that name a file without a decision; the table of files says those, so they are counted once at the top. */
export function undecidedBlockers(view: Pick<SplitView, "blockers" | "undecided">): string[] {
  const open = view.undecided ?? [];
  return view.blockers.filter((b) => open.some((p) => b.startsWith(p + " ")));
}

export interface KindGroup {
  kind: StatementKind;
  /** In the standard, in the order of file and line; struck ones included and marked. */
  items: StatementView[];
  live: number;
  must: number;
  struck: number;
  tragend: number;
}

/** The statements in the standard bundled by kind, in the fixed order of the kinds; empty kinds are left out. */
export function kindGroups(view: Pick<SplitView, "statements" | "files">): KindGroup[] {
  const order = view.files.map((f) => f.path);
  const inStandard = view.statements.filter((s) => s.inStandard)
    .sort((a, b) => order.indexOf(a.file) - order.indexOf(b.file) || a.lines[0] - b.lines[0]);
  return STATEMENT_KINDS.map((kind) => {
    const items = inStandard.filter((s) => s.kind === kind);
    const live = items.filter((s) => !s.struck);
    return { kind, items, live: live.length, must: live.filter((s) => s.must).length, struck: items.length - live.length, tragend: live.filter((s) => s.tragend).length };
  }).filter((g) => g.items.length > 0);
}

/** Statements that count for nothing, as one line per file: taken out of the standard, not decided yet, or no candidate now. */
export function outsideCounts(view: Pick<SplitView, "statements" | "files">): { file: string; n: number; why: "excluded" | "undecided" | "notGuidance" }[] {
  const out: { file: string; n: number; why: "excluded" | "undecided" | "notGuidance" }[] = [];
  for (const s of view.statements) {
    if (s.inStandard) continue;
    const row = out.find((r) => r.file === s.file);
    if (row) { row.n++; continue; }
    const f = view.files.find((x) => x.path === s.file);
    out.push({ file: s.file, n: 1, why: !f ? "notGuidance" : fileState(f) === "open" ? "undecided" : "excluded" });
  }
  return out;
}

/** How many statements of a group would stop being mandatory if the whole group changed to `to`: then a reason is asked for. */
export function groupLosing(items: readonly StatementView[], to: StatementKind, need: SplitView["need"]): number {
  return items.filter((s) => !s.struck && s.must && !kindIsMust(to, need, s.tragend && to === "verhalten")).length;
}

/** Where a section starts within a list in file order: its heading is shown once above its first statement. */
export function sectionStarts(items: readonly StatementView[]): Set<string> {
  const out = new Set<string>();
  let last = "";
  for (const s of items) { const key = `${s.file}\u0000${s.section}`; if (key !== last) out.add(s.id); last = key; }
  return out;
}

/** A line range as text: "5" or "5–7". */
export const rangeText = ([a, b]: readonly [number, number]): string => (a === b ? String(a) : `${a}–${b}`);

/** The live behaviour statements of a section, and how many are load-bearing: what one click on the section changes (decision 74). */
export function behaviourIn(items: readonly StatementView[]): { total: number; marked: number } {
  const live = items.filter((s) => s.kind === "verhalten" && !s.struck);
  return { total: live.length, marked: live.filter((s) => s.tragend).length };
}

/** A contradiction the overview's model names, beside a statement whose lines one of its cited places meets. */
export interface ConflictHint {
  /** The model's words: a claim, never a verdict. */
  text: string;
  /** The cited places, each with what the check without AI says beside it, if anything. */
  places: { label: string; mark: string | null }[];
  /** The file changed since the overview: its places may no longer be where they were. */
  stale: boolean;
}

const span = (zeilen: unknown): [number, number] | null => {
  const m = /^\s*(\d+)\s*(?:[-–]\s*(\d+))?\s*$/.exec(String(zeilen ?? ""));
  return m ? [Number(m[1]), Number(m[2] ?? m[1])] : null;
};

/**
 * The overview's contradictions between guidance files that cite a place in this statement's
 * file and lines (decision 74). Bound by file and lines, never by words alone; a place without
 * readable lines binds to nothing. Nothing is merged: each contradiction stays as the model wrote it.
 */
export function conflictsAt(s: Pick<StatementView, "file" | "lines">, overview: Pick<Overview, "answer" | "staleFiles" | "checks" | "notFromParts" | "placeDetails"> | null): ConflictHint[] {
  if (!overview) return [];
  const [from, to] = s.lines;
  return (overview.answer.vorgabe_widersprueche ?? []).flatMap((w) => {
    const places = (w.fundstellen ?? []).filter((l) => typeof l?.datei === "string");
    const hit = places.some((l) => { const r = l.datei === s.file ? span(l.zeilen) : null; return r !== null && r[0] <= to && r[1] >= from; });
    if (!hit || !w.aussage) return [];
    return [{
      text: w.aussage,
      places: places.map((l) => ({ label: `${l.datei}:${String(l.zeilen ?? "")}`, mark: locationNote(overview, l) })),
      stale: (overview.staleFiles ?? []).includes(s.file),
    }];
  });
}
