import type { Choice } from "./models.js";

/**
 * A run is everything one confirmation starts (decision 89): the descriptions of several parts, a
 * summary in stages, or a question about check points in groups of source files (decision 90). A limit caps the tokens of a run. It replaces no confirmation:
 * the question before the call is asked as before, and the limit is set in it.
 */

/** The largest limit that is taken; a larger number is refused, not cut. */
export const RUN_LIMIT_MAX = 1_000_000_000;

/** What a run consists of; a stage of a summary is not resumed, it is started anew. */
export type RunKind = "part" | "synthesis" | "check";
export const RUN_KINDS: readonly RunKind[] = ["part", "synthesis", "check"];

/**
 * A limit as the user gave it: a whole number of tokens from 1 to RUN_LIMIT_MAX, or null for none.
 * Anything else is undefined, and the caller refuses it.
 */
export function readRunLimit(value: unknown): number | null | undefined {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= RUN_LIMIT_MAX) return value;
  return undefined;
}

/**
 * Tokens a run has spent: as the provider reported them, and, for calls that left and brought
 * no report (cancelled after sending, or no answer), their estimate. The two stay apart, so that
 * an estimate is never shown as a measurement.
 */
export interface RunSpent { readonly reported: number; readonly estimated: number }

/**
 * Whether the next call of a run may leave: what is spent, plus the estimate of every call of the
 * run still under way, plus the estimate of this one, stays within the limit. Without a limit
 * every call may go. A call already sent is never stopped by this.
 */
export function mayGo(limit: number | null, spent: RunSpent, underWay: number, next: number): boolean {
  return limit === null || spent.reported + spent.estimated + underWay + next <= limit;
}

/** A run that was stopped at its limit, as it lies in `laeufe.json` in the project's data folder. */
export interface HeldRun {
  readonly id: string;
  readonly kind: RunKind;
  /** When the limit stopped it. */
  readonly at: string;
  readonly limit: number;
  /** Every target the run was confirmed for: part names, the groups of a summary, or groups of source files. */
  readonly targets: readonly string[];
  /** Targets whose call was stored. */
  readonly done: readonly string[];
  /** Targets the limit kept back; nothing of them was sent. */
  readonly stopped: readonly string[];
  readonly spent: RunSpent;
  /** What the run was confirmed for: the state of the files, the model and the prompt. */
  readonly basis: string;
  /** Digest of the effective input, absent from older runs. */
  readonly material?: string;
  readonly choice: Choice;
  readonly lang: string;
  readonly promptVersion: string;
  /** For a run about check points: the points asked in every group of it (decision 90). */
  readonly points?: readonly string[];
}

const isText = (v: unknown): v is string => typeof v === "string";
const isTexts = (v: unknown): v is string[] => Array.isArray(v) && v.every(isText);
const isCount = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

/**
 * Reads `laeufe.json`. Null means it cannot be read; the caller says so and never takes it as
 * empty. Each entry is read whole or the file is refused whole.
 */
export function readHeldRuns(raw: unknown): HeldRun[] | null {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return null;
  const list = (raw as { angehalten?: unknown }).angehalten;
  if (!Array.isArray(list)) return null;
  const out: HeldRun[] = [];
  for (const e of list) {
    if (e === null || typeof e !== "object") return null;
    const r = e as Record<string, unknown>;
    const spent = r["spent"] as Record<string, unknown> | null | undefined;
    const choice = r["choice"] as Record<string, unknown> | null | undefined;
    if (!isText(r["id"]) || !RUN_KINDS.includes(r["kind"] as RunKind) || !isText(r["at"]) || readRunLimit(r["limit"]) == null
      || !isTexts(r["targets"]) || !isTexts(r["done"]) || !isTexts(r["stopped"]) || !spent || !isCount(spent["reported"]) || !isCount(spent["estimated"])
      || (r["material"] !== undefined && !isText(r["material"])) || !isText(r["basis"]) || !choice || !isText(choice["provider"]) || !isText(choice["model"]) || !(choice["effort"] === null || isText(choice["effort"]))
      || !isText(r["lang"]) || !isText(r["promptVersion"]) || (r["points"] !== undefined && !isTexts(r["points"]))) return null;
    out.push(r as unknown as HeldRun);
  }
  return out;
}

/** What has changed since a held run was confirmed; resuming needs all three the same. */
export type RunChange = "stand" | "modell" | "prompt" | "material" | "unbelegt";

export function runChanges(run: Pick<HeldRun, "basis" | "choice" | "lang" | "promptVersion">, now: { basis: string; choice: Choice; lang: string; promptVersion: string }): RunChange[] {
  const out: RunChange[] = [];
  if (run.basis !== now.basis) out.push("stand");
  if (run.choice.provider !== now.choice.provider || run.choice.model !== now.choice.model || run.choice.effort !== now.choice.effort) out.push("modell");
  if (run.lang !== now.lang || run.promptVersion !== now.promptVersion) out.push("prompt");
  return out;
}
