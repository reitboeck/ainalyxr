import { materials } from "./sharing.js";
import {
  MATERIALS, CHECK_BYTES_PER_POINT, CHECK_OUTPUT_PER_POINT, DOC_POINTS, INPUT_PER_TEXT_BYTE, WITH_REQUIREMENTS,
  checkGroups, checkPrompt, factLines, fits, forProvider, groupEstimate, othersText, planParts, requirementLines,
  reviewKey, reviewOf, type CheckGroup, type Choice, type Estimate, type FileEntry, type Limits, type Part,
  type PromptFile, type ReviewEntry, type ReviewInput, type StoredReview,
} from "@ainalyxr/core";
import { S } from "./texts/index.js";

/** Only data, never the open project or a way to send a prompt. */
export interface QuestionContext {
  current: StoredReview;
  entries: readonly ReviewEntry[];
  input: ReviewInput | null;
  basis: string;
}

export function originOf({ current, entries }: QuestionContext) {
  return { cycleId: current.tracking?.active?.id, revision: entries.length };
}

export interface CheckMaterial {
  code: PromptFile[];
  guidance: PromptFile[];
  guidanceNote: string;
  docs: PromptFile[];
}

const entries = (files: readonly PromptFile[]) => files.map((f) => f.entry);
const groupOverhead = (bytes: number, others: readonly string[]) => bytes + Buffer.byteLength(othersText(others)) + 600;

export function sharedBytes(guidance: readonly PromptFile[], note: string): number {
  return guidance.reduce((n, g) => n + Buffer.byteLength(g.text), 0) + Buffer.byteLength(note) + 8000;
}

/** Only read the triage plan if one point does not fit. Keep whole files together (90). */
export async function checkDivision(code: readonly FileEntry[], shared: number, extra: number,
  provider: Choice["provider"], limits: Limits, planned: () => Promise<readonly Part[]>): Promise<CheckGroup[] | null> {
  const scale = (e: Estimate) => forProvider(e, provider, "code");
  if (!code.length || fits(scale(groupEstimate(code, shared + extra, 1)), limits) === "fits") return null;
  const parts = await planned();
  return checkGroups(parts.length ? parts : planParts(code, [], shared, limits),
    groupOverhead(shared + extra, code.map((f) => f.path)), limits, scale);
}

/** The UI's one-point estimates use the same material and per-point costs as the actual call. */
export function checkCosts(input: ReviewInput, material: CheckMaterial, limits: Limits) {
  const { code, docs, guidance, guidanceNote } = material;
  const cost = (one: Estimate) => ({ one, fit: fits(one, limits),
    perPointInput: Math.round(INPUT_PER_TEXT_BYTE * CHECK_BYTES_PER_POINT), perPointOutput: CHECK_OUTPUT_PER_POINT });
  const groups = input.division?.map(({ name, files, lines, one, fits }) => ({ name, files, lines, one, fits })) ?? null;
  return {
    ask: { ...cost(groupEstimate(entries(code), sharedBytes(guidance, guidanceNote), 1)), groups },
    docsAsk: { ...cost(groupEstimate(entries(docs), sharedBytes([], ""), 1)), files: docs.length,
      lines: docs.reduce((n, f) => n + f.entry.lines, 0) },
  };
}

export function requestedPoints(ids: unknown): string[] {
  if (!Array.isArray(ids) || !ids.length || !ids.every((id): id is string => typeof id === "string")) {
    throw new Error(S().project.unknownPoints);
  }
  return [...new Set(ids)];
}

function selectedGroups(division: readonly CheckGroup[], selection: unknown): CheckGroup[] {
  const names = selection ?? division.filter((g) => g.fits).map((g) => g.name);
  if (!Array.isArray(names) || !names.length || !names.every((n): n is string => typeof n === "string")) {
    throw new Error(S().project.unknownGroup(String(names)));
  }
  return [...new Set(names)].map((name) => {
    const group = division.find((g) => g.name === name);
    if (!group) throw new Error(S().project.unknownGroup(name));
    if (!group.fits) throw new Error(S().project.groupTooLarge(name));
    return group;
  });
}

/** Retain only the actual question and its original basis while the client runs. */
export interface CheckQuestion {
  materials?: import("@ainalyxr/core").MaterialKind[];
  kind: "check";
  origin: ReturnType<typeof originOf>;
  basis: string;
  docs: string | null;
  criteria: ReviewInput["criteria"];
  state: string;
  asked: string[];
  group: CheckGroup | null;
  prompt: string;
  sent: PromptFile[];
  estimate: Estimate;
}

/** Select material for the entire confirmation before starting any of its calls. */
export function prepareChecks(asked: string[], ctx: QuestionContext, material: CheckMaterial, selection: unknown) {
  const { current, input, basis } = ctx;
  if (!input?.classification.fixed) throw new Error(S().project.pointsNeedClassification);
  const view = reviewOf(current, input);
  const environment: { path: string; text: string }[] = [];
  const points = asked.map((id) => {
    const p = view.points.find((x) => x.id === id);
    if (!p) throw new Error(S().project.notAPoint(id));
    if (p.notAsked) throw new Error(S().project.notAsked(p.id, p.notAsked));
    if (p.group === "EN") environment.push({ path: p.id, text: p.question });
    return { id: p.id, question: p.question, met: p.met, facts: factLines(p.facts), claims: p.claims };
  });

  // Documentation stands alone and only carries accepted behaviour requirements (86, 88).
  const docs = asked.some((id) => DOC_POINTS.includes(id));
  if (docs && !asked.every((id) => DOC_POINTS.includes(id))) throw new Error(S().project.docsAlone);
  const code = docs ? material.docs : material.code;
  const guidance = docs ? [] : material.guidance;
  const guidanceNote = docs ? "" : material.guidanceNote;
  if (!docs && !code.length) throw new Error(S().project.noSource);
  const division = docs ? null : input.division;
  if (!division && selection != null) throw new Error(S().project.notGrouped);
  const accepted = asked.some((id) => WITH_REQUIREMENTS.includes(id)) && input.guidanceAcceptedAt ? input.statements ?? [] : [];
  const requirements = docs ? accepted.filter((s) => s.kind === "verhalten") : accepted;
  const bytes = sharedBytes(guidance, guidanceNote) + (requirements.length ? Buffer.byteLength(requirementLines(requirements)) : 0);
  const { state, criteria } = input;
  const origin = originOf(ctx);
  const common = { state, guidance, guidanceNote, requirements, points };
  const make = (group: CheckGroup | null, own: PromptFile[], others: string[]): CheckQuestion => {
    const prompt = checkPrompt({ ...common, code: own, ...(docs ? { docs: true } : {}),
      ...(group && division ? { group: { name: group.name, index: division.indexOf(group) + 1, total: division.length, others } } : {}) });
    // Previous free-form statements may reproduce material of any kind.
    const contents = points.some(p => p.claims.length) ? [...MATERIALS] : materials([...guidance, ...own], new Set(guidance.map(g => g.entry.path)), docs);
    if (environment.length && !contents.includes("environment")) contents.push("environment");
    if (requirements.length && !contents.includes("guidance")) contents.push("guidance");
    return { kind: "check", materials: contents, origin, basis, state, criteria, asked, group, prompt, sent: [...guidance, ...own],
      docs: docs ? reviewKey(input.docs?.files) : null,
      estimate: groupEstimate(entries(own), group ? groupOverhead(bytes, others) : bytes, points.length) };
  };

  const key = "check " + asked.join(",");
  if (!division) {
    const question = make(null, code, []);
    return { grouped: false as const, environment, key, questions: [question], sent: question.sent, estimate: question.estimate };
  }

  const chosen = selectedGroups(division, selection);
  const byPath = new Map(code.map((f) => [f.entry.path, f]));
  const selected = new Map<string, PromptFile>();
  const questions = chosen.map((g) => {
    const inside = new Set(g.files);
    const own = g.files.map((path) => {
      const file = byPath.get(path);
      if (!file) throw new Error(S().project.historyConflict);
      selected.set(path, file);
      return file;
    });
    return make(g, own, [...byPath.keys()].filter((p) => !inside.has(p)));
  });
  // Each group's output allowance is identical. Guard the largest input and every selected file.
  const largest = questions.reduce((a, b) => b.estimate.inputTokens > a.estimate.inputTokens ? b : a);
  return { grouped: true as const, environment, key: key + " " + chosen.map((g) => g.name).join(","), questions,
    sent: [...guidance, ...selected.values()], estimate: largest.estimate };
}
