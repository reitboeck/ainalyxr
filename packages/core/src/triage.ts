import { T } from "./i18n.js";
import { overviewForm, questionList, withGuidanceNote } from "./prompts.js";
import { ROOT_DIR } from "./scope.js";
import { INPUT_PER_TEXT_BYTE, OVERVIEW_OUTPUT, inputTokens } from "./estimate.js";
import type { Limits } from "./models.js";

/**
 * Two prompts around the overview for projects that do not fit into one call:
 * the first look at the structure ("Sichtung"), which sees no code and proposes how to
 * cut the project, and the summary that joins the descriptions of the parts.
 */

export interface TriageDir { readonly path: string; readonly files: number; readonly bytes: number; readonly lines: number; readonly extensions: string }

export interface TriageInput {
  readonly state: string;
  readonly dirs: readonly TriageDir[];
  /** Individual source files with line count; may be cut off for very large projects. */
  readonly files: readonly string[];
  readonly filesCutOff: boolean;
  /** How many folders or relations there are beyond the ones listed. */
  readonly dirsCutOff: number;
  readonly relationsCutOff: number;
  /**
   * Analysis tools recognised by fixed marks and kept out: one line each. Their files stand
   * in none of the lists above, so the model is told that they exist and why they are missing.
   */
  readonly tools?: readonly string[];
  readonly guidance: readonly { readonly path: string; readonly text: string }[];
  /** What the guidance rests on (decision 86); empty when nothing is to be said. */
  readonly guidanceNote?: string;
  /** "from dir -> to dir: n" lines, read by the tool. */
  readonly relations: readonly string[];
  readonly partBudgetBytes: number;
}

/** The triage prompt with its material as text, filled from the project or with placeholders. */
export interface TriageSlots {
  readonly budget: string;
  readonly state: string;
  /** Each block with its note on what was left out, if anything was. */
  readonly dirs: string;
  readonly files: string;
  readonly relations: string;
  /** The lines of recognised tools; null leaves the whole section out. */
  readonly tools: string | null;
  readonly guidance: string;
}

export function triageText(slots: TriageSlots): string {
  const t = T().triage;
  return [
    t.triageTask,
    t.budget(slots.budget),
    t.state(slots.state),
    t.dirsHeading + slots.dirs + "\n",
    t.filesHeading + slots.files + "\n",
    t.relationsHeading + slots.relations + "\n",
    ...(slots.tools === null ? [] : [t.toolsHeading + slots.tools + "\n"]),
    t.guidanceHeading + slots.guidance + "\n",
    t.triageForm(ROOT_DIR),
  ].join("\n");
}

export function triagePrompt(input: TriageInput): string {
  const t = T().triage;
  const dirs = input.dirs.map((d) => t.dir(d.path || ROOT_DIR, d.files, d.bytes, d.lines, d.extensions)).join("\n");
  const tools = input.tools ?? [];
  return triageText({
    budget: String(input.partBudgetBytes),
    state: input.state,
    dirs: dirs + (input.dirsCutOff > 0 ? t.dirsCutOff(input.dirsCutOff) : ""),
    files: input.files.join("\n") + (input.filesCutOff ? t.filesCutOff : ""),
    relations: (input.relations.join("\n") || t.relationsNone) + (input.relationsCutOff > 0 ? t.relationsCutOff(input.relationsCutOff) : ""),
    tools: tools.length === 0 ? null : tools.map((line) => `- ${line}`).join("\n"),
    guidance: withGuidanceNote(input.guidance.map((g) => `=== ${g.path} ===\n${g.text}`).join("\n\n") || t.guidanceNone, input.guidanceNote),
  });
}

/**
 * Where a summary stands when it runs in stages (decision 62): a group of parts, or
 * the joining of summaries of groups. Without it, the summary joins the parts in one call.
 */
export type SynthesisStep = { readonly group: number; readonly groups: number } | { readonly joining: true };

/** The paragraph a step adds before the descriptions, verbatim as it is sent. */
export function synthesisStepNote(step: SynthesisStep): string {
  const t = T().triage;
  return "joining" in step ? t.synthesisJoiningNote : t.synthesisGroupNote(step.group, step.groups);
}

/** The summary prompt with the descriptions of the parts as text, filled or as a placeholder. */
export function synthesisText(descriptions: string, stepNote: string | null = null): string {
  const t = T().triage;
  return [
    // The step's paragraph follows the task directly, so that the prompt without one stays as it was.
    t.synthesisTask + (stepNote ?? ""),
    T().prompts.questionsHeading + "\n\n" + questionList(),
    t.partsHeading + descriptions + "\n",
    overviewForm(t.synthesisL5),
  ].join("\n");
}

/** `index` counts from 1 among all parts of the plan, also in a group, so that a part keeps its number. */
export function synthesisPrompt(parts: readonly { readonly name: string; readonly answer: unknown; readonly index?: number }[], step: SynthesisStep | null = null, total = parts.length): string {
  const t = T().triage;
  const lines = parts.map((p, i) => `${t.part(p.index ?? i + 1, total, p.name)}\n${JSON.stringify(p.answer)}`);
  return synthesisText(lines.join("\n\n"), step === null ? null : `\n${synthesisStepNote(step)}`);
}

/**
 * Summaries of groups as input: the last call, which joins them all, or, when there are too many
 * for one call, a group of them. Each group is named with the parts it covers.
 */
export function joiningPrompt(groups: readonly { readonly parts: readonly string[]; readonly answer: unknown }[], step: { readonly group: number; readonly groups: number } | null = null): string {
  const t = T().triage;
  const lines = groups.map((g, i) => `${t.group(i + 1, groups.length, g.parts.join(", "))}\n${JSON.stringify(g.answer)}`);
  const notes = [synthesisStepNote({ joining: true }), ...(step === null ? [] : [synthesisStepNote(step)])];
  return synthesisText(lines.join("\n\n"), `\n${notes.join("\n")}`);
}

/** One stage of a summary in stages: per call, the indices of the inputs it takes, in order. */
export type SynthesisGroups = readonly (readonly number[])[];

export type SynthesisPlan =
  | { readonly kind: "one"; readonly calls: 1; readonly inputTokens: number; readonly outputTokens: number }
  | { readonly kind: "stages"; readonly stages: readonly SynthesisGroups[]; readonly calls: number; readonly inputTokens: number; readonly outputTokens: number }
  /** A single input does not fit into a call of its own; `index` is the input's, counted from 0. */
  | { readonly kind: "tooLarge"; readonly index: number }
  /** The model's answer limit is below what a summary may answer, or its context leaves no room to join two summaries. */
  | { readonly kind: "noRoom" };

/**
 * What a summary over inputs of the given sizes takes with a model of these limits (decision 62
 * ). `fixedBytes` is what every summary prompt carries besides the descriptions.
 * If everything fits into one call, that is the plan. Otherwise the inputs are cut, in their
 * order and only between whole inputs, into groups that each fit; the summaries of the groups
 * are then joined the same way until one call takes them all. The summary of a group is not
 * known before it comes. It is counted as `GROUP_SUMMARY_FACTOR` times its largest input, at most
 * as large as an answer may be: an assumption, not a measurement. The later stages are cut anew
 * from the real summaries when they run, so they may take more or fewer calls than planned.
 */
/** A group's summary against its largest input; assumed, not measured (decision 62). */
export const GROUP_SUMMARY_FACTOR = 1.5;

export function synthesisPlan(sizes: readonly number[], fixedBytes: number, limits: Limits, factor = 1): SynthesisPlan {
  if (OVERVIEW_OUTPUT > limits.output) return { kind: "noRoom" };
  // `factor`: the provider's factor for answers as JSON (`inputFactor`); 1 keeps the estimate of before.
  const cost = (bytes: number) => Math.round(inputTokens(0, 0, fixedBytes + bytes) * factor);
  const fitsOne = (bytes: number) => cost(bytes) + OVERVIEW_OUTPUT <= limits.context;
  const sum = (list: readonly number[]) => list.reduce((n, b) => n + b, 0);
  if (fitsOne(sum(sizes))) return { kind: "one", calls: 1, inputTokens: cost(sum(sizes)), outputTokens: OVERVIEW_OUTPUT };
  const big = sizes.findIndex((b) => !fitsOne(b));
  if (big >= 0) return { kind: "tooLarge", index: big };
  const answerBytes = Math.ceil(OVERVIEW_OUTPUT / INPUT_PER_TEXT_BYTE);
  const stages: SynthesisGroups[] = [];
  let input = 0;
  let current = [...sizes];
  for (;;) {
    const groups = cutGroups(current, fitsOne);
    // Joining needs at least two inputs per call, or it never comes to an end.
    if (groups.length === current.length) return { kind: "noRoom" };
    stages.push(groups);
    input += sum(groups.map((g) => cost(sum(g.map((i) => current[i] ?? 0)))));
    const next = groups.map((g) => Math.min(answerBytes, Math.ceil(GROUP_SUMMARY_FACTOR * Math.max(...g.map((i) => current[i] ?? 0)))));
    if (fitsOne(sum(next))) {
      input += cost(sum(next));
      const calls = stages.reduce((n, s) => n + s.length, 0) + 1;
      return { kind: "stages", stages, calls, inputTokens: input, outputTokens: calls * OVERVIEW_OUTPUT };
    }
    current = next;
  }
}

/**
 * Cuts inputs in their order into as few groups as fit, then evens them out: the same number of
 * groups, each about as large, so that no group is left with a small rest.
 */
export function cutGroups(sizes: readonly number[], fits: (bytes: number) => boolean): SynthesisGroups {
  const greedy: number[][] = [];
  let open: number[] = [];
  let bytes = 0;
  sizes.forEach((size, i) => {
    if (open.length > 0 && !fits(bytes + size)) {
      greedy.push(open);
      open = [];
      bytes = 0;
    }
    open.push(i);
    bytes += size;
  });
  if (open.length > 0) greedy.push(open);
  const count = greedy.length;
  if (count <= 1) return greedy;
  // Evened out along the running total; kept only if every group still fits.
  const total = sizes.reduce((n, b) => n + b, 0);
  const even: number[][] = Array.from({ length: count }, () => []);
  let run = 0;
  sizes.forEach((size, i) => {
    const at = Math.min(count - 1, Math.floor(((run + size / 2) / total) * count));
    even[at]?.push(i);
    run += size;
  });
  const ok = even.every((g) => g.length > 0 && fits(g.reduce((n, i) => n + (sizes[i] ?? 0), 0)));
  return ok ? even : greedy;
}
