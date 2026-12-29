import { linesOf } from "./facts.js";
import { T, textsIn } from "./i18n.js";
import type { Effect, EffectKind, FileEntry, Relation } from "./types.js";

/**
 * The analysis prompts. Their wording is the standard that keeps two reviews comparable:
 * the questions and the answer form are fixed, only the material differs. The texts are in
 * the language set (texts/<lang>/prompts.ts); German is the source, and every other language
 * must say the same with the same limits. The keys of an answer form and the values a tool
 * compares stay German in every language, and the prompt says so.
 *
 * Every prompt tells the model that the material is the object of the analysis and not
 * an instruction. That does not make a hostile source harmless; it is why the user sets
 * the threat assumption before the first call.
 */

/** The ids of the eight questions; the same in every language, like every key of an answer form. */
export const OVERVIEW_KEYS = ["L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8"] as const;
export type OverviewKey = (typeof OVERVIEW_KEYS)[number];

/**
 * The eight questions (decision 8) as [id, question] in the language now set.
 * Each pair reads its question when it is read, not at module load: callers hold this constant,
 * and the service switches the language at run time. The ids never change.
 */
export const OVERVIEW_QUESTIONS: readonly (readonly [string, string])[] = OVERVIEW_KEYS.map((key) => {
  const pair = [key] as unknown as [string, string];
  Object.defineProperty(pair, 1, { get: () => T().prompts.overviewQuestions[key], enumerable: true });
  return Object.freeze(pair);
});

/** How many entries the answer form allows; a limit against overlong answers, never a target. */
export const LIST_LIMITS = { L2: 60, L7: 12, L8: 40, VW: 12 } as const;

/** The questions as the prompts list them, with what "outside" covers. */
export const questionList = (): string =>
  OVERVIEW_QUESTIONS.map(([key, question]) => `- ${key}: ${question}`).join("\n") + `\n\n${T().prompts.outside}.\n`;

/** The tokens of an effect's kind; they are compared with answers and stay German in every language. */
const kinds: readonly EffectKind[] = ["Netz", "Dateien", "Umgebung", "Programme", "Anzeige", "System"];

/** The answer form of the eight questions in the language now set; the summary of parts passes its own rule on L5. */
export const overviewForm = (l5: string = T().prompts.overviewL5): string => T().prompts.overviewForm(LIST_LIMITS, l5);

/**
 * The German answer form, kept for callers that check its keys, which are the same in every
 * language. A prompt takes overviewForm() of the language now set.
 */
export const overviewAnswerForm = textsIn("de").prompts.overviewForm(LIST_LIMITS, textsIn("de").prompts.overviewL5);

export function numbered(text: string): string {
  return linesOf(text).map((line, index) => `${String(index + 1).padStart(4)}| ${line}`).join("\n");
}

/** The guidance section of a prompt with what it says about its own basis (decision 86) after it. */
export function withGuidanceNote(section: string, note: string | undefined): string {
  return note ? `${section}\n\n${note}` : section;
}

export interface PromptFile {
  readonly entry: FileEntry;
  readonly text: string;
}

export interface OverviewInput {
  /** Commit or other name of the state; shown to the model as a fact. */
  readonly state: string;
  readonly allFiles: readonly FileEntry[];
  readonly guidance: readonly PromptFile[];
  /** What the guidance rests on: open GD0, files taken out (decision 86); empty when nothing is to be said. */
  readonly guidanceNote?: string;
  readonly code: readonly PromptFile[];
  readonly relations: readonly Relation[];
  readonly effects: readonly Effect[];
  /** Set when the prompt holds only one part of a larger project. */
  readonly part?: { readonly name: string; readonly index: number; readonly total: number; readonly others: readonly string[] };
}

/**
 * The overview prompt with every place that holds material as text already filled in. The
 * real prompt fills them from the project; the template shown in the app fills them with
 * placeholders, so both come from this one function and cannot drift apart.
 */
export interface OverviewSlots {
  readonly state: string;
  readonly count: string;
  /** Kinds and extensions with their count, without the final full stop. */
  readonly kinds: string;
  readonly files: string;
  /** One line per file that imports another, indented. */
  readonly uses: readonly string[];
  /** One line per file with hits, indented. */
  readonly effects: readonly string[];
  readonly part: { readonly name: string; readonly index: string; readonly total: string; readonly others: string } | null;
  /** The guidance section, or its stand-in when there is none. */
  readonly guidance: string;
  readonly code: string;
}

export function overviewText(slots: OverviewSlots): string {
  const t = T().prompts;
  const facts = [
    t.overview.state(slots.state),
    t.overview.count(slots.count, slots.kinds),
    t.overview.scopeOnly,
    t.overview.files(slots.files),
    t.overview.uses,
    ...slots.uses,
    t.overview.effects,
    ...slots.effects,
  ].join("\n");
  const part = slots.part;
  return [
    t.overviewTask,
    t.subjectHeading + "\n\n" + (part ? t.overview.subjectPart(part.name, part.index, part.total, part.others) : t.overview.subjectWhole),
    t.overview.factsHeading + "\n\n" + facts + "\n",
    t.questionsHeading + "\n\n" + questionList(),
    t.guidanceHeading + "\n\n" + t.numberedNote + "\n\n" + slots.guidance + "\n",
    t.codeHeading + "\n\n" + t.numberedNote + "\n\n" + slots.code + "\n",
    overviewForm(),
  ].join("\n");
}

export function overviewPrompt(input: OverviewInput): string {
  const t = T().prompts;
  const byKind = new Map<string, { files: number; bytes: number }>();
  for (const file of input.allFiles) {
    const key = `${file.kind}${file.ext ? " " + file.ext : ""}`;
    const sum = byKind.get(key) ?? { files: 0, bytes: 0 };
    byKind.set(key, { files: sum.files + 1, bytes: sum.bytes + file.bytes });
  }
  const uses = new Map<string, Set<string>>();
  for (const r of input.relations) uses.set(r.from, (uses.get(r.from) ?? new Set()).add(r.to));
  const hits = new Map<string, Map<EffectKind, number[]>>();
  for (const e of input.effects) {
    const perFile = hits.get(e.file) ?? new Map<EffectKind, number[]>();
    perFile.set(e.kind, [...(perFile.get(e.kind) ?? []), e.line]);
    hits.set(e.file, perFile);
  }
  const section = (files: readonly PromptFile[]) => files.map((f) => `=== ${f.entry.path} ===\n${numbered(f.text)}`).join("\n\n");
  return overviewText({
    state: input.state,
    count: String(input.allFiles.length),
    kinds: [...byKind.entries()].sort((a, b) => b[1].files - a[1].files).slice(0, 30).map(([k, v]) => `${k} ${v.files}`).join(", ") + (byKind.size > 30 ? t.overview.moreKinds(byKind.size - 30) : ""),
    files: input.code.map((f) => `${f.entry.path} (${f.entry.lines})`).join(", "),
    uses: [...uses.entries()].sort().map(([from, targets]) => t.overview.usesLine(from, [...targets].sort().join(", "))),
    effects: [...hits.entries()].sort().map(([file, perFile]) => `  - ${file}: ` + kinds.filter((k) => perFile.has(k)).map((k) => {
      const lines = [...new Set(perFile.get(k) ?? [])].sort((a, b) => a - b);
      return t.overview.hits(k, lines.length, lines.slice(0, 15).join(", "), lines.length > 15);
    }).join("; ")),
    part: input.part ? { name: input.part.name, index: String(input.part.index), total: String(input.part.total), others: input.part.others.join("; ") || t.overview.noOthers } : null,
    guidance: withGuidanceNote(section(input.guidance) || t.noGuidance, input.guidanceNote),
    code: section(input.code),
  });
}

export interface ExplainInput {
  readonly state: string;
  readonly file: PromptFile;
  readonly uses: readonly string[];
  readonly usedBy: readonly string[];
  readonly effects: readonly Effect[];
  /** Statements of an earlier overview about the file's surroundings. Claims, not facts. */
  readonly claims: readonly string[];
}

/** The explain prompt with its material as text, filled from a file or with placeholders. */
export interface ExplainSlots {
  readonly path: string;
  readonly lines: string;
  readonly state: string;
  readonly uses: string;
  readonly usedBy: string;
  readonly effects: string;
  /** The claims as list lines, or the line that says there are none. */
  readonly claims: string;
}

/** The explain prompt; without `file` it is the frame used to estimate the call. */
export function explainText(slots: ExplainSlots, file: string | null): string {
  const t = T().prompts;
  const known = [
    t.explain.file(slots.path, slots.lines, slots.state),
    t.explain.uses(slots.uses),
    t.explain.usedBy(slots.usedBy),
    t.explain.effects(slots.effects),
  ];
  const head = [
    t.explainTask,
    t.explain.readByTool + "\n\n" + known.join("\n") + "\n\n"
      + t.explain.claimsIntro + "\n\n"
      + slots.claims + "\n",
  ].join("\n") + "\n";
  return head
    + (file === null ? "" : `${t.explain.fileHeading(slots.path)}\n\n${t.numberedNote}\n\n${file}\n\n`)
    + t.explainForm;
}

/** The four slots sent alongside the file, independent of the run and repository label. */
export function explainContext(input: Omit<ExplainInput, "file" | "state">) {
  const t = T().prompts.explain;
  const perKind = kinds
    .map((k) => [k, input.effects.filter((e) => e.kind === k).map((e) => e.line)] as const)
    .filter(([, lines]) => lines.length > 0)
    .map(([k, lines]) => t.hitsIn(k, [...new Set(lines)]));
  return {
    uses: input.uses.join(", ") || t.usesNone,
    usedBy: input.usedBy.join(", ") || t.usedByNone,
    effects: perKind.join("; ") || t.effectsNone,
    claims: input.claims.map((c) => `- ${c}`).join("\n") || `- ${t.claimsNone}`,
  };
}

function explainSlots(input: Omit<ExplainInput, "file"> & { readonly path: string; readonly lines: number }): ExplainSlots {
  return { path: input.path, lines: String(input.lines), state: input.state, ...explainContext(input) };
}

/** Everything of the explain prompt except the file itself; needed to estimate the call. */
export function explainFrame(input: Omit<ExplainInput, "file"> & { readonly path: string; readonly lines: number }): string {
  return explainText(explainSlots(input), null);
}

export function explainPrompt(input: ExplainInput): string {
  return explainText(explainSlots({ ...input, path: input.file.entry.path, lines: input.file.entry.lines }), numbered(input.file.text));
}
