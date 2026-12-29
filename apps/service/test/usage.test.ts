import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Connectors } from "../src/connectors.js";
import { Project, type Job } from "../src/project.js";
import { readUsage, usageTotals } from "../src/usage.js";

const standIn = () => new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
const ended = async (job: Job) => { for (let i = 0; i < 400 && job.status === "running"; i++) await new Promise((r) => setTimeout(r, 25)); return job; };

let base = "";
let root = "";
let data = "";
beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "ainalyxr-usage-"));
  root = join(base, "project");
  data = join(base, "data");
  await mkdir(join(root, "src/a"), { recursive: true });
  await writeFile(join(root, "src/a/A.java"), "class A {}\n");
  await writeFile(join(root, "README.md"), "# Test\n");
});
afterEach(async () => { await rm(base, { recursive: true, force: true }); });

const opened = async (connectors: Connectors) => {
  const project = await Project.open(root, connectors, { AINALYXR_DATA: data });
  await project.setThreat("ki-fehler");
  await project.setEnvironment({ kind: "unknown" });
  return project;
};
const file = async () => {
  const [id] = await readdir(join(data, "projects"));
  return join(data, "projects", id ?? "", "verbrauch.json");
};

describe("what a project's calls consumed (section 59)", () => {
  it("counts each call as the client reported it, and a call without an answer as unknown", async () => {
    const connectors = standIn();
    const project = await opened(connectors);
    expect((await ended(project.startTriage())).status).toBe("done");
    const first = await project.usage();
    expect([first.calls, first.backfilled, first.unknown, first.byOutcome.gespeichert]).toEqual([1, 0, 0, 1]);
    expect(first.inputTokens).toBeGreaterThan(0);
    connectors.run = async (...args) => {
      await args[5]?.();
      throw new Error("Der Anbieter antwortet nicht.");
    };
    await ended(project.startTriage());
    const after = await project.usage();
    expect([after.calls, after.unknown, after.byOutcome.ohneAntwort, after.inputTokens]).toEqual([2, 1, 1, first.inputTokens]);
    const stored = readUsage(JSON.parse(await readFile(await file(), "utf8")));
    expect(stored?.entries.map((e) => [e.kind, e.outcome, e.source])).toEqual([["triage", "gespeichert", "aufruf"], ["triage", "ohneAntwort", "aufruf"]]);
    expect(stored?.entries[0]?.provider).toBe("claude");
  });

  it("counts both calls when a project is reopened and both clients finish together", async () => {
    const connectors = standIn();
    const first = await opened(connectors);
    await first.usage();
    const again = await opened(connectors);
    let release!: () => void;
    const together = new Promise<void>((resolve) => { release = resolve; });
    let started = 0;
    connectors.run = async (...args) => {
      await args[5]?.();
      if (++started === 2) release();
      await together;
      throw new Error("Keine Antwort.");
    };
    const jobs = await Promise.all([ended(first.startTriage()), ended(again.startOverview())]);
    expect(jobs.map((j) => j.status)).toEqual(["failed", "failed"]);
    const stored = readUsage(JSON.parse(await readFile(await file(), "utf8")));
    expect(stored?.entries.map((e) => e.kind).sort()).toEqual(["overview", "triage"]);
    expect(await first.usage()).toMatchObject({ calls: 2, unknown: 2, byOutcome: { ohneAntwort: 2 } });
  });

  it("stands in the summary from the start, the same totals as for the report (decision 79)", async () => {
    const project = await opened(standIn());
    expect((await project.summary()).usage).toMatchObject({ calls: 0, inputTokens: 0, unknown: 0 });
    await ended(project.startTriage());
    const summary = await project.summary();
    expect(summary.usage).toEqual(await project.usage());
    expect(summary.usage.calls).toBe(1);
  });

  it("takes over the runs of results stored before counting began, once, marked as such", async () => {
    const project = await opened(standIn());
    await ended(project.startTriage());
    await rm(await file());
    const again = await project.usage();
    expect([again.calls, again.backfilled]).toEqual([1, 1]);
    const stored = readUsage(JSON.parse(await readFile(await file(), "utf8")));
    expect([stored?.backfilled, stored?.entries[0]?.source, stored?.entries[0]?.kind]).toEqual([true, "nachgetragen", "triage"]);
    // Taken over once: a later read adds nothing.
    expect((await project.usage()).calls).toBe(1);
  });

  it("sums by model and keeps calls of unknown consumption apart", () => {
    const e = (model: string, input: number | null, output: number | null, outcome: "gespeichert" | "abgebrochen" = "gespeichert") =>
      ({ at: "x", kind: "part", target: "", provider: "codex", model, effort: null, inputTokens: input, outputTokens: output, seconds: null, outcome, source: "aufruf" as const });
    const totals = usageTotals({ since: "s", backfilled: false, entries: [e("a", 10, 2), e("b", 100, 20), e("a", 5, 1), e("a", null, null, "abgebrochen")] });
    expect([totals.calls, totals.inputTokens, totals.outputTokens, totals.unknown]).toEqual([4, 115, 23, 1]);
    expect(totals.byModel.map((l) => [l.model, l.calls, l.inputTokens, l.outputTokens, l.unknown])).toEqual([["b", 1, 100, 20, 0], ["a", 3, 15, 3, 1]]);
    expect(readUsage({ since: "s", entries: [{ at: "x", kind: "part", outcome: "erfunden" }, "unsinn"] })?.entries).toEqual([]);
  });
});
