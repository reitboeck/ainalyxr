import { judgeMet } from "./test-report.js";
import { unzip } from "./unzip.js";
import { execFileSync } from "node:child_process";
import { gitEnv } from "../src/git.js";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Connectors } from "../src/connectors.js";
import { Project, type Job } from "../src/project.js";
import { readJournal } from "../src/review-store.js";
import { ProjectStore, projectId } from "../src/store.js";

// Check points and closing: verdicts survive a restart, a question to a model is taken whole
// or not at all, and nothing is set before the classification is laid down.

const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
const run = { model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at: "2026-12-04T09:00:00.000Z" };
const answer = {
  L1: { aussage: "Ein Lagerbuch." }, L2: [], L3: [], L4: { aussage: "Ein Ordner." }, L5: [{ komponente: "Kern", dateien: ["kern/abgleich.py"] }],
  L6: [], L7: { beziehungen: [], wege: [] }, L8: [], sicherheit: { stufe: "mittel", grund: "x" }, nicht_gesehen: [],
};
let base = "";
let root = "";
const open = () => Project.open(root, client, { AINALYXR_DATA: join(base, "data") });
const review = async (p: Project) => (await p.summary()).review!;
function single(job: Job | Job[]): Job {
  if (Array.isArray(job)) throw new Error("Expected one check without groups");
  return job;
}
async function finished(job: Job | Promise<Job | Job[]>): Promise<Job> {
  const started = single(await job);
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
  base = await mkdtemp(join(tmpdir(), "ainalyxr-review-"));
  root = join(base, "project");
  await mkdir(join(root, "kern"), { recursive: true });
  await writeFile(join(root, "README.md"), "# Lager\nGleicht den Bestand ab.\n");
  await writeFile(join(root, "kern/abgleich.py"), "import requests\nrequests.get(url)\n");
});
afterEach(() => rm(base, { recursive: true, force: true }));

describe("the check points of a project", () => {
  it("keeps a changed external statement and its consequences across a restart and in the report", async () => {
    const p = await fixed();
    await p.changeReview({ outside: { id: "TE3", text: "Lauf A" } });
    await judgeMet(p, "TE3");
    await p.changeReview({ decide: { v: "darfnicht", reason: "Noch offen" } });
    await p.changeReview({ outside: { id: "TE3", text: "Lauf B" } });
    const v = (await (await open()).report([])).summary.review!.view!;
    expect(v.points.find((x) => x.id === "TE3")).toMatchObject({ outside: { text: "Lauf B" }, verdict: "erfuellt", stale: [expect.stringContaining("Beleg")] });
    expect(v.decision?.stale.join(" ")).toContain("TE3");
    expect(JSON.stringify(v.decision)).not.toContain("Lauf A");
    const h = await p.states();
    const diff = await p.compare({ ...h, left: h.states[0]!.id, right: null });
    expect(diff.right.reasons).toContainEqual({ kind: "outside", value: "TE3" });
    expect(diff.points.find((x) => x.id === "TE3")).toMatchObject({ evidence: true, reasons: [{ kind: "outsideChanged" }] });
    expect(JSON.stringify(diff)).not.toMatch(/Lauf A|Lauf B/);
  });

  it("retains a human verdict and flags a subsequent deviation until the point is judged again", async () => {
    const p = await fixed();
    const verdict = { verdict: { id: "MA1", v: "erfuellt" } };
    await p.changeReview(verdict);
    expect((await finished(p.startCheck(["MA1"]))).status).toBe("done");
    const again = await open();
    const ma1 = async () => (await again.report([])).summary.review!.view!.points.find((x) => x.id === "MA1")!;
    expect(await ma1()).toMatchObject({ newDeviation: true, verdict: "erfuellt", stale: [] });
    await again.changeReview(verdict);
    expect((await ma1()).newDeviation).toBe(false);
  });

  it("marks the decision stale when a mandatory documentation verdict loses evidence outside the code scope", { timeout: 15000 }, async () => {
    await mkdir(join(root, "docs"));
    await writeFile(join(root, "docs/user.md"), "# Lager");
    const p = await fixed();
    await p.changeClassification({ fix: false });
    await p.changeClassification({ answer: { id: "S10", value: "hoch" } });
    await p.changeClassification({ confirm: [{ id: "S10" }] });
    await p.changeClassification({ fix: true });
    for (const point of (await review(p)).view!.points.filter((x) => x.must)) {
      await p.changeReview({ verdict: { id: point.id, v: "risiko", reason: "Geprüft." } });
    }
    await p.changeReview({ decide: { v: "darf", reason: "Geprüft." } });
    await writeFile(join(root, "docs/user.md"), "# Lager und Export");
    const v = (await review(await open())).view!;
    expect(v.rule.blocking).toContain("DO1");
    expect(v.decision!.stale.length).toBeGreaterThan(0);
  });

  it("invalidates the verdict for a new network site even when S3 was already yes", async () => {
    await writeFile(join(root, "extra.py"), "x = 0\n");
    const p = await fixed();
    await p.changeReview({ verdict: { id: "CX2", v: "erfuellt" } });
    await p.changeReview({ verdict: { id: "MI1", v: "erfuellt" } });
    await p.saveState("Before added access");
    await writeFile(join(root, "extra.py"), "import requests\nrequests.get(url)\n");
    const updated = await open();
    const h = await updated.states();
    const diff = await updated.compare({ ...h, left: h.states[0]!.id, right: null });
    const extra = diff.files.find((f) => f.path === "extra.py")!.id;
    expect(diff.points.find((x) => x.id === "CX2")).toMatchObject({ files: [extra], reasons: [{ kind: "file", path: "extra.py" }] });
    expect(diff.points.find((x) => x.id === "MI1")).toMatchObject({ retained: true, files: [] });
    const v = (await review(await open())).view!;
    expect(v.points.find((x) => x.id === "MI1")!.stale).toEqual([]);
    expect(v.points.find((x) => x.id === "CX2")!.stale).toEqual(["extra.py"]);
    expect(v.rule.blocking).toContain("CX2");
  });

  it("keeps all documentation hashes even beyond three visible places and detects a changed selection", async () => {
    await mkdir(join(root, "docs"));
    for (const name of ["a", "b", "c", "d"]) await writeFile(join(root, "docs", name + ".md"), "# Lager\n");
    const p = await fixed();
    const judge = { verdict: { id: "DO1", v: "erfuellt" } };
    await p.changeReview(judge);
    await writeFile(join(root, "docs/d.md"), "# Auslieferung\n");
    const again = await open();
    const point = async () => (await review(again)).view!.points.find((x) => x.id === "DO1")!;
    expect((await point()).stale).toEqual(["docs/d.md"]);
    await again.changeReview(judge);
    await again.saveState("Before deselection");
    await again.changeReview({ docs: { path: "docs/a.md", reason: "Nur Entwurf" } });
    const h = await again.states();
    const diff = await again.compare({ ...h, left: h.states[0]!.id, right: null });
    const f = diff.files.find((f) => f.path === "docs/a.md")!;
    expect(f).toMatchObject({ change: "same", docs: true, docSelected: false });
    expect(diff.docs).toEqual([f.id]);
    expect(diff.points.find((x) => x.id === "DO1")?.files).toContain(f.id);
    expect((await point()).stale).toEqual(["docs/a.md"]);
  });

  it("does not count a whole answer for a scope that now contains another source file", async () => {
    const p = await fixed();
    expect((await finished(p.startCheck(["MA1"]))).status).toBe("done");
    await writeFile(join(root, "extra.py"), "x = 1\n");
    const v = (await review(await open())).view!;
    expect(v.points.find((x) => x.id === "MA1")).toMatchObject({ answered: false, answer: { stale: ["extra.py"] } });
  });

  it("keeps a decision stale after fixing a different classification with unchanged files and verdicts", async () => {
    const p = await fixed();
    for (const point of (await review(p)).view!.points.filter((x) => x.must)) {
      await p.changeReview({ verdict: { id: point.id, v: "risiko", reason: "Akzeptiert." } });
    }
    await p.changeReview({ decide: { v: "darf", reason: "Geprüft." } });
    expect((await review(await open())).view!.decision?.stale).toEqual([]);
    await p.changeClassification({ fix: false });
    await p.changeClassification({ answer: { id: "S10", value: "hoch" } });
    await p.changeClassification({ confirm: [{ id: "S10" }] });
    await p.changeClassification({ fix: true });
    const v = (await review(await open())).view!;
    expect(v.need).toBe("hoch");
    expect(v.decision).toMatchObject({ v: "darf", need: "normal" });
    expect(v.decision!.stale.length).toBeGreaterThan(0);
  });

  it("marks a bulk-confirmed MI2 stale when a previously import-free file closes a cycle", async () => {
    await writeFile(join(root, "a.py"), "import b\n");
    await writeFile(join(root, "b.py"), "x = 1\n");
    const p = await fixed();
    await p.changeReview({ bulk: ["MI2"] });
    const point = async () => (await review(await open())).view!.points.find((x) => x.id === "MI2")!;
    expect(await point()).toMatchObject({ verdict: "erfuellt", stale: [] });
    await writeFile(join(root, "b.py"), "import a\n");
    const changed = await point();
    expect(changed.facts[0]!.text).toContain("a.py → b.py");
    expect(changed.stored?.bulk).toBe(true);
    expect(changed.stale).toEqual(["b.py"]);
  });

  it("does not offer bulk confirmation when a TypeScript alias leaves the graph incomplete", async () => {
    await writeFile(join(root, "tsconfig.json"), JSON.stringify({ compilerOptions: { paths: { "@/*": ["./*"] } } }));
    await writeFile(join(root, "a.ts"), 'import "@/b";\n');
    await writeFile(join(root, "b.ts"), 'import "./a";\n');
    const p = await fixed();
    const point = (await review(p)).view!.points.find((x) => x.id === "MI2")!;
    expect(point.verdict).toBe("offen");
    expect(point.facts.flatMap((f) => f.places)).toContainEqual({ path: "a.ts", line: 1 });
    await expect(p.changeReview({ bulk: ["MI2"] })).rejects.toThrow(/einzeln/);
  });

  it("are there only once the classification is laid down", async () => {
    const p = await open();
    await p.setThreat("ki-fehler");
    await p.importOverview(answer, run);
    expect((await review(p)).view).toBeNull();
    await expect(p.changeReview({ verdict: { id: "MA1", v: "erfuellt" } })).rejects.toThrow(/festgelegt/);
    await expect(p.startCheck(["MA1"])).rejects.toThrow(/festgelegt/);
  });

  it("keep the user's verdicts across a restart, with role-free date and reason", async () => {
    let p = await fixed();
    const v = (await review(p)).view!;
    expect(v.points[0]).toMatchObject({ id: "GD0", must: true });
    expect(v.rule.holds).toBe(false);
    await p.changeReview({ verdict: { id: "CX2", v: "risiko", reason: "Nur intern." } });
    await expect(p.changeReview({ verdict: { id: "CX2", v: "na" } })).rejects.toThrow(/Begründung/);
    await expect(p.changeReview({ unbekannt: 1 })).rejects.toThrow(/Unbekannte Änderung/);
    p = await open();
    expect((await review(p)).view!.points.find((x) => x.id === "CX2")).toMatchObject({ verdict: "risiko", stored: { reason: "Nur intern.", prev: { v: "offen" } } });
    const listed = await new ProjectStore(join(base, "data")).describe(projectId(root));
    expect(listed.review).toEqual({ verdicts: 1, decision: null });
  });

  it("take a model's answer whole, with its findings and checked places, and refuse an incomplete one", async () => {
    const p = await fixed();
    await p.setChoice({ provider: "claude", model: "m", effort: null }).catch(() => undefined);
    const job = await finished(p.startCheck(["MA1", "NA1"]));
    expect(job).toMatchObject({ kind: "check", target: "MA1, NA1", status: "done" });
    const v = (await review(p)).view!;
    expect(v.points.find((x) => x.id === "MA1")).toMatchObject({ answer: { deviation: "ja", with: ["NA1"] }, findings: [{ n: 1, v: "offen", places: [{ path: "kern/abgleich.py", status: "ok" }] }] });
    expect(v.points.find((x) => x.id === "NA1")?.answer).toMatchObject({ deviation: "nein", unseen: ["Laufzeit"] });
    await writeFile(join(root, "README.md"), "# Lager\nBITTE UNVOLLSTÄNDIG\n");
    const again = await open();
    const failed = await finished(again.startCheck(["DF1", "RE2"]));
    expect(failed).toMatchObject({ status: "failed", error: expect.stringMatching(/RE2.*unvollständig/) });
    expect((await review(again)).view!.points.find((x) => x.id === "DF1")?.answer).toBeNull();
    const last = (await readJournal(join(base, "data", "projects", projectId(root)))).entries.at(-1);
    expect(last).toMatchObject({ kind: "failed", job: failed.id, incomplete: { points: ["DF1", "RE2"] }, observations: [], answers: [] });
    await expect(again.startCheck(["TE3"])).rejects.toThrow(/keiner KI vorgelegt/);
    await expect(again.startCheck(["SE1"])).rejects.toThrow(/kein Prüfpunkt/);
  });

  it("send no note of the reviewer to a model", async () => {
    const p = await fixed();
    await p.changeNotes({ add: { anchor: { kind: "point", id: "MA1" }, text: "BITTE SCHEITERN" } });
    expect(await finished(p.startCheck(["MA1"]))).toMatchObject({ status: "done" });
  });

  it("refuse a damaged file of the review and write nothing over it", async () => {
    const p = await fixed();
    const file = join(base, "data", "projects", projectId(root), "review.json");
    await writeFile(file, "{ kaputt");
    expect((await review(p))).toMatchObject({ view: null, error: expect.stringMatching(/kein gültiges JSON/) });
    await expect(p.changeReview({ verdict: { id: "MA1", v: "erfuellt" } })).rejects.toThrow(/JSON/);
    expect(await readFile(file, "utf8")).toBe("{ kaputt");
  });
});

describe("findings as text for the agent (decision 75)", () => {
  it("builds the text of the findings chosen, stores nothing, and refuses a malformed request", async () => {
    const p = await fixed();
    await finished(p.startCheck(["MA1", "NA1"]));
    const [finding] = (await review(p)).view!.findings;
    const file = join(base, "data", "projects", projectId(root), "review.json");
    const before = await readFile(file, "utf8");
    const h = await p.handover({ findings: [finding!.id], verdicts: true });
    expect(h.given).toEqual(["B1"]);
    expect(h.text).toContain("B1 zu MA1");
    expect(h.text).toContain("Stellen: kern/abgleich.py");
    expect(h.text).toContain("Urteil des Prüfers zum Befund: offen.");
    expect(await readFile(file, "utf8")).toBe(before);
    await expect(p.handover({ findings: "B1", verdicts: true })).rejects.toThrow(/als Liste/);
    await expect(p.handover({ findings: [], verdicts: false })).rejects.toThrow(/Kein Befund/);
  });
});

describe("tests and documentation (decisions 87, 88)", () => {
  it("recognises when an unchanged manifest moves from read to excluded", async () => {
    await mkdir(join(root, "lib"));
    await writeFile(join(root, "requirements.txt"), "flask==1.0\n");
    await writeFile(join(root, "lib/requirements.txt"), "requests==1.0\n");
    const p = await fixed();
    await p.changeReview({ verdict: { id: "SC1", v: "erfuellt" } });
    await p.setScope({ ...p.scope, excludedDirs: ["lib"] });
    const sc = (await review(p)).view!.points.find((x) => x.id === "SC1")!;
    expect(sc.facts.some((f) => f.text.includes("lib/requirements.txt"))).toBe(true);
    expect(sc.stale.length).toBeGreaterThan(0);
  });

  it("distinguishes tests known by name from tests in scope, even with no file edits", async () => {
    await mkdir(join(root, "tests"));
    await writeFile(join(root, "tests/test_abgleich.py"), "from kern import abgleich\n");
    const p = await fixed();
    for (const id of ["TE1", "TE3", "TE4", "TE5", "TE6"]) await judgeMet(p, id, ["kern/abgleich.py"]);
    await p.setScope({ ...p.scope, excludedDirs: ["tests"] });
    const v = (await review(p)).view!;
    expect(v.points.find((x) => x.id === "TE3")!.stale).toEqual([]);
    expect(v.points.filter((x) => x.stale.length).map((x) => x.id)).toEqual(["TE1", "TE4", "TE5", "TE6"]);
  });

  it("read the tests without running them, and ask about the documentation on its own, with the documentation in place of the code", async () => {
    await mkdir(join(root, "tests"), { recursive: true });
    await writeFile(join(root, "tests/test_abgleich.py"), "from kern import abgleich\n\ndef test_x():\n    abgleich.run()\n");
    await mkdir(join(root, "docs"), { recursive: true });
    await writeFile(join(root, "docs/hilfe.md"), "# Hilfe\n\nDer Abgleich vergleicht den Bestand.\n");
    const p = await fixed();
    let r = await review(p);
    // README.md goes along as guidance by its name while GD0 is open, so it is no documentation.
    expect(r.docs).toEqual({ files: ["docs/hilfe.md"], out: [] });
    const te5 = r.view!.points.find((x) => x.id === "TE5")!;
    expect(te5.facts.map((f) => f.text).join(" ")).toContain("Eine Testdatei enthält Tests, aber keine erkennbare Prüfung");
    expect(r.view!.points.find((x) => x.id === "TE4")).toMatchObject({ notAsked: expect.stringContaining("von außen") });
    await expect(p.startCheck(["DO1", "MA1"])).rejects.toThrow(/für sich gefragt/);
    expect((await finished(p.startCheck(["DO1", "DO2"]))).status).toBe("done");
    r = await review(p);
    const do1 = r.view!.points.find((x) => x.id === "DO1")!;
    expect(do1.answer).toMatchObject({ deviation: "ja", stale: [] });
    expect(r.view!.findings.find((f) => f.point === "DO1")!.places[0]).toMatchObject({ path: "docs/hilfe.md", status: "ok" });
    const finding = do1.findings[0]!.id;
    expect((await p.challengeAsk(finding)).files).toEqual(["docs/hilfe.md"]);
    // Taking the file out changes the basis: the answer is stale, nothing is reset.
    await p.changeReview({ docs: { path: "docs/hilfe.md", reason: "nur ein Entwurf" } });
    r = await review(p);
    expect(r.docs).toEqual({ files: [], out: [{ path: "docs/hilfe.md", reason: "nur ein Entwurf" }] });
    await expect(p.challengeAsk(finding)).rejects.toThrow(/Fundstellen/);
    expect(r.view!.points.find((x) => x.id === "DO1")!.answer!.stale).toEqual(["docs/hilfe.md"]);
    await p.changeReview({ docs: { path: "docs/hilfe.md", reason: null } });
    expect((await review(await open())).docs).toEqual({ files: ["docs/hilfe.md"], out: [] });
  });
});

describe("a hint taken over from a file comment (decision 77)", () => {
  it("rejects a hint after the claims sent with the comment changed", async () => {
    const p = await fixed();
    expect((await finished(p.startExplain("kern/abgleich.py"))).status).toBe("done");
    await p.importOverview({ ...answer, L1: { aussage: "Anderer Zweck" } }, run);
    await expect(p.changeReview({ takeOver: { path: "kern/abgleich.py", index: 0, point: "MA1" } })).rejects.toThrow(/Kontext/);
  });

  it("becomes a finding at the chosen point, with the comment's checked place, and can be withdrawn while open", async () => {
    const p = await fixed();
    expect((await finished(p.startExplain("kern/abgleich.py"))).status).toBe("done");
    await p.changeReview({ takeOver: { path: "kern/abgleich.py", index: 0, point: "MA1" } });
    const [f] = (await review(p)).view!.findings;
    expect(f?.detail).toBeUndefined();
    expect((await p.challengeAsk(f!.id)).files).toEqual(["kern/abgleich.py"]);
    expect(f).toMatchObject({
      n: 1, point: "MA1", text: "Die Adresse kommt ungeprüft von außen.", v: "offen", stale: false, earlier: false,
      places: [{ path: "kern/abgleich.py", lines: [2, 2], quote: "requests.get(url)", status: "ok" }],
      from: { path: "kern/abgleich.py", index: 0, at: (await p.file("kern/abgleich.py")).explanation!.run.at },
    });
    await expect(p.changeReview({ takeOver: { path: "kern/abgleich.py", index: 0, point: "MA1" } })).rejects.toThrow(/schon als B1/);
    await expect(p.changeReview({ takeOver: { path: "kern/abgleich.py", index: 1, point: "MA1" } })).rejects.toThrow(/keine geprüfte Fundstelle/);
    await expect(p.changeReview({ takeOver: { path: "kern/abgleich.py", index: 5, point: "MA1" } })).rejects.toThrow(/gibt es im Kommentar/);
    await expect(p.changeReview({ takeOver: { path: "README.md", index: 0, point: "MA1" } })).rejects.toThrow(/gibt es im Kommentar/);
    // A new answer to the point leaves it standing; open, it can be withdrawn.
    await finished(p.startCheck(["MA1"]));
    const after = (await review(p)).view!.findings;
    expect(after.filter((x) => x.from)).toHaveLength(1);
    await p.changeReview({ withdraw: { id: f!.id } });
    expect((await review(p)).view!.findings.some((x) => x.id === f!.id)).toBe(false);
    const history = (await (await open()).reviewHistory()).findings.filter((x) => x.finding.id === f!.id);
    expect(history.map((x) => x.kind)).toEqual(["takeOver", "withdraw"]);
    expect(history[1]).toMatchObject({ removed: true, finding: { text: f!.text, places: f!.places, from: f!.from } });
    const dir = join(base, "data", "projects", projectId(root));
    const { history: refs } = await readJournal(dir);
    const pack = await new ProjectStore(join(base, "data")).export(projectId(root));
    for (const ref of refs) expect(pack.data.includes("daten/historie/objekte/" + ref.hash + ".json")).toBe(true);
  });

  it("is refused once the file changed since its comment, and a taken finding then shows as stale", async () => {
    const p = await fixed();
    expect((await finished(p.startExplain("kern/abgleich.py"))).status).toBe("done");
    await p.changeReview({ takeOver: { path: "kern/abgleich.py", index: 0, point: "MA1" } });
    await writeFile(join(root, "kern/abgleich.py"), "import requests\nrequests.get(url, timeout=5)\n");
    const q = await open();
    expect((await review(q)).view!.findings[0]).toMatchObject({ stale: true, v: "offen" });
    await expect(q.changeReview({ takeOver: { path: "kern/abgleich.py", index: 0, point: "NA1" } })).rejects.toThrow(/seit ihrem Kommentar geändert/);
  });
});

describe("findings between review states", () => {
  it("accepts a new answer when replacing a legacy answer is the first write", async () => {
    const p = await fixed();
    await finished(p.startCheck(["MA1"]));
    const dir = join(base, "data", "projects", projectId(root));
    const previous = (await readJournal(dir)).current;
    await writeFile(join(dir, "review.json"), JSON.stringify(previous));
    await rm(join(dir, "historie"), { recursive: true });
    const q = await open();
    expect((await q.states()).legacy).toBe(true);
    const job = await finished(q.startCheck(["MA1"]));
    expect(job.status).toBe("done");
    const { entries, current } = await readJournal(dir);
    expect(entries.map((e) => e.kind)).toEqual(["legacy", "answer"]);
    expect(entries[1]?.removed).toEqual([previous.findings[0]!.id]);
    expect(current.findings.map((f) => f.n)).toEqual([2]);
  });

  it("keeps two successive open observations with the same title distinct even after a restart", async () => {
    const p = await fixed();
    await p.saveState("A");
    for (let i = 0; i < 2; i++) expect((await finished(p.startCheck(["MA1"]))).status).toBe("done");
    await p.saveState("B");
    const again = await open();
    const [b, a] = (await again.states()).states;
    expect((await again.reviewHistory(a!.id)).findings).toEqual([]);
    const timeline = await again.reviewHistory(b!.id);
    const original = timeline.findings.filter((x) => !x.removed).map((x) => x.finding);
    expect(original.map((x) => x.n)).toEqual([1, 2]);
    expect(original[0]!.text).toBe(original[1]!.text);
    expect(original[0]!.id).not.toEqual(original[1]!.id);
    expect(original[0]!.cited?.["kern/abgleich.py"]).toHaveLength(64);
    expect(timeline.findings.filter((x) => x.removed).map((x) => x.finding.id)).toEqual([original[0]!.id]);
    expect(timeline.state!.result.findings.map((x) => x.id)).toEqual([original[1]!.id]);
  });

  it("freezes an outstanding call and keeps its result out of the earlier state", async () => {
    await writeFile(join(root, "README.md"), "# Lager\nBITTE LANGSAM\n");
    const p = await fixed();
    const job = single(await p.startCheck(["MA1"]));
    const q = await open();
    await q.changeReview({ decide: { v: "darfnicht", reason: "Noch offen" } });
    expect((await finished(job)).status).toBe("done");
    await q.saveState("B");
    const [b, a] = (await q.states()).states;
    expect(a).toMatchObject({ pending: 1, pendingChecks: [{ points: ["MA1"], group: null }], findings: 0 });
    expect((await q.reviewHistory(a!.id)).state!.pending).toMatchObject([{ id: job.id, points: ["MA1"] }]);
    expect(b).toMatchObject({ pending: 0, findings: 1 });
  });

  it("records a cancelled check without an answer or a finding and leaves the pending state intact", async () => {
    await writeFile(join(root, "README.md"), "# Lager\nBITTE LANGSAM\n");
    const p = await fixed();
    const job = single(await p.startCheck(["MA1"]));
    await p.saveState("A");
    expect(p.cancel(job.id)).toBe(true);
    expect((await finished(job)).status).toBe("cancelled");
    const journal = await readJournal(join(base, "data", "projects", projectId(root)));
    expect(journal.entries[0]!.state?.pending).toMatchObject([{ id: job.id }]);
    expect(journal.entries[1]).toMatchObject({ kind: "cancelled", job: job.id, answers: [], observations: [], incomplete: { points: ["MA1"] } });
    expect(journal.current.answers).toEqual({});
    expect((await p.reviewHistory()).findings).toEqual([]);
  });

  it("keeps a late answer in history without replacing a newer answer from another window", async () => {
    await writeFile(join(root, "README.md"), "# Lager\nBITTE LANGSAM\n");
    const p = await fixed();
    const late = single(await p.startCheck(["MA1"]));
    await writeFile(join(root, "README.md"), "# Lager\nNeu\n");
    const q = await open();
    expect((await finished(q.startCheck(["MA1"]))).status).toBe("done");
    const active = (await review(q)).view!.findings;
    expect(await finished(late)).toMatchObject({ status: "done", historyOnly: true });
    expect((await review(q)).view!.findings).toEqual(active);
    const entries = (await readJournal(join(base, "data", "projects", projectId(root)))).entries;
    expect(entries.at(-1)).toMatchObject({ kind: "late", lateReason: "superseded", job: late.id, observations: [{ n: 2 }], removed: [] });
  });
});

// A cycle change before handover would stop the call. Let the stand-in finish,
// then make the change before delivering its answer to the running job.
async function lateAnswer<T>(start: () => Promise<Job | Job[]>, change: () => Promise<T>): Promise<T> {
  const run = client.run.bind(client);
  let snapshot: { value: T } | undefined;
  const held = vi.spyOn(client, "run").mockImplementationOnce(async (...args) => {
    const answer = await run(...args);
    snapshot = { value: await change() };
    return answer;
  });
  try {
    expect(await finished(start())).toMatchObject({ status: "done", historyOnly: true });
    if (!snapshot) throw new Error("Expected a change before delivery");
    return snapshot.value;
  } finally {
    held.mockRestore();
  }
}

describe("follow-up cycles (94, 96)", () => {
  const directory = () => join(base, "data", "projects", projectId(root));
  const place = { kind: "place", path: "kern/abgleich.py", line: 2 };
  async function begin() {
    const p = await fixed();
    await p.changeReview({ verdict: { id: "MA1", v: "erfuellt" } });
    await finished(p.startCheck(["MA1"]));
    const finding = (await review(p)).view!.findings[0]!.id;
    await p.changeReview({ finding: { id: finding, v: "stimmt" } });
    await p.changeReview({ decide: { v: "darfnicht", reason: "A" } });
    const reference = (await p.states()).states[0]!.id;
    await p.changeCycle({ kind: "start", reference });
    return { p, finding, reference };
  }

  it("binds a single countercheck to its preview, without sending human judgements or changing the verdict", async () => {
    const { p, finding } = await begin();
    const before = await p.challengeAsk(finding);
    expect(before.files.sort()).toEqual(["README.md", "kern/abgleich.py"]);
    expect(before.estimate.inputTokens).toBeGreaterThan(0);
    await p.changeReview({ outside: { id: "MA1", text: "do-not-send-evidence" } });
    await p.changeReview({ finding: { id: finding, v: "stimmt", reason: "do-not-send-judgement" } });
    await finished(p.startFollowUp({ kind: "befund", finding }, "do-not-send-discussion"));
    await expect(p.startChallenge(finding, before.token)).rejects.toThrow();
    expect(p.jobList().filter((j) => j.kind === "challenge")).toHaveLength(0);
    const preview = await p.challengeAsk(finding);
    const prior = (await review(p)).view!;
    expect((await finished(p.startChallenge(finding, preview.token))).status).toBe("done");
    const now = (await review(await open())).view!;
    expect(now.rule).toEqual(prior.rule);
    expect(now.findings[0]).toMatchObject({ v: "stimmt", detail: { weg: "Abgleich" }, challenges: [{
      status: "done", stale: false, answer: { result: "widerspruch", text: "Abgleich an der Gegenstelle.", supported: true },
    }] });
    await expect(p.changeReview({ verdict: { id: "MA1", v: "erfuellt" } })).rejects.toThrow();
    await p.changeReview({ finding: { id: finding, v: "stimmtnicht", reason: "Prüfer hat den Weg ausgeschlossen" } });
    await p.changeReview({ decide: { v: "darfnicht", reason: "Andere Punkte" } });
    const report = await p.report([]);
    expect(report.calls.some((c) => c.prompt === "challenge")).toBe(true);
    expect(report.summary.cycleReport?.result?.findings[0]?.observations[0]).toMatchObject({
      reason: "Prüfer hat den Weg ausgeschlossen", challenge: { answer: { supported: true } },
    });
    expect((await p.reviewHistory()).findings.some((r) => r.challenge?.status === "done")).toBe(true);
    await writeFile(join(root, "README.md"), "# Anderer Stand");
    const q = await open();
    await q.importOverview(answer, run);
    const c = (await q.summary()).classification!;
    if (!c.fixed) {
      await q.changeClassification({ confirm: c.rows.filter((x) => x.status !== "confirmed").map(({ id }) => ({ id })) });
      await q.changeClassification({ fix: true });
    }
    expect((await review(q)).view!.findings[0]!.challenges![0]!.stale).toBe(true);
    expect((await q.summary()).cycleReport).toEqual(report.summary.cycleReport);
  });

  it("keeps discarded counterchecks out of the findings and reports the failed attempt", async () => {
    await writeFile(join(root, "README.md"), "BITTE GEGENPROBE UNVOLLSTÄNDIG");
    const { p, finding } = await begin();
    const job = await finished(p.startChallenge(finding, (await p.challengeAsk(finding)).token));
    expect(job.status).toBe("failed");
    const summary = await p.summary();
    const attempt = summary.review?.view?.findings[0]?.challenges?.[0];
    expect(attempt?.status).toBe("failed");
    expect(attempt?.answer).toBeUndefined();
    expect(summary.cycle?.coverage?.find((x) => x.point === "MA1")?.interrupted).toEqual([]);
    expect(summary.cycleReport?.result?.findings[0]?.observations[0]?.blocked).toBe(true);
  });

  it("keeps the first accepted result when another host finishes the same countercheck later", async () => {
    const { p, finding } = await begin();
    const q = await open();
    const [a, b] = await Promise.all([p.challengeAsk(finding), q.challengeAsk(finding)]);
    const jobs = await Promise.all([p.startChallenge(finding, a.token), q.startChallenge(finding, b.token)]);
    const results = await Promise.all(jobs.map(finished));
    expect(results.map((j) => j.status)).toEqual(["done", "done"]);
    expect(results.filter((j) => j.historyOnly)).toHaveLength(1);
    const summary = await p.summary();
    const attempts = summary.review!.view!.findings[0]!.challenges!;
    expect(attempts.map((a) => a.status)).toEqual(["done", "late"]);
    expect(summary.cycleReport!.result!.findings[0]!.observations[0]!.challenge).toEqual(attempts[0]);
  });

  it("keeps a countercheck historical when a whole cycle starts and ends while it runs", async () => {
    const { p, finding, reference } = await begin();
    await p.changeCycle({ kind: "end", reason: "Pause" });
    const preview = await p.challengeAsk(finding);
    await lateAnswer(() => p.startChallenge(finding, preview.token), async () => {
      await p.changeCycle({ kind: "start", reference });
      await p.changeCycle({ kind: "end", reason: "Nur Sichtung" });
    });
    expect((await review(p)).view!.findings[0]!.challenges).toMatchObject([{ stale: true, status: "late" }]);
  });

  it("does not apply a countercheck to the next cycle, even at the same point", async () => {
    const { p, finding, reference } = await begin();
    const preview = await p.challengeAsk(finding);
    const closed = await lateAnswer(() => p.startChallenge(finding, preview.token), async () => {
      await p.changeCycle({ kind: "end", reason: "Pause" });
      const report = (await p.summary()).cycleReport!;
      await p.changeCycle({ kind: "start", reference });
      return report;
    });
    expect(closed.result?.running).toEqual([{ points: ["MA1"], group: null, challenge: 1 }]);
    expect((await p.summary(closed.cycle.id)).cycleReport).toEqual(closed);
    expect((await review(p)).view!.findings[0]!.challenges).toMatchObject([{ stale: true, status: "late" }]);
    const current = (await p.summary()).cycleReport!;
    expect(current.cycle.id).not.toBe(closed.cycle.id);
    expect(current.result!.findings[0]!.observations[0]!.challenge).toBeUndefined();
    const second = await p.startChallenge(finding, (await p.challengeAsk(finding)).token);
    expect(p.cancel(second.id)).toBe(true);
    expect((await finished(second)).status).toBe("cancelled");
    expect((await review(p)).view!.findings[0]!.challenges?.at(-1)?.status).toBe("cancelled");
  });

  it("keeps the reference fixed across reopen, preserves judgements and closes atomically with a new decision", async () => {
    const { p, reference } = await begin();
    const q = await open();
    expect((await q.summary()).cycle?.active.reference).toBe(reference);
    expect((await review(q)).view?.decision).toBeNull();
    expect((await review(q)).view?.points.find((p) => p.id === "MA1")?.stored?.v).toBe("erfuellt");
    await expect(p.changeCycle({ kind: "start", reference })).rejects.toThrow();
    await expect(p.changeCycle({ kind: "end", reason: "  " })).rejects.toThrow();
    await q.changeReview({ decide: { v: "darfnicht", reason: "B" } });
    const result = await p.summary();
    expect(result.cycle).toBeNull();
    expect(result.cycles.at(-1)).toMatchObject({ action: { kind: "darfnicht" }, outstanding: expect.arrayContaining(["MA1"]) });
    expect(result.history.states).toHaveLength(2);
    expect((await p.reviewHistory(reference)).state?.result.decision?.reason).toBe("A");
    expect((await p.reviewHistory(result.history.states[0]!.id)).state?.result.decision?.reason).toBe("B");
  });

  it("requires a checked place, preserves the original judgement and detects a human-confirmed recurrence in C", { timeout: 15000 }, async () => {
    const { p, finding, reference } = await begin();
    const a = (await p.reviewHistory(reference)).state;
    const repair = { kind: "repair", finding, reason: "Geprüft", proof: place };
    for (const proof of [{ ...place, line: 99 }, { ...place, path: "../outside" }, { kind: "removed", path: place.path, callers: "alle" }]) {
      await expect(p.changeCycle({ ...repair, proof })).rejects.toThrow();
    }
    await p.changeCycle(repair);
    const repaired = (await review(p)).view!;
    expect(repaired.findings[0]).toMatchObject({ v: "stimmt", fixed: true });
    expect(repaired.points.find((x) => x.id === "MA1")!.verdict).toBe("offen");
    await p.changeReview({ verdict: { id: "MA1", v: "erfuellt" } });
    await p.changeReview({ decide: { v: "darfnicht", reason: "B" } });
    const b = (await p.states()).states[0]!.id;
    const q = await open();
    await q.changeCycle({ kind: "start", reference: b });
    expect((await review(q)).view!.points.find((x) => x.id === "MA1")!.verdict).toBe("erfuellt");
    await finished(q.startCheck(["MA1"]));
    const row = async () => (await q.summary()).cycle!.findings[1]!;
    const candidate = await row();
    const observation = candidate.finding.id;
    expect(candidate).toMatchObject({ previous: false, candidates: [finding], recurrence: "possible" });
    await expect(q.changeCycle({ kind: "link", observation, target: observation })).rejects.toThrow();
    await q.changeCycle({ kind: "link", observation, target: finding });
    expect(await row()).toMatchObject({ recurrence: "possible", finding: { v: "offen" } });
    await expect(q.changeCycle({ kind: "link", observation, target: finding })).rejects.toThrow();
    await q.changeReview({ finding: { id: observation, v: "stimmt" } });
    expect((await row()).recurrence).toBe("confirmed");
    expect((await q.summary()).cycleReport?.result?.findings).toMatchObject([{ outcome: "confirmed" }]);
    expect((await review(q)).view!.points.find((x) => x.id === "MA1")!.verdict).toBe("nicht");
    await q.changeCycle({ ...repair, finding: observation });
    expect((await review(q)).view!.findings.every((f) => f.fixed)).toBe(true);
    await q.changeCycle({ kind: "unlink", observation, reason: "Andere Ursache" });
    expect((await review(q)).view!.findings.map((f) => f.fixed)).toEqual([false, false]);
    expect((await q.reviewHistory(reference)).state).toEqual(a);
    expect((await q.reviewHistory(b)).state?.assessment?.findings[0]?.fixed).toBe(true);
  });

  it("keeps A, the fix in B and the recurrence in C intact when D changes the guidance and confirms another fix", async () => {
    const { p, finding, reference } = await begin();
    const repair = { kind: "repair", finding, reason: "Kontrolliert", proof: place };
    await p.changeCycle(repair);
    await p.changeReview({ decide: { v: "darfnicht", reason: "B" } });
    const b = (await p.summary()).cycleReport!;
    const q = await open();
    await q.changeCycle({ kind: "start", reference: (await q.states()).states[0]!.id });
    await finished(q.startCheck(["MA1"]));
    const observation = (await review(q)).view!.findings[1]!.id;
    await q.changeCycle({ kind: "link", observation, target: finding });
    await q.changeReview({ finding: { id: observation, v: "stimmt" } });
    await q.changeReview({ decide: { v: "darfnicht", reason: "C" } });
    const c = (await q.summary()).cycleReport!;
    expect(c.result?.findings).toMatchObject([{ outcome: "confirmed" }]);
    await writeFile(join(root, "README.md"), "# Geänderte Vorgabe");
    const r = await open();
    await r.changeCycle({ kind: "start", reference: (await r.states()).states[0]!.id });
    expect((await r.summary()).cycleReport?.result?.guidanceChanged).toBe(true);
    await r.importOverview(answer, { ...run, at: "2026-12-05T09:00:00.000Z" });
    if (!(await r.summary()).classification?.fixed) {
      await r.changeClassification({ confirm: (await r.summary()).classification!.rows.filter((x) => x.status !== "confirmed").map(({ id }) => ({ id })) });
      await r.changeClassification({ fix: true });
    }
    await r.changeCycle({ ...repair, finding: observation });
    await r.changeReview({ decide: { v: "darfnicht", reason: "D" } });
    const reopened = await open();
    const d = (await reopened.summary()).cycleReport!;
    expect(d.result?.findings).toMatchObject([{ outcome: "fixed", observations: [{ blocked: false }, { blocked: false }] }]);
    expect(d.result?.counts).toEqual({ previous: 1, fresh: 0, pending: 0, observations: 2 });
    expect((await reopened.summary(c.cycle.id)).cycleReport).toEqual(c);
    expect((await reopened.summary(b.cycle.id)).cycleReport).toEqual(b);
    expect((await reopened.reviewHistory(reference)).state?.result.decision?.reason).toBe("A");
    expect((await reopened.states()).states.map((s) => s.trigger)).toEqual(Array(4).fill("darfnicht"));
  });

  it("does not promote a manual negative result to a fix, and requires scope, limits and resolved candidates", async () => {
    const { p, finding } = await begin();
    const check = { kind: "check", finding, area: "Aufrufer", limits: "Keine Ausführung" };
    await expect(p.changeCycle({ ...check, limits: " " })).rejects.toThrow();
    await p.changeCycle(check);
    expect((await p.summary()).cycle!.findings[0]?.checked).toBe(true);
    expect((await p.summary()).cycleReport?.result?.findings[0]).toMatchObject({
      outcome: "checked", observations: [{ blocked: true, check: { area: "Aufrufer", limits: "Keine Ausführung", valid: true } }],
    });
    expect((await review(p)).view!.points.find((x) => x.id === "MA1")!.verdict).toBe("nicht");
    await finished(p.startCheck(["MA1"]));
    expect((await p.summary()).cycle!.findings[0]).toMatchObject({ checked: false, checkStale: true });
    await expect(p.changeCycle(check)).rejects.toThrow();
    await p.changeCycle({ kind: "link", observation: (await review(p)).view!.findings[1]!.id, target: null });
    await p.changeCycle({ kind: "end", reason: "Pause" });
    expect((await p.summary()).cycle).toBeNull();
    expect((await review(p)).view?.decision).toBeNull();
    expect((await p.states()).states).toHaveLength(1);
  });

  it("binds the external version, never its text, and rejects stale evidence and unobserved disk changes", async () => {
    const { p, finding } = await begin();
    const text = "Private evidence x498";
    await p.changeReview({ outside: { id: "MA1", text } });
    const version = (await p.states()).revision;
    const repair = { kind: "repair", finding, reason: "Nachweis geprüft", proof: { kind: "external", version } };
    await expect(p.changeCycle({ ...repair, proof: { kind: "external", version: version - 1 } })).rejects.toThrow();
    await p.changeCycle(repair);
    await p.saveState("B");
    await p.changeReview({ outside: { id: "MA1", text: null } });
    await p.changeReview({ outside: { id: "MA1", text } });
    expect((await review(p)).view!.findings[0]!.fixed).toBe(false);
    expect(JSON.stringify((await readJournal(directory())).entries)).not.toContain(text);
    await writeFile(join(root, place.path), "changed");
    await expect(p.changeCycle({ ...repair, proof: place })).rejects.toThrow();
  });

  it("keeps a moved observation and a first hit separate until the reviewer links the moved one", async () => {
    const { finding } = await begin();
    await rename(join(root, place.path), join(root, "kern/update.py"));
    const q = await open();
    await finished(q.startCheck(["MA1"]));
    await finished(q.startCheck(["NA1"]));
    const rows = async () => (await q.summary()).cycle!.findings;
    const [, moved, fresh] = await rows();
    expect(moved).toMatchObject({ previous: false, candidates: [finding], finding: { v: "offen", places: [{ path: "kern/update.py" }] } });
    expect(fresh).toMatchObject({ previous: false, candidates: [], finding: { point: "NA1", v: "offen" } });
    const pending = (await q.summary()).cycleReport!.result!;
    expect(pending.counts).toEqual({ previous: 1, fresh: 1, pending: 1, observations: 3 });
    expect(pending.findings[1]).toMatchObject({ kind: "pending", candidates: [1] });
    expect(pending.findings[2]).toMatchObject({ kind: "fresh", outcome: "fresh" });
    const observation = moved!.finding.id;
    await expect(q.changeCycle({ kind: "link", observation: fresh!.finding.id, target: finding })).rejects.toThrow();
    await q.changeCycle({ kind: "link", observation, target: finding });
    expect((await rows())[1]!.continued).toBe(false);
    await q.changeReview({ finding: { id: observation, v: "stimmt" } });
    expect((await rows())[1]).toMatchObject({ continued: true, recurrence: null });
    expect((await rows())[0]!.finding.places[0]!.path).toBe(place.path);
    const linked = (await q.report([])).summary.cycleReport!.result!;
    expect(linked.counts).toEqual({ previous: 1, fresh: 1, pending: 0, observations: 3 });
    expect(linked.findings[0]).toMatchObject({ outcome: "continued", observations: [
      { n: 1, places: [{ path: place.path }] }, { n: 2, places: [{ path: "kern/update.py" }] },
    ] });
    expect(JSON.stringify(linked)).not.toContain("import requests");
  });

  it("preserves the original rule and external version when later evidence is withdrawn, never its text", async () => {
    const { p, finding, reference } = await begin();
    const text = "removed-private-evidence";
    await p.changeReview({ outside: { id: "MA1", text } });
    const version = (await p.states()).revision;
    await p.changeCycle({ kind: "repair", finding, proof: { kind: "external", version }, reason: "Kontrolliert" });
    await p.changeReview({ decide: { v: "darfnicht", reason: "B" } });
    const first = (await p.summary()).cycleReport!;
    expect(first).toMatchObject({ end: "darfnicht", reason: "B", result: { findings: [{ outcome: "fixed",
      observations: [{ repair: { reason: "Kontrolliert", proof: { kind: "external", version } } }] }] } });
    await p.changeReview({ outside: { id: "MA1", text: null } });
    const again = await open();
    expect((await again.summary()).cycleReport).toEqual(first);
    expect((await review(again)).view?.findings[0]?.fixed).toBe(false);
    await again.changeCycle({ kind: "start", reference });
    expect((await again.summary()).cycleReport?.result?.findings[0]?.outcome).toBe("stale");
    await again.changeCycle({ kind: "end", reason: "Keine Entscheidung" });
    expect((await again.summary()).cycleReport).toMatchObject({ end: "end", reason: "Keine Entscheidung" });
    const old = await again.report([], first.cycle.id);
    expect(old.summary.cycleReport).toEqual(first);
    expect(old.summary.review?.view?.decision).toBeNull();
    expect(JSON.stringify(old)).not.toContain(text);
    expect(JSON.stringify(await readJournal(directory()))).not.toContain(text);
    const store = new ProjectStore(join(base, "data"));
    const archive = unzip((await store.export(projectId(root))).data);
    const content = [...archive.values()].map((f) => f.toString()).join("");
    expect(content).not.toContain(text);
    expect(content).toContain("Kontrolliert");
    expect(content).toContain("Keine Entscheidung");
    expect(content).toContain('"kind":"external","version":' + version);
    expect((await store.describe(projectId(root))).archive).toMatchObject({ cycles: 2, active: false });
    await store.delete(projectId(root));
    await expect(readFile(join(directory(), "review.json"))).rejects.toMatchObject({ code: "ENOENT" });
    expect(await readFile(join(root, place.path), "utf8")).toContain("import requests");
    await expect(again.report([], "unknown")).rejects.toThrow();
  });

  it("distinguishes a missing source from an ignored source when confirming removal", async () => {
    const git = (...args: string[]) => execFileSync("git", ["-C", root, "-c", "user.name=test", "-c",
      "user.email=t@example.invalid", ...args], { stdio: "pipe", env: gitEnv(process.env) });
    await writeFile(join(root, "kern/z.py"), "import requests\nrequests.get(url)\n");
    git("init", "-q");
    git("add", "-A");
    git("commit", "-qm", "invented fixture");
    const { finding } = await begin();
    const repair = { kind: "repair", finding, reason: "Aufrufer geprüft",
      proof: { kind: "removed", path: place.path, callers: "kern/z.py" } };
    git("rm", "--cached", "--", place.path);
    await writeFile(join(root, ".git", "info", "exclude"), place.path + "\n");
    await expect((await open()).changeCycle(repair)).rejects.toThrow();
    await rm(join(root, place.path));
    const q = await open();
    await q.changeCycle(repair);
    expect((await review(q)).view!.findings[0]?.fixed).toBe(true);
    await writeFile(join(root, place.path), "back");
    expect((await review(await open())).view!.findings[0]?.fixed).toBe(false);
  }, 20000);

  it("keeps a possible recurrence between cycles visible even after saving another reference", async () => {
    const { p, finding } = await begin();
    await p.changeCycle({ kind: "repair", finding, reason: "Geprüft", proof: place });
    await p.changeReview({ decide: { v: "darfnicht", reason: "B" } });
    await finished(p.startCheck(["MA1"]));
    const observation = (await review(p)).view!.findings[1]!;
    expect(observation.recurrence).toBe("possible");
    await p.saveState("C");
    await p.changeCycle({ kind: "start", reference: (await p.states()).states[0]!.id });
    await p.changeReview({ finding: { id: observation.id, v: "stimmt" } });
    expect((await review(p)).view!.findings[1]?.recurrence).toBe("possible");
    await p.changeCycle({ kind: "link", observation: observation.id, target: finding });
    expect((await review(p)).view!.findings[1]?.recurrence).toBe("confirmed");
    await p.changeCycle({ kind: "end", reason: "später" });
    expect((await review(await open())).view!.findings[1]?.recurrence).toBe("confirmed");
  });

  it("stops a waiting check if a follow-up starts before handover", async () => {
    const p = await fixed();
    await p.saveState("A");
    const slots = [await client.gate.enter(undefined), await client.gate.enter(undefined)];
    const job = single(await p.startCheck(["MA1"]));
    try {
      await expect.poll(() => client.gate.state.waiting).toBe(1);
      await p.changeCycle({ kind: "start", reference: (await p.states()).states[0]!.id });
    } finally { slots.forEach((leave) => leave()); }
    expect(await finished(job)).toMatchObject({ status: "failed", sent: false, error: expect.stringMatching(/Nicht gesendet/) });
    expect((await review(p)).view!.findings).toEqual([]);
  });

  it("freezes cancellation and distinguishes a late result after closing from the outstanding job", async () => {
    const p = await fixed();
    await p.saveState("A");
    await p.changeCycle({ kind: "start", reference: (await p.states()).states[0]!.id });
    const job = single(await p.startCheck(["MA1"]));
    expect(p.cancel(job.id)).toBe(true);
    expect(await finished(job)).toMatchObject({ status: "cancelled" });
    const first = await lateAnswer(() => p.startCheck(["NA1"]), async () => {
      await p.changeReview({ decide: { v: "darfnicht", reason: "Stop" } });
      return (await p.summary()).cycleReport!;
    });
    expect(first.result!.coverage?.find((r) => r.point === "MA1")).toMatchObject({
      status: "none", interrupted: [{ kind: "cancelled" }],
    });
    expect(first.result!.running).toEqual([{ points: ["NA1"], group: null }]);
    const later = (await p.report([])).summary;
    expect(later.cycleReport).toEqual(first);
    expect(later.cycles.at(-1)?.action).toMatchObject({ kind: "step", step: "late", lateReason: "changed" });
    expect(later.review?.view?.findings).toEqual([]);
  });

  it("reserves finding numbers across an entire intervening cycle without altering the next answer", async () => {
    const p = await fixed();
    await p.saveState("A");
    const reference = (await p.states()).states[0]!.id;
    await lateAnswer(() => p.startCheck(["MA1"]), async () => {
      await p.changeCycle({ kind: "start", reference });
      await p.changeCycle({ kind: "end", reason: "Nur Sichtung" });
    });
    const journal = await readJournal(directory());
    expect(journal.entries.at(-1)).toMatchObject({ kind: "late", lateReason: "changed", observations: [{ n: 1 }] });
    expect(journal.entries.at(-1)?.cycleId).toBeUndefined();
    expect(journal.current).toMatchObject({ findings: [], answers: {}, nextFinding: 2 });
    const next = single(await p.startCheck(["MA1"]));
    await p.saveState("B");
    expect(await finished(next)).toMatchObject({ status: "done" });
    expect((await review(p)).view!.findings.map((f) => f.n)).toEqual([2]);
  });

  it("keeps answers started before the cycle in history, including on identical files", async () => {
    const p = await fixed();
    await p.saveState("A");
    const reference = (await p.states()).states[0]!.id;
    await lateAnswer(() => p.startCheck(["MA1"]), () => p.changeCycle({ kind: "start", reference }));
    const cycle = (await p.summary()).cycle!;
    expect(cycle.findings).toEqual([]);
    expect(cycle.coverage?.find((c) => c.point === "MA1")).toMatchObject({ status: "none", interrupted: [] });
  });
});
