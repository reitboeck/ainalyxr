import { CLAUDE_MODELS, readCodexQuota, UNKNOWN_LIMITS, type Choice, type ModelInfo } from "@ainalyxr/core";
import { Gate } from "./gate.js";
import { orCancelled } from "./programs.js";
import { runClient, type ClientOptions, type ClientRun, type Report } from "./client.js";
import type { QuotaStore } from "./quota.js";
import { codexModels, codexRateLimits, runCodex, type CodexOptions } from "./codex.js";
import { lmStudioModels, runLmStudio, type LmStudioOptions } from "./lmstudio.js";
import { S } from "./texts/index.js";

/**
 * Where calls can go. Which models there are is read from Codex and LM Studio themselves and
 * kept until the user looks again; a provider that is not there offers none. Nothing is ever
 * redirected: a choice whose provider is gone is refused, not replaced.
 */
export interface Targets { readonly client: ClientOptions; readonly codex?: CodexOptions | null; readonly lmstudio?: LmStudioOptions | null }

/** The same targets, with everything they start ending on the signal. */
export function withSignal(targets: Targets, signal: AbortSignal | undefined): Targets {
  if (!signal) return targets;
  const { client, codex, lmstudio } = targets;
  return { client: { ...client, signal }, codex: codex ? { ...codex, signal } : null, lmstudio: lmstudio ? { ...lmstudio, signal } : null };
}

export class Connectors {
  /** The one queue of calls to a model, shared by every project of the service (section 56). */
  readonly gate = new Gate();
  private found: Promise<ModelInfo[]> | null = null;
  private known: ModelInfo[] = [];
  private lastLocal: Promise<unknown> = Promise.resolve();

  constructor(readonly targets: Targets, readonly quota: QuotaStore | null = null) {}

  /** Read once; `again` asks the providers anew. */
  async ready(again = false, signal?: AbortSignal): Promise<void> {
    // "Neu suchen" also asks Codex for the allowance; that never holds the search up or fails it.
    if (again) void this.askCodexQuota();
    if (again || this.found === null) {
      const before = this.found;
      const now = this.look(signal);
      this.found = now;
      // A search that was cancelled found nothing out: what was known before stays.
      now.catch(() => { if (this.found === now) this.found = before; });
    }
    this.known = await this.found;
  }

  private async look(signal?: AbortSignal): Promise<ModelInfo[]> {
    const { codex, lmstudio } = withSignal(this.targets, signal);
    const [fromCodex, fromLmStudio] = await Promise.all([
      codex ? codexModels(codex).catch(() => []) : [],
      lmstudio ? lmStudioModels(lmstudio).then((all) => all.map((m) => m.info), () => []) : [],
    ]);
    signal?.throwIfAborted();
    return [...fromCodex, ...fromLmStudio];
  }

  /** The allowance as Codex's app server says it; only when Codex is set up. Never throws. */
  async askCodexQuota(): Promise<void> {
    const codex = this.targets.codex;
    if (!codex || !this.quota) return;
    const quota = await codexRateLimits(withoutSignal(codex)).then((r) => readCodexQuota(r, new Date().toISOString()), () => null);
    if (quota) this.quota.note(quota, "codex");
  }

  models(): ModelInfo[] {
    const own = this.targets.client.model;
    const set: ModelInfo[] = CLAUDE_MODELS.some((m) => m.id === own) ? []
      : [{ provider: "claude", id: own, label: own, limits: UNKNOWN_LIMITS, efforts: CLAUDE_MODELS[0]?.efforts ?? [] }];
    return [...CLAUDE_MODELS, ...set, ...this.known];
  }

  /** Only `claude` says something while it answers; the others are called as before. */
  reportsText(choice: Choice): boolean {
    return choice.provider === "claude";
  }

  run(prompt: string, choice: Choice, outputTokens: number, report: Report = () => undefined, signal?: AbortSignal, beforePrompt?: () => Promise<void>): Promise<ClientRun> {
    const { client, codex, lmstudio } = withSignal(this.targets, signal);
    if (choice.provider === "claude") return runClient(prompt, { ...client, model: choice.model, effort: choice.effort }, report, (quota) => this.quota?.note(quota), beforePrompt);
    // After every Codex call, ended or not, the allowance is asked anew (section 61).
    if (choice.provider === "codex" && codex) return runCodex(prompt, choice, codex, report, beforePrompt).finally(() => void this.askCodexQuota());
    if (choice.provider === "lmstudio" && lmstudio) {
      // One after the other: several parts at once would load the model several times.
      let turn = false;
      const next = this.lastLocal.then(() => {
        signal?.throwIfAborted();
        turn = true;
        return runLmStudio(prompt, choice, outputTokens, lmstudio, report, beforePrompt);
      });
      this.lastLocal = next.catch(() => undefined);
      // One that still waits ends at once; its turn then passes without a call.
      const waiting = new AbortController();
      const leave = () => { if (!turn) waiting.abort(signal?.reason); };
      signal?.addEventListener("abort", leave, { once: true });
      return orCancelled(next, waiting.signal).finally(() => signal?.removeEventListener("abort", leave));
    }
    return Promise.reject(new Error(S().connectors.notSetUp));
  }
}

/** A question of ainalyxr's own outlives the call or search that set a signal. */
function withoutSignal(options: CodexOptions): CodexOptions {
  const { signal: _signal, ...rest } = options;
  return rest;
}
