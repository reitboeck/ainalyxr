/** Public call data for both hosts. Type imports only, never prompts or connector handles. */
import type { Lang } from "./i18n.js";
import type { Choice } from "./models.js";
import type { Phase } from "./progress.js";
import type { HeldRun, RunChange, RunKind } from "./runs.js";
import type { PromptKey } from "./templates.js";
import type { SecretHit } from "./types.js";

export type { Estimate, SecretHit } from "./types.js";
export type { Choice, Provider } from "./models.js";
export type { Fit, InputMaterial } from "./estimate.js";
export type { RunKind, RunChange } from "./runs.js";
export type { PromptKey, PromptTemplate } from "./templates.js";

export interface Job {
  id: string;
  kind: PromptKey;
  challenge?: { finding: string; n: number; point: string };
  target: string;
  /** The run it belongs to, where one confirmation started several calls (decision 89). */
  run?: string;
  cycleId?: string;
  /** For a question about check points: the points asked. */
  points?: string[];
  /** For a question about check points in groups: the group of source files it asks about (decision 90). */
  group?: string;
  /** `stopped`: the limit of its run kept it back; nothing was sent (decision 89). */
  status: "running" | "done" | "failed" | "cancelled" | "stopped";
  /** The user has cancelled it and it has not ended yet. */
  cancelling?: boolean;
  /** The answer was recorded but could not become the current result. */
  historyOnly?: true;
  /** Set when it was cancelled: whether anything had been handed over by then. */
  sent?: boolean;
  error?: string;
  startedAt: string;
  /** While it runs. `live`: the provider says something before its answer is complete. */
  progress?: Progress;
}

/** What a running call has reported; text of the model appears in it only as counts and known names. */
export interface Progress {
  phase: Phase;
  /** While it waits for a free place (section 56): its place in the queue, 1 = next; else 0. */
  queue: number;
  /** The provider reports while it answers. */
  live: boolean;
  /** Last sign of life. */
  since: string;
  chars: number; key: string | null; files: number; lastFile: string | null; line: number | null; lines: number | null;
}

export interface JobList {
  root: string;
  jobs: Job[];
  elsewhere: { root: string; job: Job }[];
}

/** A run offered for resumption. The project computes what is still outstanding. */
export interface HeldRunView extends Pick<HeldRun, "id" | "kind" | "at" | "limit" | "done" | "stopped" | "spent" | "choice"> {
  targets: number;
  rest: string[];
  changes: RunChange[];
  resumable: boolean;
  points: readonly string[];
}

export interface RunRequest {
  token: string;
  kind: RunKind;
  targets: readonly string[];
  limit: number | null;
  choice: Choice;
  points?: readonly string[];
  resume?: string;
}

export interface ProjectCalls extends Pick<JobList, "root" | "jobs"> {
  dispatch: Record<RunKind | "overview", string>;
  runs: { unreadable: boolean; held: HeldRunView[] };
  usage: UsageTotals;
}

export interface HostContext extends Pick<JobList, "elsewhere"> {
  lang: { shown: Lang; bound: Lang | null };
}

export interface StoredRun {
  model: string; inputTokens: number; outputTokens: number; seconds: number; at: string; requested?: Choice;
  /** The language of the prompt and so of the answer's free text; missing in results stored before languages existed, which are German. */
  lang?: Lang;
  /** Places the user released for this call although they look like secrets. Never the matched text. */
  released?: readonly SecretHit[];
  /** The version of the prompt's fixed text (`promptVersion`); missing in results stored before it was recorded. */
  promptVersion?: string;
}

/** A call whose result ainalyxr keeps, with the files it carried against the project as it is now. */
export interface ReportCall {
  prompt: PromptKey; what: string; run: StoredRun; state: string | null;
  /** Triage compares the excerpts sent. Older plans have no list of excerpts. */
  files: { path: string; sha256: string; now: "gleich" | "geändert" | "fehlt" }[] | null;
  status: string;
  /** Whether the prompt's fixed text today is the one of `run.promptVersion`; "unbekannt" for results stored before it was recorded. */
  promptNow: "gleich" | "geändert" | "unbekannt";
}
/**
 * `gespeichert`: the answer was taken over. `verworfen`: it came and was discarded.
 * `ohneAntwort`: the call failed before an answer came. `abgebrochen`: cancelled after it was handed over.
 */
export type UsageOutcome = "gespeichert" | "verworfen" | "ohneAntwort" | "abgebrochen";

export interface UsageLine { provider: string | null; model: string | null; calls: number; inputTokens: number; outputTokens: number; unknown: number }

export interface UsageTotals {
  since: string | null;
  backfilled: number;
  calls: number;
  inputTokens: number;
  outputTokens: number;
  /** Calls whose consumption is not known: none was reported, or it was cancelled. */
  unknown: number;
  byModel: UsageLine[];
  byOutcome: Record<UsageOutcome, number>;
}
