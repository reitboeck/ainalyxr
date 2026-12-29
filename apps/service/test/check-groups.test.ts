import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Choice, ModelInfo } from "@ainalyxr/core";
import { Connectors } from "../src/connectors.js";
import { Held, Project, type Job } from "../src/project.js";
import { readJournal } from "../src/review-store.js";
import { projectId } from "../src/store.js";

/**
 * Check points asked in groups of source files (decision 90), with the stand-in client; no test
 * calls a real model. A small model makes the project too large for one call.
 */
class Small extends Connectors {
  override models(): ModelInfo[] {
    return [...super.models(), { provider: "claude", id: "klein", label: "klein", limits: { context: 45_000, output: 64_000 }, efforts: [] }];
  }
}
const client = new Small({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
const small: Choice = { provider: "claude", model: "klein", effort: null };
const run = { model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at: "2026-12-04T09:00:00.000Z" };
const answer = {
  L1: { aussage: "Ein Lagerbuch." }, L2: [], L3: [], L4: { aussage: "Ein Ordner." }, L5: [{ komponente: "Kern", dateien: ["kern/a.py"] }],
  L6: [], L7: { beziehungen: [], wege: [] }, L8: [], sicherheit: { stufe: "mittel", grund: "x" }, nicht_gesehen: [],
};
let base = "";
let root = "";
/** About 30 KB of invented Python, starting with a line the stand-in quotes. */
const source = (first: string) => `${first}\n` + Array.from({ length: 1000 }, (_, i) => `wert_${i} = ${i} * 2  # Zeile zum Auffüllen\n`).join("");
const open = () => Project.open(root, client, { AINALYXR_DATA: join(base, "data") });
async function ended(job: Job): Promise<Job> {
  for (let i = 0; i < 300 && job.status === "running"; i++) await new Promise((r) => setTimeout(r, 50));
  return job;
}
const all = async (jobs: Job | Job[]) => Promise.all((Array.isArray(jobs) ? jobs : [jobs]).map(ended));
async function fixed(): Promise<Project> {
  const p = await open();
  await p.setThreat("ki-fehler");
  await p.setEnvironment({ kind: "unknown" });
  await p.setChoice(small);
  await p.importOverview(answer, run);
  for (const [id, value] of [["S10", "normal"], ["S11", "nicht bekannt"]]) await p.changeClassification({ answer: { id, value } });
  await p.changeClassification({ confirm: (await p.summary()).classification!.rows.map((r) => ({ id: r.id })) });
  await p.changeClassification({ fix: true });
  return p;
}
const review = async (p: Project) => (await p.summary()).review!;
const point = async (p: Project, id: string) => (await review(p)).view!.points.find((x) => x.id === id)!;

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "ainalyxr-groups-"));
  root = join(base, "project");
  await mkdir(join(root, "kern"), { recursive: true });
  await writeFile(join(root, "README.md"), "# Lager\nGleicht den Bestand ab.\n");
  await writeFile(join(root, "kern/a.py"), source("import requests"));
  await writeFile(join(root, "kern/b.py"), source("import os"));
});
afterEach(() => rm(base, { recursive: true, force: true }));

describe("a project that does not fit one call (decision 90)", () => {
  it("lets a waiting group proceed after an independent answer and manual checkpoint", async () => {
    const p = await fixed();
    const [a, b] = (await review(p)).ask.groups!;
    const slots = await Promise.all([client.gate.enter(undefined), client.gate.enter(undefined)]);
    const first = await p.startCheck(["MA1"], small, null, [a!.name]);
    try {
      await expect.poll(() => client.gate.state.waiting).toBe(1);
      const second = await p.startCheck(["MA1"], small, null, [b!.name]);
      await expect.poll(() => client.gate.state.waiting).toBe(2);
      await p.saveState("Vor den Antworten");
      slots[0]!();
      expect((await all(first))[0]?.status).toBe("done");
      expect((await all(second))[0]?.status).toBe("done");
    } finally { slots.forEach((leave) => leave()); }
    expect((await point(p, "MA1")).answered).toBe(true);
  });

  it("keeps waiting groups current after an unrelated GD0 draft is edited in another window", async () => {
    await writeFile(join(root, "README.md"), "# Lager\n- Der Bestand wird abgeglichen.\n");
    const p = await fixed();
    await p.changeSplit({ keep: { path: "README.md", on: true } });
    expect((await ended(await p.startSplit(null))).status).toBe("done");
    const editor = await open();
    const slots = await Promise.all([client.gate.enter(undefined), client.gate.enter(undefined)]);
    const jobs = await p.startCheck(["MA1"], small);
    try {
      await expect.poll(() => client.gate.state.waiting).toBe(2);
      await editor.changeSplit({ question: { id: "GD1", text: "Stimmt der Bestand?" } });
    } finally { slots.forEach((leave) => leave()); }
    expect((await all(jobs)).map((j) => j.status)).toEqual(["done", "done"]);
    expect((await point(p, "MA1")).answered).toBe(true);
  });

  it("sends the unchanged group of a batch when another group exchanges files", async () => {
    for (const name of ["a", "b", "c", "d"]) {
      await mkdir(join(root, "src", name), { recursive: true });
      await writeFile(join(root, "src", name, "Item.java"), source("class Item {}"));
    }
    const planner = await open();
    await planner.setThreat("ki-fehler");
    await planner.setEnvironment({ kind: "unknown" });
    expect((await ended(planner.startTriage())).status).toBe("done");
    const p = await fixed();
    const groups = (await review(p)).ask.groups!;
    const targets = ["a", "c"].map((dir) => groups.find((g) => g.files.includes(`src/${dir}/Item.java`))!.name);
    const { id } = await p.openRun({ kind: "check", targets, points: ["MA1"], limit: null, choice: small });
    const slots = await Promise.all([client.gate.enter(undefined), client.gate.enter(undefined)]);
    let jobs: Job | Job[];
    try {
      jobs = await p.startCheck(["MA1"], small, null, targets, id);
      await expect.poll(() => client.gate.state.waiting).toBe(2);
      const file = join(base, "data", "projects", projectId(root), "plan.json");
      const plan = JSON.parse(await readFile(file, "utf8"));
      const [, , c, d] = plan.answer.teile;
      [c.pfade, d.pfade] = [d.pfade, c.pfade];
      await writeFile(file, JSON.stringify(plan));
    } finally { slots.forEach((leave) => leave()); }
    expect(await all(jobs)).toMatchObject([{ group: targets[0], status: "done" }, { group: targets[1], status: "failed", sent: false }]);
  });

  it("does not send waiting groups after the classification has been withdrawn", async () => {
    const p = await fixed();
    const slots = await Promise.all([client.gate.enter(undefined), client.gate.enter(undefined)]);
    const jobs = await p.startCheck(["MA1"], small);
    try {
      await expect.poll(() => client.gate.state.waiting).toBe(2);
      await (await open()).changeClassification({ fix: false });
    } finally { slots.forEach((leave) => leave()); }
    expect((await all(jobs)).map((j) => [j.status, j.sent])).toEqual([["failed", false], ["failed", false]]);
  });

  it("counterchecks using the original group by file membership, with guidance and the names of omissions", async () => {
    const p = await fixed();
    await all(await p.startCheck(["MA1"], small));
    const a = (await point(p, "MA1")).findings.find((f) => f.places[0]?.path === "kern/a.py")!;
    expect(a.detail?.weg).toBe("Abgleich");
    const ask = await p.challengeAsk(a.id);
    expect(ask.files.sort()).toEqual(["README.md", "kern/a.py"]);
    expect(ask.omitted).toEqual(["kern/b.py"]);
    expect((await ended(await p.startChallenge(a.id, ask.token, small))).status).toBe("done");
    await p.setChoice({ provider: "claude", model: "m", effort: null });
    await expect(p.challengeAsk(a.id)).rejects.toThrow(/Gruppe|Dateigruppe/);
    expect((await point(p, "MA1")).findings.find((x) => x.id === a.id)?.challenges?.[0]?.stale).toBe(true);
  });

  it("is asked in groups cut between whole files, each group with its own call, answer and findings", async () => {
    const p = await fixed();
    const groups = (await review(p)).ask.groups!;
    expect(groups.map((g) => g.files)).toEqual([["kern/a.py"], ["kern/b.py"]]);
    expect(groups.every((g) => g.fits)).toBe(true);
    expect((await point(p, "MA1")).groups?.open).toEqual(groups.map((g) => g.name));

    const jobs = await all(await p.startCheck(["MA1", "NA1"], small));
    expect(jobs.map((j) => [j.status, j.group, j.points])).toEqual(groups.map((g) => ["done", g.name, ["MA1", "NA1"]]));
    const ma1 = await point(p, "MA1");
    expect(ma1.answer).toBeNull();
    expect(ma1.answered).toBe(true);
    expect(ma1.groups?.division.map((r) => r.answer?.deviation)).toEqual(["ja", "ja"]);
    // Each finding lies in its own group's file and says which group it came from.
    // The two calls run side by side, so the findings come in the order the answers arrived.
    expect(ma1.findings.map((f) => [f.group, f.places[0]?.path, f.places[0]?.status]).sort((a, b) => String(a[1]).localeCompare(String(b[1])))).toEqual([[groups[0]!.name, "kern/a.py", "ok"], [groups[1]!.name, "kern/b.py", "ok"]]);
    // Every call carries the guidance and only its group's code.
    const { current: stored } = await readJournal(join(base, "data", "projects", projectId(root)));
    expect(stored.groupAnswers!["MA1"]!.map((a) => Object.keys(a.files).sort()).sort((a, b) => a.join().localeCompare(b.join()))).toEqual([["README.md", "kern/a.py"], ["README.md", "kern/b.py"]]);
  });

  it("names a group whose answer was discarded, and keeps the others", async () => {
    await writeFile(join(root, "kern/b.py"), source("import os  # BITTE UNVOLLSTÄNDIG"));
    const p = await fixed();
    const jobs = await all(await p.startCheck(["MA1", "NA1"], small));
    expect(jobs.map((j) => j.status)).toEqual(["done", "failed"]);
    const ma1 = await point(p, "MA1");
    expect(ma1.groups?.division.map((r) => r.answer?.deviation ?? null)).toEqual(["ja", null]);
    expect(ma1.groups?.open).toEqual([jobs[1]!.group]);
    expect(ma1.answered).toBe(false);
  });

  it("marks only the answer of the group whose file changed", async () => {
    const p = await fixed();
    await all(await p.startCheck(["MA1"], small));
    await writeFile(join(root, "kern/b.py"), source("import os  # geändert"));
    const again = await open();
    const ma1 = await point(again, "MA1");
    expect(ma1.groups?.division.map((r) => r.answer?.stale ?? null)).toEqual([[], ["kern/b.py"]]);
    expect(ma1.groups?.open).toEqual([ma1.groups!.division[1]!.name]);
  });

  it("asks only the groups named, and refuses an unknown group", async () => {
    const p = await fixed();
    const [first] = (await review(p)).ask.groups!;
    const jobs = await all(await p.startCheck(["MA1"], small, null, [first!.name]));
    expect(jobs.map((j) => j.group)).toEqual([first!.name]);
    expect((await point(p, "MA1")).groups?.open).toHaveLength(1);
    await expect(p.startCheck(["MA1"], small, null, ["gibt es nicht"])).rejects.toThrow(/Unbekannte Gruppe/);
  });

  it("checks all selected groups before starting any and binds release to that selection", async () => {
    await writeFile(join(root, "kern/b.py"), source("import os") + "# sk-" + "ERFUNDEN".repeat(4) + "\n");
    const p = await fixed();
    const groups = (await review(p)).ask.groups!;
    const b = groups.find((g) => g.files.includes("kern/b.py"))!;
    const hold = await p.startCheck(["MA1"], small).catch((e: unknown) => e);
    expect(hold).toBeInstanceOf(Held);
    if (!(hold instanceof Held)) throw new Error("expected a held call");
    expect(hold.hits.map((h) => h.file)).toEqual(["kern/b.py"]);
    await expect(p.startCheck(["MA1"], small, hold.key, [b.name])).rejects.toBeInstanceOf(Held);
    expect(p.jobList()).toEqual([]);
    const jobs = await all(await p.startCheck(["MA1"], small, hold.key));
    expect(jobs.map((j) => j.status)).toEqual(["done", "done"]);
    expect(jobs.map((j) => j.group)).toEqual(groups.map((g) => g.name));
  });

  it("is one run under one confirmation: the limit stops the rest unsent, and the run resumes with the same points", async () => {
    const p = await fixed();
    const groups = (await review(p)).ask.groups!;
    const names = groups.map((g) => g.name);
    const { id } = await p.openRun({ kind: "check", targets: names, points: ["MA1"], limit: Math.round(groups[0]!.one.inputTokens * 1.2), choice: small });
    const jobs = await all(await p.startCheck(["MA1"], small, null, names, id));
    expect(jobs.map((j) => j.status).sort()).toEqual(["done", "stopped"]);
    const stopped = jobs.find((j) => j.status === "stopped")!;
    expect(stopped.sent).toBe(false);
    const { entries } = await readJournal(join(base, "data", "projects", projectId(root)));
    expect(entries.find((e) => e.job === stopped.id)).toMatchObject({
      kind: "stopped", incomplete: { points: ["MA1"], group: stopped.group }, observations: [], answers: [],
    });
    const held = (await p.summary()).runs.held[0]!;
    expect(held).toMatchObject({ kind: "check", points: ["MA1"], rest: [stopped.group], resumable: true });
    await expect(p.openRun({ kind: "check", targets: held.rest, points: ["NA1"], limit: null, choice: small, resume: held.id })).rejects.toThrow(/Fortsetzen lässt sich nur/);
    const next = await p.openRun({ kind: "check", targets: held.rest, points: ["MA1"], limit: null, choice: small, resume: held.id });
    const rest = await all(await p.startCheck(["MA1"], small, null, held.rest, next.id));
    expect(rest.map((j) => j.status)).toEqual(["done"]);
    expect((await point(p, "MA1")).answered).toBe(true);
    // A run names its points; other points under it are refused.
    const other = await p.openRun({ kind: "check", targets: names, points: ["MA1"], limit: null, choice: small });
    await expect(p.startCheck(["NA1"], small, null, names, other.id)).rejects.toThrow(/nicht bekannt/);
  });

  it("never cuts a file: one too large on its own is a group that is not asked, and named", async () => {
    await writeFile(join(root, "kern/c.py"), Array.from({ length: 5000 }, (_, i) => `gross_${i} = ${i}  # eine sehr lange Datei zum Auffüllen\n`).join(""));
    const p = await fixed();
    const groups = (await review(p)).ask.groups!;
    const big = groups.find((g) => g.files.includes("kern/c.py"))!;
    expect(big).toMatchObject({ files: ["kern/c.py"], fits: false });
    await expect(p.startCheck(["MA1"], small, null, [big.name])).rejects.toThrow(/passt nicht in einen Aufruf/);
    const jobs = await all(await p.startCheck(["MA1"], small));
    expect(jobs.map((j) => j.group)).not.toContain(big.name);
    const ma1 = await point(p, "MA1");
    expect(ma1.groups?.division.find((r) => r.name === big.name)).toMatchObject({ fits: false, answer: null });
    expect(ma1.groups?.open).toEqual([big.name]);
    expect(ma1.answered).toBe(false);
  });
});

describe("a project that fits one call", () => {
  it("lists retained calls in the report across changes between groups and whole answers", async () => {
    const p = await fixed();
    const calls = async () => (await p.report([])).calls.filter((c) => c.prompt === "check");
    await all(await p.startCheck(["MA1"], small));
    expect(await calls()).toHaveLength(2);
    await p.setChoice({ provider: "claude", model: "m", effort: null });
    await all(await p.startCheck(["MA1"]));
    expect((await point(p, "MA1")).groups?.older).toHaveLength(2);
    expect((await calls()).map((c) => c.status).sort()).toEqual(["aktuell", "früher", "früher"]);
    await p.setChoice(small);
    await all(await p.startCheck(["MA1"], small));
    expect((await point(p, "MA1")).groups?.wholeBefore).toBeTruthy();
    const history = (await (await open()).reviewHistory()).findings;
    expect(history.filter((row) => !row.removed).map((row) => row.kind)).toEqual(["group", "group", "answer", "group", "group"]);
    expect(history.filter((row) => row.removed).map((row) => row.finding.n).sort()).toEqual([1, 2, 3]);
    expect((await calls()).map((c) => c.status).sort()).toEqual(["aktuell", "aktuell", "früher"]);
  });

  it("is asked as before, and refuses groups", async () => {
    const p = await fixed();
    await p.setChoice({ provider: "claude", model: "m", effort: null });
    expect((await review(p)).ask.groups).toBeNull();
    await expect(p.startCheck(["MA1"], { provider: "claude", model: "m", effort: null }, null, ["x"])).rejects.toThrow(/nicht in Gruppen/);
  });
});

it("counts only the group repeated during the cycle even when both answers remain valid", async () => {
  const p = await fixed();
  await all(await p.startCheck(["MA1"], small));
  const [a, b] = (await review(p)).ask.groups!;
  await p.saveState("A");
  await p.changeCycle({ kind: "start", reference: (await p.states()).states[0]!.id });
  const coverage = async () => (await p.summary()).cycle!.coverage!.find((p) => p.point === "MA1");
  expect(await coverage()).toMatchObject({ status: "none", carried: [a!.name, b!.name] });
  await all(await p.startCheck(["MA1"], small, null, [a!.name]));
  expect(await coverage()).toMatchObject({ status: "partial", repeated: [a!.name], carried: [b!.name] });
  expect((await point(p, "MA1")).answered).toBe(true);
  const old = (await p.summary()).cycle!.findings.find((r) => r.finding.group === b!.name);
  expect(old).toMatchObject({ notRepeated: [b!.name], checked: false });
  await p.changeCycle({ kind: "end", reason: "Später" });
  const result = (await p.report([])).summary.cycleReport!.result!;
  expect(result.coverage?.find((c) => c.point === "MA1")).toMatchObject({ status: "partial", carried: [b!.name] });
  expect(result.findings.find((r) => r.n === old!.finding.n)).toMatchObject({ outcome: "none", observations: [{ omitted: [b!.name] }] });
});
