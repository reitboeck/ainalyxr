import { createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { accessFor } from "./project-support.js";
import { MATERIALS, type MaterialKind, ANSWER_KEYS, language, readPartial, type Lang, type Choice, type FileEntry, type Phase, type Job, type ReviewEntry, type ReviewState } from "@ainalyxr/core";
import type { ClientRun, Report } from "./client.js";
import type { Connectors } from "./connectors.js";
import { Cancelled } from "./programs.js";
import { confirmDispatch, type ProjectDispatch } from "./project-dispatch.js";
import type { ProjectRuns } from "./project-runs.js";
import { recordIncomplete } from "./review-results.js";
import { readJournal, registerCall, forgetCall, pendingCalls } from "./review-store.js";
import { LimitStop, type Run } from "./runs.js";
import { reserveQuestion, withProjectLock } from "./project-storage.js";
import { S } from "./texts/index.js";
import type { UsageLog } from "./usage-log.js";

export type { Job } from "@ainalyxr/core";

/** The same minimal record for this process and for a concurrent host. */
function pendingCall(job: Job): ReviewState["pending"][number] {
  return { id: job.id, kind: job.kind, points: job.points ?? [], group: job.group ?? null,
    ...(job.challenge ? { challenge: job.challenge.n } : {}), ...(job.cycleId ? { cycleId: job.cycleId } : {}) };
}

/** What a running call has reported; never stored, gone when the call ends. */
interface Running { phase: Phase; queue: number; live: boolean; text: string; heard: number; lines: number | null; known: ReadonlySet<string>; keys: readonly string[] }

type Verify = () => Promise<void>;
type Send = (prompt: string, choice: Choice, outputTokens: number, verify: Verify, material?: MaterialKind[]) => Promise<ClientRun>;
type Work = (send: Send, job: Job) => Promise<void>;
interface Budget { run: Run; target: string; tokens: number }

/** All transient state of one job. Do not retain answer text or progress after completion. */
interface Active {
  readonly abort: AbortController;
  readonly lang: Lang;
  ended?: Promise<void>;
  progress?: Running;
  call?: { choice: Choice; answer: ClientRun | null };
  admitted?: Budget;
}

/** One opened project's jobs. The gate is shared by all projects, pending calls by data folder. */
export class ProjectJobs {
  readonly jobs = new Map<string, Job>();
  private readonly active = new Map<string, Active>();
  private static readonly pending = new Map<string, Set<Job>>();

  constructor(
    private readonly dataDir: string,
    private readonly connectors: Connectors,
    private readonly dispatch: ProjectDispatch,
    private readonly usage: UsageLog,
    private readonly runs: ProjectRuns,
    private readonly files: () => readonly FileEntry[],
    private readonly bindLanguageLocked: (lang: Lang, signal: AbortSignal) => Promise<void>,
  ) {}

  /** Reserve before reading history, including in another host. Never merge two questions. */
  async startFollowUp(target: string, prepare: () => Promise<Work>): Promise<Job> {
    const release = await reserveQuestion(this.dataDir, createHash("sha256").update(target).digest("hex"));
    try {
      const work = await prepare();
      return this.start("followup", target, async (send, job) => {
        try { await work(send, job); }
        finally { await release(); }
      });
    } catch (error) {
      await release();
      throw error;
    }
  }

  start(kind: Job["kind"], target: string, work: Work, budget?: Budget): Job {
    const current = [...this.jobs.values()].find((j) => j.status === "running" && j.kind === kind && j.target === target);
    if (current && kind === "followup") throw new Error(S().project.followUp.running);
    if (current?.cancelling) throw new Error(S().project.cancelling);
    if (current) return current;
    const job: Job = {
      id: randomUUID().replaceAll("-", "").slice(0, 12), kind, target, status: "running",
      startedAt: new Date().toISOString(), ...(budget ? { run: budget.run.id } : {}),
    };
    // Remember the prompt language now. Only an actual handover binds it (105).
    const active: Active = { abort: new AbortController(), lang: language() };
    this.jobs.set(job.id, job);
    this.active.set(job.id, active);
    const pending = ProjectJobs.pending.get(this.dataDir) ?? new Set<Job>();
    pending.add(job);
    ProjectJobs.pending.set(this.dataDir, pending);
    active.ended = this.execute(job, active, work, budget).finally(async () => {
      pending.delete(job);
      if (!pending.size) ProjectJobs.pending.delete(this.dataDir);
      delete job.cancelling;
      this.active.delete(job.id);
      await forgetCall(this.dataDir, job.id).catch(() => undefined);
    });
    return job;
  }

  /** A staged synthesis waits for all its groups, including the ones that did not succeed. */
  ended(job: Job): Promise<void> | undefined {
    return this.active.get(job.id)?.ended;
  }

  /** Null for an unknown job, false once the answer has been accepted or the job has ended. */
  cancel(id: string): boolean | null {
    const job = this.jobs.get(id);
    if (!job) return null;
    const active = this.active.get(id);
    if (job.status !== "running" || !active || active.call?.answer) return false;
    job.cancelling = true;
    active.abort.abort(new Cancelled());
    return true;
  }

  /** The jobs with what their calls have reported so far. */
  list(): Job[] {
    return [...this.jobs.values()].map((job) => {
      const now = job.status === "running" ? this.active.get(job.id)?.progress : undefined;
      if (!now) return job;
      const { phase, queue, live, text, lines } = now;
      const part = readPartial(text, now.known, now.keys);
      return { ...job, progress: { phase, queue, live, since: new Date(now.heard).toISOString(), chars: text.length, lines, ...part, line: part.line !== null && lines !== null && part.line <= lines ? part.line : null } };
    });
  }

  async pendingReview(entries: readonly ReviewEntry[], clean = false) {
    const finished = new Set(entries.map((e) => e.job));
    const pending = new Map((await pendingCalls(this.dataDir, clean)).filter((j) => !finished.has(j.id)).map((j) => [j.id, j]));
    for (const j of ProjectJobs.pending.get(this.dataDir) ?? []) {
      if (j.status === "running" && !finished.has(j.id)) {
        pending.set(j.id, pendingCall(j));
      }
    }
    return [...pending.values()];
  }

  private async execute(job: Job, active: Active, work: Work, budget?: Budget): Promise<void> {
    try {
      await work((prompt, choice, outputTokens, verify, material) => this.call(job, active, budget, prompt, choice, outputTokens, verify, material), job);
    } catch (error) {
      if (error instanceof LimitStop && budget) {
        job.sent = false;
        job.error = error.message;
        await this.runs.keep(budget.run);
        await this.incompleteCheck(job, "stopped");
        return;
      }
      if (active.abort.signal.aborted) {
        job.sent = !["vorbereiten", "wartet"].includes(active.progress?.phase ?? "vorbereiten");
        if (job.sent && active.call) await this.usage.count(job, active.call.choice, null, "abgebrochen");
        await this.settle(job, active, false);
        await this.incompleteCheck(job, "cancelled");
        return;
      }
      if (!active.call) job.sent = false;
      const reason = error instanceof Error ? error.message : String(error);
      const answer = active.call?.answer ?? null;
      if (active.call) await this.usage.count(job, active.call.choice, answer, answer ? "verworfen" : "ohneAntwort");
      await this.settle(job, active, false);
      job.error = reason + await this.keepDiscarded(job, reason, answer);
      await this.incompleteCheck(job, "failed");
      return;
    }
    if (active.call) await this.usage.count(job, active.call.choice, active.call.answer, "gespeichert");
    await this.settle(job, active, true);
    job.status = "done";
  }

  /** Only admitted calls count. Unknown consumption uses the estimate for the run limit alone. */
  private async settle(job: Job, active: Active, stored: boolean): Promise<void> {
    if (!active.admitted) return;
    const { run, target } = active.admitted;
    const answer = active.call?.answer;
    const used = answer ? answer.inputTokens + answer.outputTokens : job.sent === false ? 0 : null;
    run.settle(job.id, target, used, stored);
    await this.runs.keep(run);
  }

  private async call(job: Job, active: Active, budget: Budget | undefined, prompt: string, choice: Choice, outputTokens: number, verify: Verify,
    // Earlier AI text can contain excerpts of unknown provenance.
    material: readonly MaterialKind[] = MATERIALS): Promise<ClientRun> {
    const verifySharing = async () => {
      const journal = await readJournal(this.dataDir, new Set());
      if (journal.support.held(choice.provider, accessFor(this.connectors, choice.provider), material)) {
        throw new Error(S().project.sharingHeld);
      }
    };
    const signal = active.abort.signal;
    const recipient = this.dispatch.recipient(choice);
    await this.usage.prepare().catch(() => undefined);
    await registerCall(this.dataDir, pendingCall(job));
    const files = this.files();
    const now: Running = {
      phase: "vorbereiten", queue: 0, live: this.connectors.reportsText(choice), text: "", heard: Date.now(),
      lines: job.kind === "explain" ? files.find((f) => f.path === job.target)?.lines ?? null : null,
      // Taken now: the files may be read anew while the call runs.
      known: new Set(files.map((f) => f.path)),
      keys: ANSWER_KEYS[job.kind === "triage" || job.kind === "explain" || job.kind === "check" || job.kind === "followup" || job.kind === "challenge" ? job.kind : "overview"],
    };
    active.progress = now;
    const report: Report = (news) => {
      now.heard = Date.now();
      // "Handed over" may come late; it never takes back what the model already did.
      if (news && (news.phase !== "uebergeben" || now.phase === "vorbereiten")) now.phase = news.phase;
      if (news?.text !== undefined) now.text = news.text;
    };
    // Built and checked; it waits here for a free place, and until it has one nothing has left.
    const leave = await this.connectors.gate.enter(signal, (n) => {
      now.queue = n;
      now.phase = n > 0 ? "wartet" : "vorbereiten";
      now.heard = Date.now();
    });
    try {
      // The place may have been granted just before cancellation. Do not spend or send then.
      signal.throwIfAborted();
      // Recheck after the wait, before reserving tokens or recording a client call.
      await verify();
      confirmDispatch(recipient, this.dispatch.recipient(choice));
      signal.throwIfAborted();
      await verifySharing();
      signal.throwIfAborted();
      if (budget) {
        if (!budget.run.admit(job.id, budget.target, budget.tokens)) {
          throw new LimitStop(S().project.runStopped(budget.run.limit ?? 0));
        }
        active.admitted = budget;
      }
      // All clients reach this point after preparation. Keep the final check and
      // the first language publication together, never hold the lock during a call.
      const beforePrompt = async () => {
        signal.throwIfAborted();
        await withProjectLock(this.dataDir, async () => {
          signal.throwIfAborted();
          await verify();
          confirmDispatch(recipient, this.dispatch.recipient(choice));
          // A broken journal cannot establish whether a handover is restricted.
          await verifySharing();
          await this.bindLanguageLocked(active.lang, signal);
        });
        signal.throwIfAborted();
        active.call = { choice, answer: null };
      };
      const result = await this.connectors.run(prompt, choice, outputTokens, report, signal, beforePrompt);
      // After this boundary the whole answer is checked, stored or discarded.
      signal.throwIfAborted();
      if (active.call) active.call.answer = result;
      report({ phase: "pruefen" });
      return result;
    } finally {
      leave();
    }
  }

  /** No content from an incomplete or discarded answer enters the review. */
  private async incompleteCheck(job: Job, outcome: "cancelled" | "failed" | "stopped"): Promise<void> {
    if (job.kind === "check" || job.kind === "challenge") {
      try {
        await recordIncomplete(this.dataDir, job, outcome);
      } catch {
        job.error = [job.error, S().project.outcomeMissing].filter(Boolean).join(" ");
        job.status = "failed";
        return;
      }
    }
    job.status = outcome;
  }

  /**
   * An answer that came back and was then discarded is laid down as it came (decision 57),
   * so that why it was discarded can be seen afterwards. It lies in ainalyxr's folder of the project
   * under "verworfen", goes along in an export and is deleted with the folder. ainalyxr never reads
   * it back: no result, prompt or display is built from it. Returns the sentence the failure gets.
   */
  private async keepDiscarded(job: Job, reason: string, answer: ClientRun | null): Promise<string> {
    if (!answer) return "";
    const name = `verworfen/${new Date().toISOString().replace(/[:.]/g, "-")}-${job.kind}-${createHash("sha256").update(job.target).digest("hex").slice(0, 8)}.json`;
    const kept = {
      hinweis: S().project.discardedNote, art: job.kind, ziel: job.target, gestartet: job.startedAt, verworfen: new Date().toISOString(), grund: reason,
      modell: answer.model, eingabeTokens: answer.inputTokens, ausgabeTokens: answer.outputTokens, sekunden: answer.seconds, antwort: answer.text,
    };
    try {
      await mkdir(join(this.dataDir, "verworfen"), { recursive: true });
      await writeFile(join(this.dataDir, name), JSON.stringify(kept, null, 1), "utf8");
      return S().project.discardedKept(join(this.dataDir, name));
    } catch {
      return S().project.discardedNotKept;
    }
  }
}
