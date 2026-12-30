import { forProvider, language, type Choice, type FileEntry, type Job, type PromptFile, type ReviewInput,
  type SecretHit, type StoredReview } from "@ainalyxr/core";
import { challengePreview, prepareChallenge } from "./challenge.js";
import { recordRun } from "./model-results.js";
import { checkKey, confirmDispatch, type ProjectDispatch } from "./project-dispatch.js";
import type { ProjectJobs } from "./project-jobs.js";
import { checkSelection, type ProjectRuns } from "./project-runs.js";
import type { WorkingReview } from "./project-state.js";
import { prepareChecks, requestedPoints, type CheckMaterial, type QuestionContext } from "./review-questions.js";
import { recordAnswer, type QuestionJournal, type ReviewQuestion } from "./review-results.js";
import { readJournal } from "./review-store.js";
import type { Run } from "./runs.js";
import { S } from "./texts/index.js";
import { basename } from "node:path";

interface Sources {
  files(): FileEntry[];
  texts(): ReadonlyMap<string, string>;
  guidance(): PromptFile[];
  verifySettings(): Promise<void>;
  verifyFiles(): Promise<void>;
  workingReview(review: StoredReview): Promise<WorkingReview>;
  checkMaterial(input: ReviewInput | null): CheckMaterial;
}

/** One path from a check or countercheck to the gate and then into review history. */
export class ProjectCheckCalls {
  constructor(
    private readonly root: string,
    private readonly dataDir: string,
    private readonly dispatch: ProjectDispatch,
    private readonly tasks: ProjectJobs,
    private readonly runs: ProjectRuns,
    private readonly source: Sources,
  ) {}

  async selection() {
    await this.source.verifySettings();
    const ctx = await this.questionContext(await readJournal(this.dataDir));
    const preview = this.dispatch.checks(ctx.basis, ctx.input, ctx.current.tracking?.active?.id);
    return checkSelection(preview, ctx, () => this.source.checkMaterial(ctx.input));
  }

  /** The only route from a prepared review question to the model. The entire selection
   * has already passed the guard, including the other groups in a confirmed run. */
  private launchQuestion(question: ReviewQuestion, choice: Choice, released: readonly SecretHit[], run?: Run): Job {
    const lang = language();
    const group = question.kind === "check" ? question.group : null;
    const points = question.kind === "check" ? question.asked : [question.target.point];
    const target = question.kind === "challenge" ? "B" + question.target.n :
      points.join(", ") + (group ? " · " + group.name : "");
    const scaled = forProvider(question.estimate, choice.provider, "code");
    const budget = run && group ? { run, target: group.name, tokens: scaled.inputTokens + scaled.outputTokens } : undefined;
    return this.tasks.start(question.kind, target, async (send, job) => {
      job.points = [...points];
      if (group) job.group = group.name;
      if (question.kind === "challenge") job.challenge = question.target;
      if (question.origin.cycleId) job.cycleId = question.origin.cycleId;
      let dispatched = question;
      const result = await send(question.prompt, choice, question.estimate.outputTokens, async () => {
        await this.source.verifySettings();
        const journal = await readJournal(this.dataDir);
        // A complete intervening cycle can leave both active ids undefined.
        if (question.origin.cycleId !== journal.current.tracking?.active?.id ||
            journal.entries.slice(question.origin.revision).some((entry) => entry.event?.action.kind === "start")) {
          throw new Error(S().project.dispatchChanged);
        }
        if (question.kind === "challenge") {
          const latest = await this.challengeMaterial(question.target.finding, journal);
          confirmDispatch(question.key, latest.key);
        } else {
          const ctx = await this.questionContext(journal);
          const fresh = prepareChecks(question.asked, ctx, this.source.checkMaterial(ctx.input), group ? [group.name] : undefined);
          const next = fresh.questions[0]!;
          confirmDispatch(checkKey(question), checkKey(next));
          // Record the verified basis at handover. Keep the original revision so intervening
          // answers can still supersede this request (decision 102).
          dispatched = { ...next, origin: question.origin };
        }
      }, question.kind === "check" ? question.materials : undefined);
      const record = recordRun(result, choice, released, lang, question.kind);
      const historical = await recordAnswer(this.dataDir, job.id, dispatched, result.text, record, {
        verifyFiles: () => this.source.verifyFiles(),
        workingReview: (stored) => this.source.workingReview(stored),
        challenge: (finding, journal) => this.challengeMaterial(finding, journal),
      });
      if (historical) job.historyOnly = true;
    }, budget);
  }

  private async questionContext({ current, entries }: QuestionJournal): Promise<QuestionContext> {
    const { input, basis } = await this.source.workingReview(current);
    return { current, entries, input, basis };
  }

  async startCheck(ids: unknown, choice: Choice, release: string | null = null, groupNames: unknown = undefined, runId: unknown = null, token?: string): Promise<Job | Job[]> {
    const asked = requestedPoints(ids);
    await this.source.verifySettings();
    const ctx = await this.questionContext(await readJournal(this.dataDir));
    const confirmed = this.dispatch.checks(ctx.basis, ctx.input, ctx.current.tracking?.active?.id);
    confirmDispatch(token, confirmed);
    const plan = prepareChecks(asked, ctx, this.source.checkMaterial(ctx.input), groupNames);
    if (!plan.grouped && runId != null) throw new Error(S().project.unknownRun);
    const run = this.runs.runFor(runId, "check", null, choice, confirmed);
    if (run && (plan.questions.some((q) => !q.group || !run.has(q.group.name)) ||
        [...(run.points ?? [])].sort().join("\n") !== [...asked].sort().join("\n"))) {
      throw new Error(S().project.unknownRun);
    }
    const released = this.dispatch.guard([plan.key, plan.questions.map(checkKey)],
      [...plan.sent.map(({ entry, text }) => ({ path: entry.path, text })), ...plan.environment],
      plan.estimate, choice, release);
    const jobs = plan.questions.map((q) => this.launchQuestion(q, choice, released, run ?? undefined));
    return plan.grouped ? jobs : jobs[0]!;
  }

  private async challengeMaterial(finding: string, journal: QuestionJournal) {
    return prepareChallenge(finding, await this.questionContext(journal), this.root, this.source.files(), this.source.texts(), this.source.guidance());
  }

  async challengeAsk(finding: string) {
    return challengePreview(basename(this.dataDir), await this.challengeMaterial(finding, await readJournal(this.dataDir)));
  }

  async startChallenge(finding: string, token: string, choice: Choice, release: string | null = null,
    isOpen: () => boolean = () => true): Promise<Job> {
    await this.source.verifyFiles();
    const m = await this.challengeMaterial(finding, await readJournal(this.dataDir));
    if (m.token !== token || !isOpen()) throw new Error(S().project.historyConflict);
    const target = "B" + m.target.n;
    if ([...this.tasks.jobs.values()].some((j) => j.status === "running" && j.kind === "challenge" && j.target === target)) {
      throw new Error(S().project.challengeRunning);
    }
    const released = this.dispatch.guard(["challenge", m.token, m.prompt], [...m.sent.map(({ entry, text }) => ({ path: entry.path, text })),
      { path: S().project.report.challenge(m.target.n), text: m.subject }], m.estimate, choice, release);
    return this.launchQuestion(m, choice, released);
  }
}
