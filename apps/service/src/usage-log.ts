import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import type { Choice } from "@ainalyxr/core";
import type { ClientRun } from "./client.js";
import { partFile, type StoredExplanation, type StoredFixes, type StoredOverview, type StoredPlan, type StoredRun } from "./model-results.js";
import { publish, storedResult, withProjectLock } from "./project-storage.js";
import { readJournal } from "./review-store.js";
import { readUsage, usageTotals, type StoredUsage, type UsageEntry, type UsageOutcome, type UsageTotals } from "./usage.js";

/** One log per data folder, including calls still finishing after a project switch (decision 59). */
export class UsageLog {
  private readonly path: string;

  constructor(private readonly dataDir: string, private readonly root: string, private readonly partNames: () => Promise<string[]>) {
    this.path = join(dataDir, "verbrauch.json");
  }

  private async read() {
    return readUsage(await readFile(this.path, "utf8").then((t) => JSON.parse(t) as unknown).catch(() => null));
  }

  /** Backfill before storing the first answer. Another host may have done so while we waited. */
  async prepare(): Promise<StoredUsage> {
    return await this.read() ?? this.update();
  }

  async totals(): Promise<UsageTotals> {
    return usageTotals(await this.prepare().catch(() => null));
  }

  /** Count only reported consumption. A failed write must never discard an otherwise valid result. */
  async count(job: { kind: string; target: string }, choice: Choice, run: ClientRun | null, outcome: UsageOutcome): Promise<void> {
    const entry: UsageEntry = {
      at: new Date().toISOString(), kind: job.kind, target: job.target,
      provider: choice.provider, model: run?.model || choice.model, effort: choice.effort,
      inputTokens: run?.inputTokens ?? null, outputTokens: run?.outputTokens ?? null, seconds: run?.seconds ?? null, outcome, source: "aufruf",
    };
    await this.update(entry).catch(() => undefined);
  }

  private update(entry?: UsageEntry): Promise<StoredUsage> {
    return withProjectLock(this.dataDir, async () => {
      const before = await this.read();
      const usage = before ?? { since: new Date().toISOString(), backfilled: true, entries: await this.backfilledUsage() };
      if (entry) usage.entries.push(entry);
      if (entry || !before) await publish(this.path, JSON.stringify(usage, null, 1));
      return usage;
    });
  }

  /**
   * The runs of the results stored before calls were counted one by one: the plan, every part
   * (also of an earlier plan), the overview, comments, answers about check points and work
   * instructions. What was replaced, discarded or cancelled then is not among them.
   */
  private async backfilledUsage(): Promise<UsageEntry[]> {
    const stored = <T>(name: string) => storedResult<T>(this.dataDir, name);
    const out: UsageEntry[] = [];
    const seen = new Set<string>();
    const add = (kind: string, target: string, run: unknown) => {
      if (typeof run !== "object" || run === null) return;
      const r = run as Partial<StoredRun>;
      if (typeof r.at !== "string" || seen.has(r.at)) return;
      seen.add(r.at);
      const known = typeof r.inputTokens === "number" && typeof r.outputTokens === "number";
      out.push({
        at: r.at, kind, target, provider: r.requested?.provider ?? null, model: r.model || r.requested?.model || null, effort: r.requested?.effort ?? null,
        inputTokens: known ? r.inputTokens ?? null : null, outputTokens: known ? r.outputTokens ?? null : null, seconds: typeof r.seconds === "number" ? r.seconds : null,
        outcome: "gespeichert", source: "nachgetragen",
      });
    };
    const plan = await stored<StoredPlan>("plan.json");
    if (plan) add("triage", this.root, plan.run);
    const names = new Map<string, string>();
    try { for (const name of await this.partNames()) names.set(partFile(name).slice("parts/".length), name); } catch { /* no plan to name the parts by */ }
    for (const name of (await readdir(join(this.dataDir, "parts")).catch(() => [] as string[])).sort()) {
      add("part", names.get(name) ?? "", (await stored<StoredOverview>(`parts/${name}`))?.run);
    }
    const overview = await stored<StoredOverview>("overview.json");
    if (overview) add(overview.from ? "synthesis" : "overview", this.root, overview.run);
    // The summaries of groups of the last summary in stages (section 62); earlier runs removed theirs.
    for (const name of (await readdir(join(this.dataDir, "zusammenfassung")).catch(() => [] as string[])).sort()) {
      const m = /^stufe-(\d+)-gruppe-(\d+)-von-(\d+)\.json$/.exec(name);
      if (m) add("synthesis", `#${m[1]}/${m[2]}/${m[3]}`, (await stored<StoredOverview>(`zusammenfassung/${name}`))?.run);
    }
    for (const name of (await readdir(join(this.dataDir, "files")).catch(() => [] as string[])).sort()) {
      const e = await stored<StoredExplanation>(`files/${name}`);
      if (e) add("explain", e.path, e.run);
    }
    const review = await readJournal(this.dataDir).then((j) => j.current, () => null);
    for (const [id, a] of Object.entries(review?.answers ?? {})) add("check", [id, ...(a.with ?? [])].join(", "), a.run);
    const fixes = await stored<StoredFixes>("fixes.json");
    if (fixes) add("fix", this.root, fixes.run);
    return out.sort((a, b) => a.at.localeCompare(b.at));
  }
}
