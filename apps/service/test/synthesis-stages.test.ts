import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ModelInfo } from "@ainalyxr/core";
import { Connectors } from "../src/connectors.js";
import { Project, type Job } from "../src/project.js";

/**
 * Models of growing context, so that one of them takes each part alone but not both: the summary
 * then runs in stages (decision 62). Which one does is read from the project's summary.
 */
class SmallModels extends Connectors {
  override models(): ModelInfo[] {
    return Array.from({ length: 2500 }, (_, i) => ({ provider: "claude" as const, id: `klein-${i}`, label: `Klein ${i}`, limits: { context: 62_000 + i * 20, output: 64_000 }, efforts: [] }));
  }
}

const client = new SmallModels({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "klein-0", timeoutMs: 20000 } });
let root = "";
let data = "";
let project: Project;

async function ended(job: Job): Promise<Job> {
  for (let i = 0; i < 300 && job.status === "running"; i++) await new Promise((r) => setTimeout(r, 50));
  return job;
}

async function staged(): Promise<string> {
  const summary = await project.summary();
  const plan = summary.plan?.synthesis.byModel?.find((m) => m.kind === "stages");
  expect(plan?.groups).toEqual([2]);
  expect(plan?.calls).toBe(3);
  return plan!.model;
}

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "ainalyxr-project-"));
  data = await mkdtemp(join(tmpdir(), "ainalyxr-data-"));
  for (const x of ["a", "b", "c", "d"]) {
    await mkdir(join(root, `src/${x}`), { recursive: true });
    await writeFile(join(root, `src/${x}/${x.toUpperCase()}.java`), `class ${x.toUpperCase()} {}\n`);
  }
  project = await Project.open(root, client, { AINALYXR_DATA: data });
  await project.setThreat("ki-fehler");
  await project.setEnvironment({ kind: "unknown" });
  // The plan and the parts with the largest model, which takes everything.
  const large = { provider: "claude" as const, model: "klein-2499", effort: null };
  expect((await ended(project.startTriage(large))).status).toBe("done");
  for (const name of ["A", "B", "C", "D"]) expect((await ended(await project.startPart(name, large))).status).toBe("done");
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
  await rm(data, { recursive: true, force: true });
});

describe("a summary in stages (section 62)", () => {
  it("summarises each group, then joins them, and says so in the overview", async () => {
    const model = await staged();
    const choice = { provider: "claude", model, effort: null } as const;
    const starting = project.startSynthesis(choice);
    await expect(project.startSynthesis(choice)).rejects.toThrow(/vorbereitet/);
    const first = await starting;
    expect(await project.startSynthesis(choice)).toBe(first);
    expect(first.target).toBe("#1/1/2");
    await ended(first);
    for (let i = 0; i < 300 && !project.jobList().some((j) => j.kind === "synthesis" && j.target === root && j.status === "done"); i++) await new Promise((r) => setTimeout(r, 50));
    expect(project.jobList().filter((j) => j.kind === "synthesis").map((j) => [j.target, j.status]).sort()).toEqual([["#1/1/2", "done"], ["#1/2/2", "done"], [root, "done"]].sort());
    const overview = JSON.parse(await readFile(join(project.dataDir, "overview.json"), "utf8")) as { from: string[]; stages: string[][][] };
    expect(overview.from).toEqual(["A", "B", "C", "D"]);
    expect(overview.stages).toEqual([[["A", "B"], ["C", "D"]]]);
    expect((await project.summary()).overview.stages).toEqual([2]);
    // The groups' summaries lie apart, marked as no result.
    const kept = (await readdir(join(project.dataDir, "zusammenfassung"))).sort();
    expect(kept).toEqual(["stufe-1-gruppe-1-von-2.json", "stufe-1-gruppe-2-von-2.json"]);
    expect(JSON.parse(await readFile(join(project.dataDir, "zusammenfassung", kept[0]!), "utf8")).hinweis).toContain("Kein Ergebnis");
    // Every call is counted on its own.
    const usage = await project.usage();
    expect(usage.byOutcome.gespeichert).toBe(8);
  });

  it("keeps the other group's summary but builds no whole overview after cancellation", async () => {
    await rm(join(project.dataDir, "overview.json"), { force: true });
    const model = await staged();
    // Group labels repeat across syntheses. Only wait for jobs created by this request.
    const previous = new Set(project.jobs.keys());
    const current = () => [...project.jobs.values()].filter((j) => !previous.has(j.id) && j.kind === "synthesis");
    const first = await project.startSynthesis({ provider: "claude", model, effort: null });
    expect(project.cancel(first.id)).toBe(true);
    await Promise.all(current().map(ended));
    expect(current().map((j) => [j.target, j.status]).sort()).toEqual([["#1/1/2", "cancelled"], ["#1/2/2", "done"]]);
    await expect(readFile(join(project.dataDir, "overview.json"), "utf8")).rejects.toMatchObject({ code: "ENOENT" });
    // An earlier run's groups were removed when this one started; this run kept the group that ended.
    expect(await readdir(join(project.dataDir, "zusammenfassung"))).toEqual(["stufe-1-gruppe-2-von-2.json"]);
  });

  it("stops at the limit of its run, sends nothing more and is not offered to resume (decision 89)", async () => {
    await rm(join(project.dataDir, "overview.json"), { force: true });
    const model = await staged();
    const chosen = { provider: "claude" as const, model, effort: null };
    // A limit below any call: nothing of the run leaves.
    const { id } = await project.openRun({ kind: "synthesis", limit: 1, choice: chosen });
    const first = await project.startSynthesis(chosen, null, id);
    await ended(first);
    const second = project.jobList().find((j) => j.target === "#1/2/2" && j.run === id)!;
    await ended(project.jobs.get(second.id)!);
    await new Promise((r) => setTimeout(r, 300));
    expect([first.status, project.jobs.get(second.id)!.status]).toEqual(["stopped", "stopped"]);
    await expect(readFile(join(project.dataDir, "overview.json"), "utf8")).rejects.toThrow();
    const held = (await project.summary()).runs.held;
    expect(held).toHaveLength(1);
    expect(held[0]).toMatchObject({ kind: "synthesis", done: [], stopped: ["#1/1/2", "#1/2/2"], resumable: false, spent: { reported: 0, estimated: 0 } });
    await project.dismissRun(held[0]!.id);
  });

  it("refuses a model too small for a part, before anything is sent", async () => {
    await expect(project.startSynthesis({ provider: "claude", model: "klein-0", effort: null })).rejects.toThrow(/allein ist für einen Aufruf mit diesem Modell zu groß/);
  });
});
