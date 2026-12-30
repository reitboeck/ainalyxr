import { judgeMet } from "./test-report.js";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { projectId } from "../src/store.js";
import { Connectors } from "../src/connectors.js";
import { Project, type Job } from "../src/project.js";

// The guidance split into statements (stage 2): proposed by a model, changed by the user, accepted;
// the accepted statements are check points, and GD0 can then be met. No proposal without AI (decision 78).

const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
const run = { model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at: "2026-12-05T09:00:00.000Z" };
const answer = {
  L1: { aussage: "Ein Lagerbuch." }, L2: [], L3: [], L4: { aussage: "Ein Ordner." }, L5: [{ komponente: "Kern", dateien: ["kern/abgleich.py"] }],
  L6: [], L7: { beziehungen: [], wege: [] }, L8: [], sicherheit: { stufe: "mittel", grund: "x" }, nicht_gesehen: [],
};
const README = "# Lager\n\nGleicht den Bestand ab.\n\n- Der Bestand wird abgeglichen.\n- lagerbuch sendet keine Daten ins Internet.\n";
let base = "";
let root = "";
const open = () => Project.open(root, client, { AINALYXR_DATA: join(base, "data") });
async function finished(job: Job | Promise<Job | Job[]>): Promise<Job> {
  const started = await job;
  if (Array.isArray(started)) throw new Error("Expected one question for the entire project");
  for (let i = 0; i < 200 && started.status === "running"; i++) await new Promise((r) => setTimeout(r, 50));
  return started;
}
async function fixed(): Promise<Project> {
  const p = await open();
  await p.setThreat("ki-fehler");
  await p.setEnvironment({ kind: "unknown" });
  await p.importOverview(answer, run);
  for (const [id, value] of [["S10", "normal"], ["S11", "nicht bekannt"]]) await p.changeClassification({ answer: { id, value } });
  await p.changeClassification({ confirm: (await p.summary()).classification!.rows.map((r) => ({ id: r.id })) });
  await p.changeClassification({ fix: true });
  return p;
}

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "ainalyxr-split-"));
  root = join(base, "project");
  await mkdir(join(root, "kern"), { recursive: true });
  await writeFile(join(root, "README.md"), README);
  await writeFile(join(root, "kern/abgleich.py"), "import requests\nrequests.get(url)\n");
});
afterEach(() => rm(base, { recursive: true, force: true }));

describe("the guidance of a project split into statements", () => {
  it("detects another window excluding guidance during report assembly", async () => {
    const p = await fixed(), q = await open();
    const notes = p.notes.bind(p);
    vi.spyOn(p, "notes").mockImplementationOnce(async () => {
      await q.changeSplit({ exclude: { path: "README.md", reason: "Verlauf" } });
      return notes();
    });
    const report = await p.report([]);
    expect(report.summary.files.find((f) => f.path === "README.md")?.inScope).toBe(false);
    expect(report.summary.split.view?.files[0]?.decided).toBe("excluded");
    expect(report.summary.history.basis).toBe((await q.states()).basis);
  });

  it("accepts a verdict across an unrelated GD0 draft edit without losing the edit", async () => {
    const p = await fixed();
    await p.changeSplit({ keep: { path: "README.md", on: true } });
    expect((await finished(p.startSplit(null))).status).toBe("done");
    const { project, revision, basis } = (await p.summary()).history;
    await (await open()).changeSplit({ question: { id: "GD1", text: "Stimmt der Bestand?" } });
    const verdict = { verdict: { id: "MA1", v: "nicht" } };
    await p.changeReview(verdict, { project, revision, basis, operation: "draft" });
    const refreshed = await p.summary();
    expect(refreshed.history).toMatchObject({ basis, revision: revision + 1 });
    expect(refreshed.split.view?.statements[0]?.question).toBe("Stimmt der Bestand?");
    expect((await p.summary()).review?.view?.points.find((r) => r.id === "MA1")?.verdict).toBe("nicht");
  });

  it.each(["accept", "exclude"])("refuses a stale verdict when another window changes the standard by %s", async (change) => {
    const p = await fixed();
    await p.changeSplit({ keep: { path: "README.md", on: true } });
    expect((await finished(p.startSplit(null))).status).toBe("done");
    await p.changeSplit({ tragend: { id: "GD1", on: true } });
    const { project, revision, basis } = (await p.summary()).history;
    const q = await open();
    await q.changeSplit(change === "accept" ? { accept: true } : { exclude: { path: "README.md", reason: "Verlauf" } });
    await expect(p.changeReview({ verdict: { id: "MA1", v: "nicht" } },
      { project, revision, basis, operation: change })).rejects.toThrow(/Prüfung hat sich geändert/);
    const current = (await p.summary()).history;
    expect(current.revision).toBe(revision);
    expect(current.basis).not.toBe(basis);
  });

  it("preserves independent GD0 changes from two windows", async () => {
    await writeFile(join(root, "HISTORY.md"), "# Verlauf");
    const p = await open(), q = await open();
    const left = (await p.summary()).split.decisions, right = (await q.summary()).split.decisions;
    const results = await Promise.allSettled([
      p.changeSplit({ keep: { path: "README.md", on: true } }, left["README.md"]!),
      q.changeSplit({ exclude: { path: "HISTORY.md", reason: "Verlauf" } }, right["HISTORY.md"]!),
    ]);
    expect(results.map((r) => r.status)).toEqual(["fulfilled", "fulfilled"]);
    expect((await (await open()).summary()).split.view!.files.map((f) => f.decided)).toEqual(["excluded", "kept"]);
  });

  it("uses the same GD0 decisions for the file list and the statements after another window changes them", async () => {
    const p = await open(), q = await open();
    await q.changeSplit({ exclude: { path: "README.md", reason: "Verlauf" } });
    const s = await p.summary();
    expect(s.split.view!.files[0]!.decided).toBe("excluded");
    expect(s.files.find((f) => f.path === "README.md")!.inScope).toBe(false);
    expect((await p.file("README.md")).entry).toMatchObject({ inScope: false, kind: "text" });
  });

  it("stops a queued replacement before dispatch when another window corrects the statements", async () => {
    const p = await fixed();
    await p.changeSplit({ keep: { path: "README.md", on: true } });
    expect((await finished(p.startSplit(null))).status).toBe("done");
    const slots = await Promise.all(Array.from({ length: client.gate.size }, () => client.gate.enter(undefined)));
    const sent = vi.spyOn(client, "run");
    try {
      const job = await p.startSplit("README.md");
      await expect.poll(() => client.gate.state.waiting).toBe(1);
      await (await open()).changeSplit({ question: { id: "GD1", text: "Stimmt der Bestand?" } });
      slots.forEach(leave => leave());
      expect(await finished(job)).toMatchObject({ status: "failed", error: expect.stringMatching(/geändert/) });
      expect(sent).not.toHaveBeenCalled();
      expect((await p.summary()).split.view!.statements[0]?.question).toBe("Stimmt der Bestand?");
    } finally {
      slots.forEach(leave => leave());
      sent.mockRestore();
    }
  });

  it("protects the reviewer's correction against a late replacement of the same statements", async () => {
    const p = await fixed();
    await p.changeSplit({ keep: { path: "README.md", on: true } });
    expect((await finished(p.startSplit(null))).status).toBe("done");
    // Let the stand-in respond before changing the question, but withhold delivery until after the edit.
    const original = client.run.bind(client);
    const sent = vi.spyOn(client, "run").mockImplementationOnce(async (...args) => {
      const answer = await original(...args);
      await (await open()).changeSplit({ question: { id: "GD1", text: "Stimmt der Bestand?" } });
      return answer;
    });
    try {
      expect(await finished(p.startSplit("README.md"))).toMatchObject({ status: "failed", error: expect.stringMatching(/geändert/) });
    } finally { sent.mockRestore(); }
    const discarded = join(base, "data", "projects", projectId(p.root), "verworfen");
    const [name] = await readdir(discarded);
    expect(await readFile(join(discarded, name!), "utf8")).toContain("Der Bestand wird abgeglichen");
    const view = (await p.summary()).split.view!;
    expect(view.runs).toHaveLength(1);
    expect(view.statements[0]).toMatchObject({ id: "GD1", question: "Stimmt der Bestand?" });
  });

  it("rejects stale confirmations before dispatch or changing a reviewer decision", async () => {
    await writeFile(join(root, "HISTORY.md"), "# Verlauf");
    const p = await fixed();
    await p.changeSplit({ keep: { path: "README.md", on: true } });
    const before = (await p.summary()).split;
    const q = await open();
    await q.changeSplit({ keep: { path: "HISTORY.md", on: true } });
    await expect(p.startSplit(null, undefined, null, before.ask.token)).rejects.toThrow(/geändert/);
    await expect(p.changeSplit({ exclude: { path: "HISTORY.md", reason: "Verlauf" } }, before.decisions["HISTORY.md"]!)).rejects.toThrow(/geändert/);
    await expect(p.changeSplit({ takeSort: true }, before.token)).rejects.toThrow(/geändert/);
    expect((await p.summary()).split.view!.files[0]!.decided).toBe("kept");
    expect((await finished(p.startSplit("README.md", undefined, null, before.ask.files["README.md"]!.token))).status).toBe("done");
    expect((await finished(p.startSort(undefined, null, before.sortAsk.token))).status).toBe("done");
    await expect(p.startSort(undefined, null, before.sortAsk.token)).rejects.toThrow(/geändert/);
  });

  it("does not apply a late triage or reuse its plan without confirmation after GD0 changes elsewhere", async () => {
    await writeFile(join(root, "README.md"), README + "BITTE LANGSAM");
    await writeFile(join(root, "A.java"), "class A {}");
    const p = await fixed();
    await p.setScope({ extensions: [".py"], excludedDirs: [] });
    const q = await open();
    const job = p.startTriage();
    // This case needs a reply already in flight. Before dispatch the request must stop instead.
    await expect.poll(() => p.jobList().find((j) => j.id === job.id)?.progress?.phase).toBe("antwort");
    await q.changeSplit({ exclude: { path: "README.md", reason: "Verlauf" } });
    expect((await finished(job)).status).toBe("done");
    expect(p.scope.extensions).toEqual([".py"]);
    const plan = (await p.summary()).plan!;
    expect(plan.validity).toBe("veraltet");
    await q.changeSplit({ exclude: { path: "README.md", reason: "neuer Grund" } });
    await expect(p.scopeByPlan(plan.confirmation)).rejects.toThrow(/Sichtung/);
    expect(p.scope.extensions).toEqual([".py"]);
  });

  it("refuses a stale overview before sending excluded guidance", async () => {
    const p = await fixed();
    await (await open()).changeSplit({ exclude: { path: "README.md", reason: "Verlauf" } });
    expect(await finished(p.startOverview())).toMatchObject({ status: "failed", error: expect.stringMatching(/geändert/) });
  });

  it("preserves an unreadable split instead of replacing it with an empty one", async () => {
    const p = await open();
    const path = join(base, "data", "projects", projectId(p.root), "vorgabe.json");
    await writeFile(path, "null");
    expect((await p.summary()).split).toMatchObject({ view: null, error: expect.stringContaining("vorgabe.json") });
    await expect(p.changeSplit({ keep: { path: "README.md", on: true } })).rejects.toThrow();
    expect(await readFile(path, "utf8")).toBe("null");
  });

  it("keeps excluded root guidance out of the code even with .md selected, including the file view", async () => {
    await writeFile(join(root, "HISTORY.md"), "# Verlauf");
    const p = await fixed();
    await p.changeSplit({ exclude: { path: "README.md", reason: "Beschreibung" } });
    await p.changeSplit({ exclude: { path: "HISTORY.md", reason: "Verlauf" } });
    await p.setScope({ excludedDirs: [], extensions: [".md", ".py"] });
    const summary = await p.summary();
    expect(summary.files.filter((f) => f.inScope).map((f) => f.path)).toEqual(["kern/abgleich.py"]);
    expect(summary.totals.scoped).toBe(1);
    expect((await p.file("README.md")).entry.inScope).toBe(false);
    expect((await p.file("HISTORY.md")).entry.inScope).toBe(false);
    await p.importOverview(answer, run);
    expect(Object.keys((await p.overview())!.files)).toEqual(["kern/abgleich.py"]);
    expect((await p.summary()).review!.docs.files).toContain("HISTORY.md");
  });

  it("compares UB and DO answers with the requirements that went along, independent of GD wording", async () => {
    await mkdir(join(root, "docs"));
    await writeFile(join(root, "docs/hilfe.md"), "# Abgleich");
    const p = await fixed();
    await p.changeSplit({ keep: { path: "README.md", on: true } });
    expect((await finished(p.startSplit(null))).status).toBe("done");
    await p.changeSplit({ tragend: { id: "GD1", on: true } });
    for (const id of ["UB2", "DO1"]) {
      expect((await finished(p.startCheck([id]))).status).toBe("done");
      await p.changeReview({ verdict: { id, v: "erfuellt" } });
    }
    const checks = async () => (await p.summary()).review!.view!.points.filter((x) => ["UB2", "DO1"].includes(x.id))
      .map((x) => [x.answered, x.stale.length]);
    expect(await checks()).toEqual([[true, 0], [true, 0]]);
    await p.changeSplit({ accept: true });
    expect(await checks()).toEqual([[false, 1], [false, 1]]);
    await p.changeSplit({ withdraw: true });
    expect(await checks()).toEqual([[true, 0], [true, 0]]);
  });

  it("binds a GD verdict and answer to the question actually asked, even under the same id", async () => {
    const p = await fixed();
    await p.changeSplit({ keep: { path: "README.md", on: true } });
    expect((await finished(p.startSplit(null))).status).toBe("done");
    await p.changeSplit({ tragend: { id: "GD2", on: true } });
    await p.changeSplit({ accept: true });
    expect((await finished(p.startCheck(["GD1", "GD2"]))).status).toBe("done");
    for (const id of ["GD2", "GD1"]) await p.changeReview({ verdict: { id, v: "erfuellt" } });
    await p.saveState("Old guidance");
    await p.changeSplit({ withdraw: true });
    await p.changeSplit({ question: { id: "GD2", text: "Gleicht der Code auch negative Bestände ab?" } });
    await p.changeSplit({ accept: true });
    const again = await open();
    const v = (await again.summary()).review!.view!;
    const changed = v.points.find((x) => x.id === "GD2")!;
    expect(changed.question).toContain("negative");
    const h = await again.states();
    const diff = await again.compare({ ...h, left: h.states[0]!.id, right: null });
    expect(diff.points.find((x) => x.id === "GD1")).toMatchObject({ criterion: false, retained: true });
    expect(diff.points.find((x) => x.id === "GD2")).toMatchObject({ criterion: true, coverage: true, answered: false,
      reasons: [{ kind: "criterion" }] });
    expect(diff.files.every((x) => x.change === "same")).toBe(true);
    expect(v.rule.stale).toContain("GD2");
    expect(changed.answered).toBe(false);
    expect(v.points.find((x) => x.id === "GD1")).toMatchObject({ stale: [], answered: true });
    expect((await again.report([])).calls.find((x) => x.prompt === "check")?.status).toBe("veraltet");
    await again.changeReview({ verdict: { id: "GD2", v: "erfuellt" } });
    expect((await again.summary()).review!.view!.rule.blocking).not.toContain("GD2");
  });

  // This scenario persists every mandatory verdict and reopens the project twice.
  it("stops counting GD0 after withdrawal and keeps the previous decision as stale", { timeout: 20_000 }, async () => {
    const p = await fixed();
    await p.changeSplit({ keep: { path: "README.md", on: true } });
    expect((await finished(p.startSplit(null))).status).toBe("done");
    await p.changeSplit({ tragend: { id: "GD1", on: true } });
    await p.changeSplit({ accept: true });
    for (const point of (await p.summary()).review!.view!.points.filter((x) => x.must)) {
      await judgeMet(p, point.id);
    }
    const decide = { decide: { v: "darf", reason: "Geprüft." } };
    await p.changeReview(decide);
    expect((await (await open()).summary()).review!.view!.decision?.stale).toEqual([]);
    await p.changeSplit({ withdraw: true });
    const again = await open();
    const v = (await again.summary()).review!.view!;
    // UB2 loses the accepted requirements until the same statements are accepted again.
    expect(v.rule.blocking).toEqual(["GD0", "UB2"]);
    expect(v.points[0]?.stored?.v).toBe("erfuellt");
    expect(v.decision?.stale.length).toBeGreaterThan(0);
    await expect(again.changeReview(decide)).rejects.toThrow(/GD0/);
    await again.changeSplit({ accept: true });
    expect((await again.summary()).review!.view!.rule.blocking).toEqual(["GD0"]);
    await again.changeReview({ verdict: { id: "GD0", v: "erfuellt" } });
    expect((await again.summary()).review!.view!.rule.holds).toBe(true);
  });

  it("keeps statements and verdicts but requires a fresh GD0 acceptance and verdict after a new root Markdown file", async () => {
    const p = await fixed();
    await p.changeSplit({ keep: { path: "README.md", on: true } });
    expect((await finished(p.startSplit(null))).status).toBe("done");
    await p.changeSplit({ tragend: { id: "GD1", on: true } });
    await p.changeSplit({ accept: true });
    for (const id of ["GD0", "GD1"]) await p.changeReview({ verdict: { id, v: "erfuellt" } });
    const before = await p.summary();
    await writeFile(join(root, "kern", "NOTIZ.md"), "# Notiz");
    expect((await (await open()).summary()).split.view!.current).toBe(true);
    await writeFile(join(root, "NEU.markdown"), "# Verlauf");
    const q = await open();
    const s = await q.summary();
    expect(s.split.view!.current).toBe(false);
    expect(s.split.view!.accepted).toMatchObject({ at: before.split.view!.accepted!.at, stale: ["NEU.markdown ist noch nicht als Vorgabe eingeordnet"] });
    expect(s.split.view!.statements).toEqual(before.split.view!.statements);
    expect(s.review!.view!.points.find((x) => x.id === "GD0")!.stored?.v).toBe("erfuellt");
    expect(s.review!.view!.rule.blocking).toContain("GD0");
    await expect(q.changeReview({ verdict: { id: "GD0", v: "erfuellt" } })).rejects.toThrow(/angenom/);
    await q.changeSplit({ withdraw: true });
    await expect(q.changeSplit({ accept: true })).rejects.toThrow(/NEU.markdown/);
    await q.changeSplit({ exclude: { path: "NEU.markdown", reason: "Verlauf" } });
    await q.changeSplit({ accept: true });
    const again = await q.summary();
    expect(again.split.view!.current).toBe(true);
    expect(again.review!.view!.rule.blocking).toContain("GD0");
    expect(again.review!.view!.points.find((x) => x.id === "GD1")).toMatchObject({ stored: { v: "erfuellt" }, stale: [] });
    await q.changeReview({ verdict: { id: "GD0", v: "erfuellt" } });
    expect((await q.summary()).review!.view!.rule.blocking).not.toContain("GD0");
  });

  it("is proposed by a model, accepted after the load-bearing mark, and then GD0 can be met and the statements are points", async () => {
    const p = await fixed();
    await expect(p.changeReview({ verdict: { id: "GD0", v: "erfuellt" } })).rejects.toThrow(/angenommen/);
    // A proposal without AI is no change any more.
    await expect(p.changeSplit({ propose: { file: null } })).rejects.toThrow();
    // Nothing is split before the user keeps a file as guidance (decision 83).
    await expect(p.startSplit("README.md")).rejects.toThrow(/noch nicht eingeordnet/);
    await expect(p.startSplit(null)).rejects.toThrow(/keine Markdown-Datei/);
    await p.changeSplit({ keep: { path: "README.md", on: true } });
    expect((await finished(p.startSplit(null))).status).toBe("done");
    let split = (await p.summary()).split.view!;
    expect(split.statements.map((s) => [s.id, s.kind, s.lines[0], s.by])).toEqual([["GD1", "verhalten", 5, "ki"], ["GD2", "verhalten", 6, "ki"]]);
    expect(split.statements[0]!.requirement).toBe("Das Programm: Der Bestand wird abgeglichen.");
    // Raising a kind needs no reason.
    await p.changeSplit({ kind: { id: "GD2", kind: "ausschluss" } });
    split = (await p.summary()).split.view!;
    expect(split.files[0]).toMatchObject({ path: "README.md", uncovered: [[1, 3]], uncoveredLines: 2 });
    expect(split.blockers).toEqual(["noch keine Verhaltensaussage als tragend gekennzeichnet"]);
    await expect(p.changeSplit({ accept: true })).rejects.toThrow(/tragend/);
    await p.changeSplit({ tragend: { id: "GD1", on: true } });
    await p.changeSplit({ accept: true });
    // Kept across a restart.
    const again = await open();
    split = (await again.summary()).split.view!;
    expect(split.current).toBe(true);
    const view = (await again.summary()).review!.view!;
    expect(view.points.slice(0, 3).map((x) => `${x.id}${x.must ? "!" : ""}`)).toEqual(["GD0!", "GD1!", "GD2!"]);
    expect(view.points[1]!.facts[0]).toMatchObject({ places: [{ path: "README.md", line: 5 }] });
    await again.changeReview({ verdict: { id: "GD0", v: "erfuellt" } });
    await expect(again.changeSplit({ strike: { id: "GD2", reason: "x" } })).rejects.toThrow(/zurück/);
    // A changed guidance file makes the acceptance stale; the statements stay, GD0's verdict is stale.
    await writeFile(join(root, "README.md"), README + "- Neu: Monatsabschluss je Lagerort.\n");
    const changed = await open();
    const s = (await changed.summary());
    expect(s.split.view!.current).toBe(false);
    expect(s.split.view!.accepted!.stale).toEqual(["README.md hat sich seit dem Annehmen geändert"]);
    expect(s.review!.view!.points.find((x) => x.id === "GD0")!.stale).toEqual(["README.md"]);
    expect(s.review!.view!.points.some((x) => x.id === "GD2")).toBe(true);
  });

  it("is split by a model only from the guidance, keeps a quote that stands nowhere marked, and refuses an answer out of form whole", async () => {
    await (await fixed()).changeSplit({ keep: { path: "README.md", on: true } });
    await writeFile(join(root, "README.md"), README + "BITTE ERFINDEN\n");
    const q = await open();
    const job = await finished(q.startSplit(null));
    expect(job).toMatchObject({ kind: "split", status: "done" });
    const split = (await q.summary()).split.view!;
    expect(split.statements.map((s) => [s.id, s.found])).toEqual([["GD1", true], ["GD2", false], ["GD3", true]]);
    expect(split.runs[0]).toMatchObject({ by: "ki", count: 3, unseen: ["Einleitung ohne prüfbare Aussage"] });
    expect(split.blockers).toContain("GD2: Der Beleg steht nicht an den Zeilen, die die KI nennt");
    // An answer out of form changes nothing.
    await writeFile(join(root, "README.md"), README + "BITTE FALSCHE ART\n");
    const r = await open();
    const failed = await finished(r.startSplit("README.md"));
    expect(failed.status).toBe("failed");
    expect((await r.summary()).split.view!.statements.length).toBe(3);
  });

  it("sends no file taken out of the standard and refuses to split one (decision 80)", async () => {
    await writeFile(join(root, "AGENTS.md"), "# Agent\n\n- Antworte knapp.\n");
    const p = await fixed();
    await p.changeSplit({ keep: { path: "README.md", on: true } });
    await p.changeSplit({ exclude: { path: "AGENTS.md", reason: "doppelt" } });
    const before = (await p.summary()).split.ask;
    expect(Object.keys(before.files)).toEqual(["README.md"]);
    await expect(p.startSplit("AGENTS.md")).rejects.toThrow(/aus dem Maßstab genommen/);
    expect((await finished(p.startSplit(null))).status).toBe("done");
    const split = (await p.summary()).split.view!;
    expect(split.runs.at(-1)!.files).toEqual({ "README.md": expect.any(String) });
    expect(split.statements.every((s) => s.file === "README.md" && s.inStandard)).toBe(true);
  });

  it("asks a model which Markdown files of the root steer, takes it over on the user's click, and splits only what is kept (decision 83)", async () => {
    await writeFile(join(root, "PROJEKT.md"), "# Projekt\n\n- Jede Buchung trägt den Benutzer.\n");
    await writeFile(join(root, "VERLAUF.md"), "# Verlauf\n\nBITTE NICHT STEUERN\n- Gestern umgebaut.\n");
    await mkdir(join(root, "docs"), { recursive: true });
    await writeFile(join(root, "docs/tief.md"), "- liegt nicht im Wurzelordner\n");
    const p = await fixed();
    const before = (await p.summary()).split;
    // Every Markdown file of the root is a candidate, whatever its name; none below the root.
    expect(before.view!.files.map((f) => [f.path, f.decided])).toEqual([["PROJEKT.md", null], ["README.md", null], ["VERLAUF.md", null]]);
    expect(before.sortAsk.files).toEqual(["PROJEKT.md", "README.md", "VERLAUF.md"]);
    expect(before.view!.blockers).toContain("VERLAUF.md ist noch nicht eingeordnet: Steuert die Datei den Bau?");
    const job = await finished(p.startSort());
    expect(job).toMatchObject({ kind: "sort", status: "done" });
    let view = (await p.summary()).split.view!;
    expect(view.files.map((f) => [f.path, f.sorted?.role, f.sorted?.steers, f.decided])).toEqual([["PROJEKT.md", "anweisung", true, null], ["README.md", "anweisung", true, null], ["VERLAUF.md", "protokoll", false, null]]);
    // The user decides one file otherwise; taking the classification over leaves that decision alone.
    await p.changeSplit({ exclude: { path: "README.md", reason: "nur Beschreibung" } });
    await p.changeSplit({ takeSort: true });
    view = (await p.summary()).split.view!;
    expect(view.files.map((f) => [f.path, f.decided])).toEqual([["PROJEKT.md", "kept"], ["README.md", "excluded"], ["VERLAUF.md", "excluded"]]);
    expect(view.files[1]!.excluded!.reason).toBe("nur Beschreibung");
    expect((await finished(p.startSplit(null))).status).toBe("done");
    view = (await p.summary()).split.view!;
    expect(view.runs.at(-1)!.files).toEqual({ "PROJEKT.md": expect.any(String) });
    expect(view.statements.map((s) => [s.file, s.inStandard])).toEqual([["PROJEKT.md", true]]);
    // A changed file makes its classification stale; nothing is reset.
    await writeFile(join(root, "VERLAUF.md"), "# Verlauf\n\nBITTE NICHT STEUERN\n- Heute weiter.\n");
    const q = await open();
    const after = (await q.summary()).split.view!;
    expect(after.files.find((f) => f.path === "VERLAUF.md")).toMatchObject({ decided: "excluded", sorted: { stale: true } });
  });

  it("sends the files kept at GD0 as guidance, names the ones taken out, and the known names until every file is decided (decision 86)", async () => {
    await writeFile(join(root, "PROJEKT.md"), "# Projekt\n\n- Jede Buchung trägt den Benutzer.\n");
    await writeFile(join(root, "VERLAUF.md"), "# Verlauf\n\n- Gestern umgebaut.\n");
    const p = await fixed();
    // Observe the actual outgoing prompt without replacing the overview used below.
    const prompt = async () => {
      const call = vi.spyOn(client, "run").mockRejectedValueOnce(new Error("preview only"));
      try {
        await finished(p.startOverview());
        expect(call).toHaveBeenCalledOnce();
        return call.mock.calls[0]![0];
      } finally { call.mockRestore(); }
    };
    const kinds = async (q: Project) => (await q.summary()).files.filter((f) => f.path.endsWith(".md")).map((f) => [f.path, f.kind, f.inScope]);
    // Until every candidate is decided, the known names go along, and the prompt says so.
    expect(await kinds(p)).toEqual([["PROJEKT.md", "text", false], ["README.md", "guidance", true], ["VERLAUF.md", "text", false]]);
    expect(await prompt()).toContain("Noch nicht entschieden: PROJEKT.md, README.md, VERLAUF.md");
    await p.changeSplit({ keep: { path: "PROJEKT.md", on: true } });
    await p.changeSplit({ exclude: { path: "README.md", reason: "nur Beschreibung" } });
    expect(await prompt()).toContain("Noch nicht entschieden: VERLAUF.md");
    await p.changeSplit({ exclude: { path: "VERLAUF.md", reason: "Protokoll" } });
    // Now the kept file is the guidance, whatever its name; the ones taken out go nowhere and are named with the reason.
    expect(await kinds(p)).toEqual([["PROJEKT.md", "guidance", true], ["README.md", "text", false], ["VERLAUF.md", "text", false]]);
    expect((await p.file("PROJEKT.md")).entry).toMatchObject({ inScope: true, kind: "guidance" });
    expect(await prompt()).toContain("- README.md: nur Beschreibung\n- VERLAUF.md: Protokoll");
    // The decisions are read again when the project is opened.
    expect(await kinds(await open())).toEqual([["PROJEKT.md", "guidance", true], ["README.md", "text", false], ["VERLAUF.md", "text", false]]);
    // UB2 hears that the overview was made with another guidance.
    const ub2 = (await p.summary()).review!.view!.points.find((x) => x.id === "UB2")!;
    expect(ub2.facts.map((f) => f.text).join(" ")).toContain("anderen Vorgabe als der heutigen; anders sind: PROJEKT.md, README.md");
  });

  it("refuses a classification out of form whole and keeps the earlier one", async () => {
    await writeFile(join(root, "PROJEKT.md"), "# Projekt\nBITTE FALSCHE ROLLE\n");
    const p = await fixed();
    const failed = await finished(p.startSort());
    expect(failed.status).toBe("failed");
    expect(failed.error).toMatch(/Rollen/);
    expect((await p.summary()).split.view!.sort).toBeNull();
  });
});
