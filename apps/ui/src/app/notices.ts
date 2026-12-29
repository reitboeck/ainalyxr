import type { Job, Summary } from "./api.js";
import { T } from "./i18n/index.js";

/** What the banner shows. `job` names the call a failure belongs to; null for anything else. */
export interface Notice {
  text: string; job: string | null;
  /** The calls this one reports as cancelled. */ cancelled?: readonly Job[];
  /** The calls the limit of their run kept back (decision 89). */ stopped?: readonly Job[];
}

const key = (job: Job) => `${job.root ?? ""} ${job.kind} ${job.target}`;

/** Every call the service names, with where it belongs when that is not the project shown. */
export function allJobs(state: Pick<Summary, "jobs" | "elsewhere">): Job[] {
  return [...state.jobs, ...state.elsewhere.map(({ root, job }) => ({ ...job, root }))];
}

/** A successful start must remain visible to the poller even if the next summary
 * conflicts. A late start response cannot roll back a job already observed. */
export function includeStarted(jobs: readonly Job[], started: Job | Job[]): Job[] {
  const known = new Set(jobs.map((job) => job.id));
  const batch = Array.isArray(started) ? started : [started];
  return [...jobs, ...batch.filter((job) => !known.has(job.id))];
}

export function jobLabel(job: Job): string {
  // The type makes sure every kind has a label; the kinds themselves stay as the service names them.
  const labels: Readonly<Record<Job["kind"], (target: string) => string>> = T().progress.jobs;
  return labels[job.kind](job.target) + (job.root === undefined ? "" : T().progress.from(job.root));
}

/** Names the call and its start, so an old failure is not read as the answer to the latest click. */
export function failureText(job: Job): string {
  const at = new Date(job.startedAt).toLocaleTimeString(T().common.locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return T().progress.failure(jobLabel(job), at, job.error ?? null);
}

/** Says what is lost and what is not known; a cancelled call may have consumed budget. */
export function cancelledText(jobs: readonly Job[]): string {
  const unsent = jobs.filter((j) => j.sent === false).map(jobLabel);
  const sent = jobs.filter((j) => j.sent !== false).map(jobLabel);
  return [
    ...(sent.length > 0 ? [T().progress.cancelledSent(sent.join(", "))] : []),
    ...(unsent.length > 0 ? [T().progress.cancelledUnsent(unsent.join(", "))] : []),
  ].join(" ");
}

/** Names the calls the limit of their run kept back; none of them was sent (decision 89). */
export function stoppedText(jobs: readonly Job[]): string {
  return T().runs.stoppedNotice(jobs.map(jobLabel).join(", "));
}

/**
 * What the page reports, as a list: every failure stands on its own, so that none goes
 * unsaid when several calls fail at once (decision 16). A newer failure of the
 * same call replaces its older one; cancelled calls share one entry; a later success of a
 * call removes what was said about it. Closing an entry is the user's.
 */
export function nextNotices(current: readonly Notice[], finished: readonly Job[]): Notice[] {
  let notices = [...current];
  for (const job of finished) {
    const k = key(job);
    if (job.historyOnly) {
      notices = [...notices.filter((n) => n.job !== k), { text: T().status.lateNotice(jobLabel(job)), job: k }];
    } else if (job.status === "failed") {
      notices = [...notices.filter((n) => n.job !== k || n.cancelled), { text: failureText(job), job: k }];
    } else if (job.status === "cancelled") {
      const group = notices.find((n) => n.cancelled);
      const cancelled = [...(group?.cancelled ?? []).filter((j) => key(j) !== k), job];
      const entry = { text: cancelledText(cancelled), job: null, cancelled };
      notices = group ? notices.map((n) => (n === group ? entry : n)) : [...notices, entry];
    } else if (job.status === "stopped") {
      // Kept back by the limit of its run: one entry for all of them, nothing was sent.
      const group = notices.find((n) => n.stopped);
      const stopped = [...(group?.stopped ?? []).filter((j) => key(j) !== k), job];
      const entry = { text: stoppedText(stopped), job: null, stopped };
      notices = group ? notices.map((n) => (n === group ? entry : n)) : [...notices, entry];
    } else {
      notices = notices.flatMap((n): Notice[] => {
        if (n.cancelled) {
          const rest = n.cancelled.filter((j) => key(j) !== k);
          if (rest.length === n.cancelled.length) return [n];
          return rest.length === 0 ? [] : [{ text: cancelledText(rest), job: null, cancelled: rest }];
        }
        if (n.stopped) {
          const rest = n.stopped.filter((j) => key(j) !== k);
          if (rest.length === n.stopped.length) return [n];
          return rest.length === 0 ? [] : [{ text: stoppedText(rest), job: null, stopped: rest }];
        }
        return n.job === k ? [] : [n];
      });
    }
  }
  return notices;
}

/** A message that belongs to no call, such as a refused click. The same text is not listed twice. */
export function withMessage(current: readonly Notice[], text: string): Notice[] {
  return [...current.filter((n) => n.job !== null || n.cancelled || n.text !== text), { text, job: null }];
}

/** Remembers which job states the page has already handled. */
export class JobWatch {
  private readonly seen = new Map<string, Job["status"]>();

  /** What had ended before the page was loaded is history and is not reported again. */
  begin(jobs: readonly Job[]): void {
    this.seen.clear();
    for (const job of jobs) this.seen.set(job.id, job.status);
  }

  /** True while something runs or ended unnoticed, e.g. a client that could not be started. */
  pending(jobs: readonly Job[]): boolean {
    return jobs.some((job) => job.status === "running" || this.seen.get(job.id) !== job.status);
  }

  /** Whether `observe` would find something. */
  ended(jobs: readonly Job[]): boolean {
    return jobs.some((job) => job.status !== "running" && this.seen.get(job.id) !== job.status);
  }

  /** The jobs that ended since the last look, in the order they were started. */
  observe(jobs: readonly Job[]): Job[] {
    const finished = jobs.filter((job) => job.status !== "running" && this.seen.get(job.id) !== job.status);
    for (const job of jobs) this.seen.set(job.id, job.status);
    return finished;
  }
}
