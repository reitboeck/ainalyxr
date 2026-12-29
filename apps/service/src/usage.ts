/**
 * What a project's calls to a model consumed, call by call (decision 59). Kept in
 * ainalyxr's folder of the project as "verbrauch.json"; it goes along in an export and is deleted
 * with the folder. Tokens are counted as the client reported them; ainalyxr never estimates a
 * call's consumption after the fact, so a call whose consumption is not known says so.
 */

import type { UsageLine, UsageOutcome, UsageTotals } from "@ainalyxr/core";
export type { UsageLine, UsageOutcome, UsageTotals } from "@ainalyxr/core";

export interface UsageEntry {
  at: string;
  kind: string;
  target: string;
  provider: string | null;
  model: string | null;
  effort: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  seconds: number | null;
  outcome: UsageOutcome;
  /** `nachgetragen`: taken from a result stored before calls were counted one by one. */
  source: "aufruf" | "nachgetragen";
}

export interface StoredUsage {
  /** When counting call by call began for this project. */
  since: string;
  /** Results stored before `since` were taken over once; replaced, discarded or cancelled calls of that time are missing. */
  backfilled: boolean;
  entries: UsageEntry[];
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);
const str = (v: unknown): string | null => (typeof v === "string" && v !== "" ? v : null);

/** Reads the stored file defensively; an unreadable entry is dropped, never guessed. */
export function readUsage(value: unknown): StoredUsage | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  const since = str(v["since"]);
  if (!since || !Array.isArray(v["entries"])) return null;
  const outcomes: UsageOutcome[] = ["gespeichert", "verworfen", "ohneAntwort", "abgebrochen"];
  const entries = v["entries"].flatMap((e): UsageEntry[] => {
    if (typeof e !== "object" || e === null) return [];
    const r = e as Record<string, unknown>;
    const outcome = outcomes.find((o) => o === r["outcome"]);
    if (!str(r["at"]) || !str(r["kind"]) || !outcome) return [];
    return [{
      at: String(r["at"]), kind: String(r["kind"]), target: typeof r["target"] === "string" ? r["target"] : "",
      provider: str(r["provider"]), model: str(r["model"]), effort: str(r["effort"]),
      inputTokens: num(r["inputTokens"]), outputTokens: num(r["outputTokens"]), seconds: num(r["seconds"]),
      outcome, source: r["source"] === "nachgetragen" ? "nachgetragen" : "aufruf",
    }];
  });
  return { since, backfilled: v["backfilled"] === true, entries };
}

export function usageTotals(usage: StoredUsage | null): UsageTotals {
  const entries = usage?.entries ?? [];
  const known = (e: UsageEntry) => e.inputTokens !== null && e.outputTokens !== null;
  const lines = new Map<string, UsageLine>();
  for (const e of entries) {
    const key = JSON.stringify([e.provider, e.model]);
    const line = lines.get(key) ?? { provider: e.provider, model: e.model, calls: 0, inputTokens: 0, outputTokens: 0, unknown: 0 };
    line.calls += 1;
    if (known(e)) { line.inputTokens += e.inputTokens ?? 0; line.outputTokens += e.outputTokens ?? 0; } else line.unknown += 1;
    lines.set(key, line);
  }
  const byOutcome: Record<UsageOutcome, number> = { gespeichert: 0, verworfen: 0, ohneAntwort: 0, abgebrochen: 0 };
  for (const e of entries) byOutcome[e.outcome] += 1;
  return {
    since: usage?.since ?? null,
    backfilled: entries.filter((e) => e.source === "nachgetragen").length,
    calls: entries.length,
    inputTokens: entries.filter(known).reduce((n, e) => n + (e.inputTokens ?? 0), 0),
    outputTokens: entries.filter(known).reduce((n, e) => n + (e.outputTokens ?? 0), 0),
    unknown: entries.filter((e) => !known(e)).length,
    byModel: [...lines.values()].sort((a, b) => b.inputTokens + b.outputTokens - (a.inputTokens + a.outputTokens) || String(a.model).localeCompare(String(b.model))),
    byOutcome,
  };
}
