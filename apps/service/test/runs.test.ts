import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { forProvider, OVERVIEW_OUTPUT, type Choice, type ModelInfo } from "@ainalyxr/core";
import { Connectors } from "../src/connectors.js";
import { Project, type Job } from "../src/project.js";

/** A run with a limit (decision 89), with the stand-in client; no test calls a real model. */
/** Two models of the same provider, so that a run can be asked with another one. */
class TwoModels extends Connectors {
  override models(): ModelInfo[] {
    return ["stand-in", "stand-in-2"].map((id) => ({ provider: "claude" as const, id, label: id, limits: { context: 200_000, output: 64_000 }, efforts: [] }));
  }
}

const client = new TwoModels({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "stand-in", timeoutMs: 20000 } });
let root = "";
let data = "";
let project: Project;
let choice: Choice;
const names = ["A", "B", "C", "D"];

async function ended(job: Job): Promise<Job> {
  for (let i = 0; i < 300 && job.status === "running"; i++) await new Promise((r) => setTimeout(r, 50));
  return job;
}

/** What a part's call is held to against the limit: its estimate, input and output, as the provider counts. */
async function perPart(): Promise<number> {
  const part = (await project.summary()).plan!.parts[0]!;
  const e = forProvider({ inputTokens: part.inputTokens, outputTokens: OVERVIEW_OUTPUT, outputBasis: "" }, choice.provider, "code");
  return e.inputTokens + e.outputTokens;
}

/** Every part loses its overview, so that a run has something to do. */
async function forget(): Promise<void> {
  await rm(join(dataOf(), "parts"), { recursive: true, force: true });
  await mkdir(join(dataOf(), "parts"), { recursive: true });
}

const dataOf = () => (project as unknown as { dataDir: string }).dataDir;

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
  choice = project.choice;
  expect((await ended(project.startTriage(choice))).status).toBe("done");
  expect((await project.summary()).plan?.parts.map((p) => p.name)).toEqual(names);
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
  await rm(data, { recursive: true, force: true });
});

describe("a run with a limit (decision 89)", () => {
  it("lets out what fits, keeps every later call back unsent, and keeps the run as stopped", async () => {
    await forget();
    const one = await perPart();
    // The first part fits; the second, while the first is under way, would not.
    const { id } = await project.openRun({ kind: "part", targets: names, limit: Math.round(one * 1.5), choice });
    const jobs = await Promise.all(names.map((n) => project.startPart(n, choice, null, id)));
    for (const j of jobs) await ended(j);
    // Which part reaches the queue first is not fixed; one goes, every later one is kept back.
    expect(jobs.map((j) => j.status).sort()).toEqual(["done", "stopped", "stopped", "stopped"]);
    const went = jobs.find((j) => j.status === "done")!.target;
    const kept = names.filter((n) => n !== went);
    for (const j of jobs.filter((x) => x.status === "stopped")) {
      expect(j.sent).toBe(false);
      expect(j.error).toMatch(/Nicht gesendet: Die Grenze dieses Laufs/);
      expect(j.run).toBe(id);
    }
    // Nothing kept back is counted as a call.
    const usage = await project.usage();
    expect(usage.byOutcome.gespeichert).toBe(2);
    const held = (await project.summary()).runs;
    expect(held.unreadable).toBe(false);
    expect(held.held).toHaveLength(1);
    const run = held.held[0]!;
    expect(run).toMatchObject({ kind: "part", done: [went], stopped: kept, rest: kept, changes: [], resumable: true, targets: 4 });
    // As the stand-in reported it, nothing estimated.
    expect(run.spent).toEqual({ reported: 8, estimated: 0 });
    const file = JSON.parse(await readFile(join(dataOf(), "laeufe.json"), "utf8")) as { angehalten: unknown[] };
    expect(file.angehalten).toHaveLength(1);
  });

  it("resumes only with the same model, only parts, and only the run's own parts", async () => {
    const run = (await project.summary()).runs.held[0]!;
    await expect(project.openRun({ kind: "part", targets: run.rest, limit: null, choice: { ...choice, model: "stand-in-2" }, resume: run.id })).rejects.toThrow(/das Modell geändert/);
    await expect(project.openRun({ kind: "synthesis", limit: null, choice, resume: run.id })).rejects.toThrow(/Zusammenfassung wird neu gestartet/);
    await expect(project.openRun({ kind: "part", targets: ["A", "B"], limit: null, choice, resume: "anderer" })).rejects.toThrow(/gibt es nicht mehr/);
    // Nothing was opened: the stopped run is still there.
    expect((await project.summary()).runs.held.map((h) => h.id)).toEqual([run.id]);
  });

  it("takes up the rest of a stopped run without a limit", async () => {
    await forget();
    const one = await perPart();
    const { id } = await project.openRun({ kind: "part", targets: names, limit: Math.round(one * 1.5), choice });
    for (const j of await Promise.all(names.map((n) => project.startPart(n, choice, null, id)))) await ended(j);
    const run = (await project.summary()).runs.held[0]!;
    expect(run.rest).toHaveLength(3);
    expect(run.rest).toEqual(run.stopped);
    const next = await project.openRun({ kind: "part", targets: run.rest, limit: null, choice, resume: run.id });
    // Opening the new run puts the old one aside.
    expect((await project.summary()).runs.held).toEqual([]);
    const jobs = await Promise.all(run.rest.map((n) => project.startPart(n, choice, null, next.id)));
    for (const j of jobs) expect((await ended(j)).status).toBe("done");
    expect((await project.summary()).plan?.parts.every((p) => p.status === "aktuell")).toBe(true);
  });

  it("does not resume once a file has changed, and says what changed", async () => {
    await forget();
    const one = await perPart();
    const { id } = await project.openRun({ kind: "part", targets: names, limit: Math.round(one * 1.5), choice });
    for (const j of await Promise.all(names.map((n) => project.startPart(n, choice, null, id)))) await ended(j);
    const before = (await project.summary()).runs.held[0]!;
    await writeFile(join(root, "src/d/D.java"), "class D { int x; }\n");
    const reopened = await Project.open(root, client, { AINALYXR_DATA: data });
    const run = (await reopened.summary()).runs.held[0]!;
    expect(run.id).toBe(before.id);
    expect(run.changes).toEqual(["stand"]);
    expect(run.resumable).toBe(false);
    await expect(reopened.openRun({ kind: "part", targets: run.rest, limit: null, choice, resume: run.id })).rejects.toThrow(/Stand der Dateien/);
    await reopened.dismissRun(run.id);
    expect((await reopened.summary()).runs.held).toEqual([]);
    await writeFile(join(root, "src/d/D.java"), "class D {}\n");
  });

  it("refuses a limit that is no whole number, a call naming an unknown run, and another model in a run", async () => {
    await expect(project.openRun({ kind: "part", targets: names, limit: 0, choice })).rejects.toThrow(/ganze Zahl von Tokens/);
    await expect(project.openRun({ kind: "part", targets: names, limit: 1.5, choice })).rejects.toThrow(/ganze Zahl von Tokens/);
    await expect(project.openRun({ kind: "part", targets: ["X"], limit: null, choice })).rejects.toThrow();
    await expect(project.openRun({ kind: "anders", limit: null, choice })).rejects.toThrow(/nicht bekannt/);
    await expect(project.startPart("A", choice, null, "unbekannt")).rejects.toThrow(/nicht bekannt/);
    const { id } = await project.openRun({ kind: "part", targets: ["A"], limit: null, choice });
    await expect(project.startPart("B", choice, null, id)).rejects.toThrow(/nicht bekannt/);
    await expect(project.startPart("A", { ...choice, model: "stand-in-2" }, null, id)).rejects.toThrow(/das Modell geändert/);
  });

  it("cannot resume a run dismissed in another open instance of the same project", async () => {
    await forget();
    const { id } = await project.openRun({ kind: "part", targets: ["A"], limit: 1, choice });
    expect((await ended(await project.startPart("A", choice, null, id))).status).toBe("stopped");
    const reopened = await Project.open(root, client, { AINALYXR_DATA: data });
    await reopened.dismissRun(id);
    await expect(project.openRun({ kind: "part", targets: ["A"], limit: null, choice, resume: id })).rejects.toThrow(/gibt es nicht mehr/);
    expect((await project.summary()).runs.held).toEqual([]);
  });

  it("allows only one of two concurrent resumptions of the same run", async () => {
    await forget();
    const { id } = await project.openRun({ kind: "part", targets: ["A"], limit: 1, choice });
    expect((await ended(await project.startPart("A", choice, null, id))).status).toBe("stopped");
    const reopened = await Project.open(root, client, { AINALYXR_DATA: data });
    const input = { kind: "part", targets: ["A"], limit: null, choice, resume: id };
    const attempts = await Promise.allSettled([project.openRun(input), reopened.openRun(input)]);
    expect(attempts.map((a) => a.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect((await reopened.summary()).runs.held).toEqual([]);
  });

  it("keeps a late part result without bringing a dismissed run back", async () => {
    await forget();
    const one = await perPart();
    let release!: () => void;
    const delayed = new Promise<void>((resolve) => { release = resolve; });
    const run = client.run;
    client.run = async (...args) => { await delayed; return run.apply(client, args); };
    try {
      const { id } = await project.openRun({ kind: "part", targets: ["A", "B"], limit: Math.round(one * 1.5), choice });
      const jobs = await Promise.all(["A", "B"].map((n) => project.startPart(n, choice, null, id)));
      for (let i = 0; i < 200 && jobs.every((j) => j.status === "running"); i++) await new Promise((r) => setTimeout(r, 20));
      expect(jobs.map((j) => j.status).sort()).toEqual(["running", "stopped"]);
      const reopened = await Project.open(root, client, { AINALYXR_DATA: data });
      await reopened.dismissRun(id);
      release();
      await Promise.all(jobs.map(ended));
      const summary = await project.summary();
      expect(summary.plan?.parts.filter((p) => p.status === "aktuell")).toHaveLength(1);
      expect(summary.runs.held).toEqual([]);
    } finally {
      release();
      client.run = run;
    }
  });

  it("says when the file of stopped runs cannot be read, and never takes it as empty", async () => {
    await writeFile(join(dataOf(), "laeufe.json"), "{ kaputt", "utf8");
    const reopened = await Project.open(root, client, { AINALYXR_DATA: data });
    const runs = (await reopened.summary()).runs;
    expect(runs).toEqual({ unreadable: true, held: [] });
    await rm(join(dataOf(), "laeufe.json"));
  });
});
