import { materials } from "./sharing.js";
import {
  estimateOverview, forProvider, language, OVERVIEW_OUTPUT, overviewPrompt, parseAnswer, partFits, textsOf,
  type Choice, type Estimate, type Job, type Limits,
} from "@ainalyxr/core";
import { recordRun } from "./model-results.js";
import { confirmDispatch, type ProjectDispatch } from "./project-dispatch.js";
import type { projectFacts } from "./project-facts.js";
import type { ProjectGuidance } from "./project-guidance.js";
import type { ProjectJobs } from "./project-jobs.js";
import { checkedOverview, OverviewFiles, saveOverview, savePart } from "./project-overview.js";
import type { ProjectRuns } from "./project-runs.js";
import type { ProjectScope } from "./project-scope.js";
import { prepareSynthesis, ProjectSynthesis } from "./project-synthesis.js";
import type { ProjectTriage } from "./project-triage.js";
import { sharedBytes } from "./review-questions.js";
import { S } from "./texts/index.js";

interface Sources {
  state: string;
  selection: ProjectScope;
  facts: ReturnType<typeof projectFacts>;
  triage: ProjectTriage;
  limits: Limits;
}

/** Overview, parts and synthesis share their preview and re-read it after waiting. */
export class ProjectOverviewCalls {
  private readonly synthesis: ProjectSynthesis;

  constructor(
    private readonly root: string,
    private readonly dataDir: string,
    private readonly dispatch: ProjectDispatch,
    private readonly tasks: ProjectJobs,
    private readonly runs: ProjectRuns,
    private readonly standard: ProjectGuidance,
    private readonly sources: () => Sources,
    private readonly verifyScope: () => Promise<void>,
  ) {
    this.synthesis = new ProjectSynthesis(root, dataDir, tasks);
  }

  code() {
    const { selection } = this.sources();
    return selection.code.map((entry) => ({ entry, text: selection.texts.get(entry.path) ?? "" }));
  }

  overviewFiles() {
    const { files, texts, guide, code } = this.sources().selection;
    return new OverviewFiles(files, texts, guide, code);
  }

  sharedBytes() {
    return sharedBytes(this.standard.files(), this.standard.note());
  }

  async selection(kind: "part" | "synthesis") {
    await this.verifyScope();
    const { parts } = await this.plannedParts();
    const base = this.dispatch.parts(this.overviewToken(), parts);
    const preview = kind === "part" ? base : this.dispatch.synthesis(base, await this.overviewFiles().partResults(this.dataDir, parts));
    return { names: parts.map((p) => p.name), preview, material: () => preview };
  }

  plannedParts() {
    const { triage, limits } = this.sources();
    return triage.plannedParts(this.dataDir, this.sharedBytes(), limits);
  }

  overviewToken() {
    const { selection, state } = this.sources();
    return this.dispatch.overview(selection, state, this.standard.note());
  }

  overviewEstimate(): Estimate {
    const code = this.code();
    const sum = (key: "bytes" | "lines") => code.reduce((n, f) => n + f.entry[key], 0);
    return estimateOverview(sum("bytes"), sum("lines"), this.sharedBytes() + 250 * code.length);
  }

  async startPart(name: string, choice: Choice, release: string | null = null, runId: unknown = null, token?: string): Promise<Job> {
    const { parts } = await this.plannedParts();
    const part = parts.find((p) => p.name === name);
    if (!part) throw new Error(S().project.unknownPart(name));
    const confirmed = this.dispatch.parts(this.overviewToken(), parts);
    confirmDispatch(token, confirmed);
    const run = this.runs.runFor(runId, "part", name, choice, confirmed);
    if (!partFits(part, this.dispatch.limits(choice))) throw new Error(S().project.partTooLarge);
    // The language the prompt is built in; the stored result carries it.
    const lang = language();
    const { triage, facts, state } = this.sources();
    const { prompt, files } = triage.partPrompt(part, parts, this.standard, facts);
    const released = this.dispatch.guard(["part", name, prompt], files.map((f) => ({ path: f.entry.path, text: f.text })), { inputTokens: part.inputTokens, outputTokens: OVERVIEW_OUTPUT, outputBasis: "" }, choice, release);
    const scaled = forProvider({ inputTokens: part.inputTokens, outputTokens: OVERVIEW_OUTPUT, outputBasis: "" }, choice.provider, "code");
    return this.tasks.start("part", name, async (send) => {
      const result = await send(prompt, choice, OVERVIEW_OUTPUT, async () => {
        confirmDispatch(confirmed, (await this.selection("part")).preview);
      }, materials(files, this.sources().selection.guide));
      const stored = checkedOverview(state, parseAnswer(result.text), files, recordRun(result, choice, released, lang, parts.length > 1 ? "part" : "overview"));
      await savePart(this.dataDir, name, stored, parts.length === 1);
    }, run ? { run, target: name, tokens: scaled.inputTokens + scaled.outputTokens } : undefined);
  }

  startSynthesis(choice: Choice, release: string | null = null, runId: unknown = null, token?: string): Promise<Job> {
    return this.synthesis.start(async () => {
      await this.verifyScope();
      const { parts } = await this.plannedParts();
      const results = await this.overviewFiles().partResults(this.dataDir, parts);
      const confirmed = this.dispatch.synthesis(this.dispatch.parts(this.overviewToken(), parts), results);
      confirmDispatch(token, confirmed);
      const plan = prepareSynthesis(results, choice, this.dispatch.limits(choice));
      const run = this.runs.runFor(runId, "synthesis", null, choice, confirmed);
      const material = plan.names.map((name, i) => ({ path: S().project.partOverview(name), text: textsOf(plan.answers[i]) }));
      const released = this.dispatch.guard(["synthesis", confirmed, plan.first], material, { inputTokens: plan.largest, outputTokens: OVERVIEW_OUTPUT, outputBasis: "" }, choice, release, "json");
      const verify = async () => confirmDispatch(confirmed, (await this.selection("synthesis")).preview);
      return { ...plan, run, released, verify, state: this.sources().state, lang: language(), files: [...this.standard.files(), ...this.code()] };
    });
  }

  startOverview(choice: Choice, release: string | null = null, token?: string): Job {
    const guidance = this.standard.files();
    const code = this.code();
    if (code.length === 0) throw new Error(S().project.noSource);
    const confirmed = this.overviewToken();
    confirmDispatch(token, confirmed);
    // The language the prompt is built in; the stored result carries it.
    const lang = language();
    const { selection, state, facts } = this.sources();
    const prompt = overviewPrompt({ state, allFiles: selection.files, guidance, guidanceNote: this.standard.note(),
      code, relations: facts.relations, effects: facts.effects });
    const released = this.dispatch.guard(["overview", prompt], [...guidance, ...code].map((f) => ({ path: f.entry.path, text: f.text })), this.overviewEstimate(), choice, release);
    return this.tasks.start("overview", this.root, async (send) => {
      const result = await send(prompt, choice, OVERVIEW_OUTPUT, async () => {
        await this.verifyScope();
        confirmDispatch(confirmed, this.overviewToken());
      }, materials([...guidance, ...code], selection.guide));
      const stored = checkedOverview(state, parseAnswer(result.text), [...guidance, ...code], recordRun(result, choice, released, lang, "overview"));
      await saveOverview(this.dataDir, stored);
    });
  }
}
