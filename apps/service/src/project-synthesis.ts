import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import {
  cutGroups, inputFactor, inputTokens, joiningPrompt, OVERVIEW_OUTPUT, parseAnswer, secretsIn, synthesisPlan,
  synthesisPrompt, synthesisStepNote, synthesisText, textsOf,
  type Choice, type Job, type Lang, type Limits, type ModelInfo, type PromptFile, type SecretHit, type SynthesisGroups,
} from "@ainalyxr/core";
import { recordRun, type StoredOverview } from "./model-results.js";
import type { ProjectJobs } from "./project-jobs.js";
import { checkedOverview, saveOverview, type OverviewFiles } from "./project-overview.js";
import { publish } from "./project-storage.js";
import type { Run } from "./runs.js";
import { S } from "./texts/index.js";

type Results = Awaited<ReturnType<OverviewFiles["partResults"]>>;
interface SynthesisInput { parts: string[]; answer: unknown; bytes: number }

/** Count each description once, independent of how many models are on offer (decision 62). */
function measure(results: Results) {
  const fixed = Buffer.byteLength(synthesisText("", synthesisStepNote({ joining: true })), "utf8") + 2_000;
  const empty = Buffer.byteLength(synthesisPrompt([], null, results.length), "utf8");
  const sizes = results.map(({ part, stored }, i) => {
    if (!stored) return 60_000;
    const prompt = synthesisPrompt([{ name: part.name, answer: stored.answer, index: i + 1 }], null, results.length);
    return Buffer.byteLength(prompt, "utf8") - empty + 2;
  });
  return { fixed, sizes };
}

export function synthesisPreview(results: Results, models: readonly ModelInfo[]) {
  const { fixed, sizes } = measure(results);
  const bytes = results.reduce((n, r) => n + (r.stored ? Buffer.byteLength(JSON.stringify(r.stored.answer), "utf8") : 60_000), 0);
  return {
    needed: results.length > 1, ready: results.length > 1 && results.every((r) => r.status === "aktuell"),
    estimate: { inputTokens: inputTokens(0, 0, bytes + 12_000), outputTokens: OVERVIEW_OUTPUT, outputBasis: S().project.estimated },
    byModel: models.map((m) => {
      const plan = synthesisPlan(sizes, fixed, m.limits, inputFactor(m.provider, "json"));
      return {
        provider: m.provider, model: m.id, kind: plan.kind,
        ...(plan.kind === "one" || plan.kind === "stages" ? { calls: plan.calls, inputTokens: plan.inputTokens, outputTokens: plan.outputTokens } : {}),
        ...(plan.kind === "stages" ? { groups: plan.stages.map((st) => st.length) } : {}),
        ...(plan.kind === "tooLarge" ? { part: results[plan.index]?.part.name ?? "" } : {}),
      };
    }),
  };
}

/** The first release covers the descriptions only. Each subsequent stage checks its own summaries. */
export function prepareSynthesis(results: Results, choice: Choice, limits: Limits) {
  if (results.length < 2) throw new Error(S().project.synthesisNeedsTwo);
  const open = results.filter((r) => r.status !== "aktuell").map((r) => r.part.name);
  if (open.length > 0) throw new Error(S().project.partsNotCurrent(open));
  const names = results.map((r) => r.part.name);
  const answers = results.map((r) => r.stored!.answer);
  const { fixed, sizes } = measure(results);
  const factor = inputFactor(choice.provider, "json");
  const plan = synthesisPlan(sizes, fixed, limits, factor);
  if (plan.kind === "tooLarge") throw new Error(S().project.synthesisPartTooLarge(names[plan.index] ?? ""));
  if (plan.kind === "noRoom") throw new Error(S().project.synthesisNoRoom);
  const first = plan.kind === "one" ? null : plan.stages[0]!;
  const groups = first ?? [sizes.map((_, i) => i)];
  const largest = Math.max(...groups.map((g) => inputTokens(0, 0, fixed + g.reduce((n, i) => n + (sizes[i] ?? 0), 0))));
  return { names, answers, sizes, fixed, factor, first, largest, choice, limits };
}

type Context = ReturnType<typeof prepareSynthesis> & {
  verify: () => Promise<void>;
  state: string; lang: Lang; files: PromptFile[]; released: readonly SecretHit[]; run: Run | null;
};

const coveredParts = (groups: SynthesisGroups, inputs: SynthesisInput[]) =>
  groups.map((g) => g.flatMap((i) => inputs[i]!.parts));

/** Keep all stages bound to the files, model and limits of one confirmed request. */
export class ProjectSynthesis {
  private preparing = false;
  private staged: Promise<void> | null = null;

  constructor(private readonly root: string, private readonly dataDir: string, private readonly tasks: ProjectJobs) {}

  async start(prepare: () => Promise<Context>): Promise<Job> {
    const busy = [...this.tasks.jobs.values()].find((j) => j.status === "running" && j.kind === "synthesis");
    if (busy?.cancelling) throw new Error(S().project.cancelling);
    if (busy) return busy;
    // Reserve the slot before the first read, including the gap between completed groups and the next job.
    if (this.preparing || this.staged) throw new Error(S().project.synthesisPreparing);
    this.preparing = true;
    try {
      const context = await prepare();
      const { choice, lang, names, answers, first, released, sizes, run, files, state } = context;
      if (!first) {
        const prompt = synthesisPrompt(names.map((name, i) => ({ name, answer: answers[i] })));
        run?.add(this.root);
        const tokens = this.joinTokens(sizes.reduce((n, x) => n + x, 0), context);
        return this.tasks.start("synthesis", this.root, async (send) => {
          const result = await send(prompt, choice, OVERVIEW_OUTPUT, context.verify);
          const stored = checkedOverview(state, parseAnswer(result.text), files, recordRun(result, choice, released, lang, "synthesis"), { names, answers });
          await saveOverview(this.dataDir, stored);
        }, run ? { run, target: this.root, tokens } : undefined);
      }

      // Each run starts afresh. Intermediate summaries are retained solely for inspection.
      const dir = join(this.dataDir, "zusammenfassung");
      await rm(dir, { recursive: true, force: true });
      await mkdir(dir, { recursive: true });
      const inputs = names.map((name, i) => ({ parts: [name], answer: answers[i], bytes: sizes[i]! }));
      const jobs = this.startGroups(context, 1, first, inputs);
      this.staged = this.runStages(context, jobs, 1, [coveredParts(first, inputs)]).finally(() => { this.staged = null; });
      return jobs[0]!.job;
    } finally {
      this.preparing = false;
    }
  }

  private joinTokens(bytes: number, { fixed, factor }: Context): number {
    return Math.round(inputTokens(0, 0, fixed + bytes) * factor) + OVERVIEW_OUTPUT;
  }

  private startGroups(context: Context, stage: number, groups: SynthesisGroups, inputs: SynthesisInput[]) {
    const { names, files, choice, released, lang, answers, run, state } = context;
    return groups.map((group, g) => {
      const taken = group.map((i) => inputs[i]!);
      const covered = taken.flatMap((x) => x.parts);
      const step = { group: g + 1, groups: groups.length };
      const prompt = stage === 1
        ? synthesisPrompt(group.map((i) => ({ name: inputs[i]!.parts[0]!, answer: inputs[i]!.answer, index: i + 1 })), step, names.length)
        : joiningPrompt(taken, step);
      const box: { result: StoredOverview | null } = { result: null };
      const target = `#${stage}/${g + 1}/${groups.length}`;
      run?.add(target);
      const tokens = this.joinTokens(taken.reduce((n, x) => n + x.bytes, 0), context);
      const job = this.tasks.start("synthesis", target, async (send) => {
        if (stage > 1) this.guardStage(taken, released);
        const result = await send(prompt, choice, OVERVIEW_OUTPUT, context.verify);
        const stored = checkedOverview(state, parseAnswer(result.text), files, recordRun(result, choice, released, lang, "synthesis"), { names: covered, answers });
        await publish(join(this.dataDir, `zusammenfassung/stufe-${stage}-gruppe-${g + 1}-von-${groups.length}.json`), JSON.stringify({ ...stored, hinweis: S().project.stageNote }));
        box.result = stored;
      }, run ? { run, target, tokens } : undefined);
      return { job, box, covered };
    });
  }

  /**
   * Waits for the calls of a stage. Only when every group of it has a checked summary does the
   * next stage start: further groups while their summaries do not fit into one call, then the
   * call that joins them. If one fails or is cancelled, no summary of the whole is built; the
   * summaries of the other groups stay under "zusammenfassung" and are no result. The stages are
   * cut anew from the summaries' real sizes, so they may take fewer calls than the question said.
   */
  private async runStages(context: Context, jobs: ReturnType<ProjectSynthesis["startGroups"]>, stage: number, stages: string[][][]): Promise<void> {
    const { names, files, choice, released, lang, answers, run, state, limits } = context;
    try {
      await Promise.all(jobs.map((j) => this.tasks.ended(j.job)));
      const done = jobs.filter((j) => j.box.result !== null);
      if (done.length < jobs.length) {
        const note = S().project.stageStopped(done.length, jobs.length);
        for (const j of jobs) if (j.job.status === "failed") j.job.error = `${j.job.error ?? ""} ${note}`.trim();
        return;
      }
      const empty = Buffer.byteLength(joiningPrompt([]), "utf8");
      const inputs: SynthesisInput[] = jobs.map((j) => {
        const input = { parts: j.covered, answer: j.box.result!.answer };
        return { ...input, bytes: Buffer.byteLength(joiningPrompt([input]), "utf8") - empty + 2 };
      });
      const fitsOne = (bytes: number) => this.joinTokens(bytes, context) <= limits.context;
      const all = inputs.reduce((n, x) => n + x.bytes, 0);
      if (fitsOne(all)) {
        run?.add(this.root);
        const tokens = this.joinTokens(all, context);
        const final = this.tasks.start("synthesis", this.root, async (send) => {
          this.guardStage(inputs, released);
          const result = await send(joiningPrompt(inputs), choice, OVERVIEW_OUTPUT, context.verify);
          const stored = checkedOverview(state, parseAnswer(result.text), files, recordRun(result, choice, released, lang, "synthesis"), { names, answers });
          await saveOverview(this.dataDir, { ...stored, stages });
        }, run ? { run, target: this.root, tokens } : undefined);
        await this.tasks.ended(final);
        return;
      }
      const groups = cutGroups(inputs.map((x) => x.bytes), fitsOne);
      // Each group must join at least two summaries, or the stages never come to an end.
      if (groups.length === inputs.length || groups.some((g) => !fitsOne(g.reduce((n, i) => n + (inputs[i]?.bytes ?? 0), 0)))) {
        throw new Error(S().project.synthesisNoRoom);
      }
      const next = this.startGroups(context, stage + 1, groups, inputs);
      await this.runStages(context, next, stage + 1, [...stages, coveredParts(groups, inputs)]);
    } catch (error) {
      // Between stages no call runs that could carry the failure; the last group's job is told.
      const last = jobs[jobs.length - 1]?.job;
      if (last) { last.status = "failed"; last.error = `${error instanceof Error ? error.message : String(error)} ${S().project.stageStopped(jobs.length, jobs.length)}`; }
    }
  }

  /**
   * The summaries of groups go to a model again. They were made from descriptions whose hits the
   * user released; a hit that stands in them and was not released then stops the call.
   */
  private guardStage(inputs: readonly { parts: readonly string[]; answer: unknown }[], released: readonly SecretHit[]): void {
    const known = new Set(released.map((h) => h.pattern));
    const hits = inputs.flatMap((x) => secretsIn(S().project.partOverview(x.parts.join(", ")), textsOf(x.answer)));
    const fresh = hits.filter((h) => !known.has(h.pattern));
    if (fresh.length > 0) throw new Error(S().project.stageSecrets(fresh.length));
  }
}
