import { answerList, answerNotes } from "./answers.js";
import { inputTokens, OVERVIEW_OUTPUT } from "./estimate.js";
import { T } from "./i18n.js";
import type { Limits } from "./models.js";
import { dirExcluded, inDir, inScope, ROOT_DIR } from "./scope.js";
import { inTool, type ToolFind } from "./tools.js";
import type { GuidanceBasis } from "./sorting.js";
import type { FileEntry, Scope } from "./types.js";

/**
 * The plan of approach: how a project is cut into parts that each fit into one call.
 *
 * A model proposes the cut after a first look at the structure ("Sichtung"); it sees no
 * code then. Its proposal is a claim like any other answer, so the rules here do not trust
 * it: every file in scope ends up in exactly one part, and no part is larger than a call
 * can take, whatever the proposal says.
 */

/**
 * The name of the part that takes the files no proposed part took. Results are stored and found
 * by a part's name, so this name is a key and stays the same in every language; what the part
 * holds is said in the language set (`T().plan.restContent`).
 */
const REST_PART = "Übrige Dateien";

/** Input budget of one part. Well below the context limit, so the answer has room. */
export const PART_INPUT_BUDGET = 420_000;

/** Below this a cut would be file by file; `partFits` then refuses the parts instead. */
const PART_INPUT_MINIMUM = 20_000;

/** The budget for a given model: a smaller context leaves less room beside the answer. */
export function partBudget(limits: Limits): number {
  return Math.min(PART_INPUT_BUDGET, Math.max(PART_INPUT_MINIMUM, Math.floor((limits.context - OVERVIEW_OUTPUT) * 0.9)));
}

export interface ProposedPart { readonly name: string; readonly paths: readonly string[]; readonly content: string }

export interface Part {
  readonly name: string;
  readonly content: string;
  readonly files: readonly FileEntry[];
  readonly inputTokens: number;
  /** Why this part is not as the model proposed it, if it is not. */
  readonly note: string | null;
}

export interface TriageAnswer {
  readonly project: string;
  readonly areas: readonly { path: string; kind: string; send: boolean; reason: string }[];
  readonly extensions: readonly string[];
  readonly parts: readonly ProposedPart[];
  readonly hints: readonly string[];
  readonly unseen: readonly string[];
}

const text = (value: unknown) => (typeof value === "string" ? value : "");
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const clean = (path: string) => path.replace(/\\/g, "/").replace(/^\.?\//, "").replace(/\/+$/, "");

/** Validate new replies as a whole before projecting them into the stored plan view. */
export function readTriageAnswer(answer: unknown): TriageAnswer {
  const fail = (field: string): never => { throw new Error(T().plan.invalid(field)); };
  if (!answer || typeof answer !== "object" || Array.isArray(answer)) return fail("projekt");
  const a = answer as Record<string, unknown>;
  const filled = (value: unknown) => text(value).trim().length > 0;
  if (!filled(a["projekt"])) fail("projekt");
  const kinds = ["eigener Code", "Tests", "Daten", "Erzeugtes", "Fremdmaterial", "Konfiguration", "Dokumentation"];
  for (const area of answerList(a["bereiche"], "bereiche")) {
    if (!clean(text(area["pfad"])).trim() || !kinds.includes(text(area["art"])) ||
        typeof area["senden"] !== "boolean" || !filled(area["grund"])) fail("bereiche");
  }
  for (const part of answerList(a["teile"], "teile")) {
    const paths = answerNotes(part["pfade"], "pfade");
    if (!filled(part["name"]) || !filled(part["inhalt"]) || paths.length === 0 ||
        paths.some((path) => !clean(path))) fail("teile");
  }
  if (!Array.isArray(a["endungen"]) || !a["endungen"].every((ext) => /^\.[\w+-]+$/.test(text(ext)))) fail("endungen");
  answerNotes(a["hinweise"], "hinweise");
  answerNotes(a["nicht_gesehen"], "nicht_gesehen");
  return readTriage(answer);
}

/** Project a stored answer, including older plans without explicit omissions. */
export function readTriage(answer: unknown): TriageAnswer {
  const a = (typeof answer === "object" && answer !== null ? answer : {}) as Record<string, unknown>;
  const record = (v: unknown) => (typeof v === "object" && v !== null ? v : {}) as Record<string, unknown>;
  return {
    project: text(a["projekt"]),
    areas: list(a["bereiche"]).map(record).filter((r) => text(r["pfad"]) !== "")
      .map((r) => ({ path: clean(text(r["pfad"])), kind: text(r["art"]), send: r["senden"] === true, reason: text(r["grund"]) })),
    extensions: list(a["endungen"]).map(text).filter((e) => /^\.[\w+-]+$/.test(e)).map((e) => e.toLowerCase()),
    parts: list(a["teile"]).map(record).filter((r) => text(r["name"]) !== "")
      .map((r) => ({ name: text(r["name"]), content: text(r["inhalt"]), paths: list(r["pfade"]).map(text).filter(Boolean).map(clean) })),
    hints: list(a["hinweise"]).map(text).filter(Boolean),
    unseen: list(a["nicht_gesehen"]).map(text).filter(Boolean),
  };
}

/**
 * The scope a triage suggests. An area the model marks as not to be sent is excluded; an
 * area it wants sent is only sent if the extension rule lets its files through, so the
 * model cannot pull binary or unknown files into a prompt. An area to be sent below one not
 * to be sent is taken back in: the deeper area decides (decision 54), so "backend"
 * out and "backend/src/main/java" in leaves the code in. A path named both ways stays out.
 */
export function scopeFromTriage(triage: TriageAnswer, presentTextExtensions: ReadonlySet<string>): Scope {
  const named = (send: boolean) => [...new Set(triage.areas.filter((area) => area.send === send && area.path !== "").map((area) => area.path))].sort();
  const excludedDirs = named(false);
  // Only an area below an excluded one needs a line of its own; the root marker lies below none.
  const includedDirs = named(true).filter((dir) => dir !== ROOT_DIR && !excludedDirs.includes(dir) && dirExcluded(`${dir}/-`, { excludedDirs, extensions: [] }));
  return {
    excludedDirs,
    ...(includedDirs.length > 0 ? { includedDirs } : {}),
    extensions: [...new Set(triage.extensions.filter((ext) => presentTextExtensions.has(ext)))].sort(),
  };
}

/** One area the triage wanted sent whose files the scope keeps out, at least in part. */
export interface PlanGap { readonly path: string; readonly files: number }

/**
 * What the scope leaves out of what the triage wanted sent (decision 54): per area to
 * be sent, the readable files of the planned extensions that lie in it, by the deepest area of
 * the plan, and are not in scope now. Binary files never go to a model and are not counted. An
 * empty list says only that the scope takes everything the plan named; it says nothing about
 * what the plan itself left out.
 */
export function planGaps(files: readonly FileEntry[], triage: TriageAnswer, scope: Scope): PlanGap[] {
  return planCoverage(files, triage, scope).gaps;
}

/** Decision 101: only a gap the proposed scope can close should invite applying the plan. */
export function planCoverage(files: readonly FileEntry[], triage: TriageAnswer, scope: Scope, basis?: GuidanceBasis, toolsOut: readonly ToolFind[] = []) {
  const exclusions: { path: string; kind: "gd0" | "tool"; reason: string }[] = [];
  const guide = new Set(basis?.files);
  const out = new Map(basis?.out.map(({ path, reason }) => [path, reason]));
  const areas = triage.areas.filter((area) => area.path !== "");
  const planned = scopeFromTriage(triage, new Set(triage.extensions));
  const gaps = new Map<string, number>();
  for (const file of files) {
    if (file.kind === "binary" || guide.has(file.path) || !planned.extensions.includes(file.ext)) continue;
    if (dirExcluded(file.path, planned)) continue;
    const reason = out.get(file.path);
    const tool = toolsOut.find((t) => inTool(file.path, t));
    if (!tool && reason === undefined && inScope(file, scope)) continue;
    // The deepest area of the plan that holds the file and wanted it sent names the gap.
    const area = areas.filter((a) => a.send && inDir(file.path, a.path)).sort((a, b) => b.path.length - a.path.length)[0];
    if (!area) continue;
    if (tool) exclusions.push({ path: file.path, kind: "tool", reason: tool.what });
    else if (reason !== undefined) exclusions.push({ path: file.path, kind: "gd0", reason });
    else gaps.set(area.path, (gaps.get(area.path) ?? 0) + 1);
  }
  const byArea = [...gaps.entries()].map(([path, n]) => ({ path, files: n })).sort((a, b) => b.files - a.files || a.path.localeCompare(b.path));
  return { gaps: byArea, exclusions };
}

/** A part's path is a folder, or the root marker for the files directly in the root. */
function under(path: string, prefix: string): boolean {
  return prefix === "" || inDir(path, prefix);
}

/** `sharedBytes` is what every part's prompt carries besides its own files (guidance, frame). */
export function estimatePart(files: readonly FileEntry[], sharedBytes: number): number {
  return inputTokens(files.reduce((n, f) => n + f.bytes, 0), files.reduce((n, f) => n + f.lines, 0), sharedBytes + 250 * files.length);
}

export function planParts(files: readonly FileEntry[], proposed: readonly ProposedPart[], sharedBytes: number, limits: Limits): Part[] {
  const budget = partBudget(limits);
  const buckets = proposed.map(() => [] as FileEntry[]);
  const rest: FileEntry[] = [];
  for (const file of files) {
    // The longest matching prefix wins, so a part for a subfolder takes its files out of
    // a part for the folder above.
    let best = -1;
    let bestLength = -1;
    proposed.forEach((part, index) => {
      for (const prefix of part.paths) {
        if (under(file.path, prefix) && prefix.length > bestLength) {
          best = index;
          bestLength = prefix.length;
        }
      }
    });
    (best >= 0 ? buckets[best] ?? rest : rest).push(file);
  }
  const drafts = proposed.map((part, index) => ({ name: part.name, content: part.content, files: buckets[index] ?? [], note: null as string | null }))
    .filter((part) => part.files.length > 0);
  if (rest.length > 0) drafts.push({ name: REST_PART, content: T().plan.restContent, files: rest, note: T().plan.restNote });

  const parts: Part[] = [];
  for (const draft of drafts) {
    if (estimatePart(draft.files, sharedBytes) <= budget) {
      parts.push({ ...draft, inputTokens: estimatePart(draft.files, sharedBytes) });
      continue;
    }
    // Too large for one call: cut in path order, so files of one folder stay together.
    const chunks: FileEntry[][] = [[]];
    for (const file of draft.files) {
      const current = chunks[chunks.length - 1] ?? [];
      if (current.length > 0 && estimatePart([...current, file], sharedBytes) > budget) chunks.push([file]);
      else current.push(file);
    }
    chunks.forEach((chunk, index) => parts.push({
      name: `${draft.name} (${index + 1}/${chunks.length})`, content: draft.content, files: chunk,
      inputTokens: estimatePart(chunk, sharedBytes), note: T().plan.tooLarge,
    }));
  }
  return distinct(parts);
}

/** Results are kept by a part's name: two parts of one name would overwrite each other. */
function distinct(parts: readonly Part[]): Part[] {
  const taken = new Set<string>();
  return parts.map((part) => {
    let name = part.name;
    for (let n = 2; taken.has(name); n++) name = `${part.name} · ${n}`;
    taken.add(name);
    return name === part.name ? part : { ...part, name };
  });
}

/** A single file can still be too large; such a part must not be started. */
export function partFits(part: Part, limits: Limits): boolean {
  return part.inputTokens + OVERVIEW_OUTPUT <= limits.context && OVERVIEW_OUTPUT <= limits.output;
}
