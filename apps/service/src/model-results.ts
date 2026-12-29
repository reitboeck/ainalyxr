import { createHash } from "node:crypto";
import type { Choice, Contradiction, FixAnswer, FollowUpView, Lang, PromptKey, SecretHit, StoredRun } from "@ainalyxr/core";
import type { ClientRun } from "./client.js";
import { promptVersion } from "./prompt-version.js";

export type { StoredRun } from "@ainalyxr/core";

/**
 * Work instructions for the contradictions of an overview, as a model wrote them. Bound to the
 * overview they were asked for (its run's time) and to the files that went along, by hash; when
 * either has changed they are stale, shown as such and never carried over.
 */
export interface StoredFixes {
  overviewAt: string;
  /** Earlier answers lack the fingerprint of the guidance and selection note actually sent. */
  guidanceKey?: string;
  overviewKey?: string;
  state: string;
  /** The contradictions asked about, as data, in the order of their ids W1, W2, … */
  items: Contradiction[];
  /** Contradictions there were beyond the limit of one call; they were not asked about. */
  notSent: number;
  files: Record<string, string>;
  answer: FixAnswer;
  run: StoredRun;
}

export interface StoredOverview {
  answer: unknown;
  locations: Record<string, number>;
  missing: string[];
  run: StoredRun;
  state: string;
  /** Hash of every file that was in the prompt; a changed hash makes the result stale. */
  files: Record<string, string>;
  /** Names of the parts a summary was built from; absent for a single call. */
  from?: string[];
  /** Keys of a summary's locations that stand in none of the answers to the parts (`locationsNotFromParts`). */
  notFromParts?: string[];
  /** A summary in stages (decision 62): per stage, the parts each group covered. */
  stages?: string[][][];
}

export interface StoredPlan { answer: unknown; run: StoredRun; state: string; context?: string; excerpts?: Record<string, string>; omittedBuilds?: string[]; deferred?: boolean }
export interface StoredExplanation { path: string; sha256: string; context?: string; answer: unknown; run: StoredRun }

/** A failed read must remain visible alongside either kind of follow-up. */
export interface FollowUps { items: FollowUpView[]; error: string | null }

export function recordRun(result: ClientRun, requested: Choice, released: readonly SecretHit[], lang: Lang, prompt: PromptKey): StoredRun {
  return {
    model: result.model, inputTokens: result.inputTokens, outputTokens: result.outputTokens, seconds: result.seconds, at: new Date().toISOString(), requested, lang,
    promptVersion: promptVersion(prompt, lang),
    ...(released.length > 0 ? { released } : {}),
  };
}

export function partFile(name: string): string {
  return `parts/${createHash("sha256").update(name, "utf8").digest("hex").slice(0, 24)}.json`;
}
