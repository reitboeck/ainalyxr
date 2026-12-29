import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Connectors } from "../src/connectors.js";
import { Project, type Job } from "../src/project.js";

/**
 * Follow-up questions to a comment or a finding (decision 91), with the stand-in client; no test
 * calls a real model. The answer is a statement of an AI: its places are checked, it is bound to
 * the files sent, and it changes neither the comment nor the finding.
 */

const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
const run = { model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at: "2026-12-04T09:00:00.000Z" };
const answer = {
  L1: { aussage: "Ein Lagerbuch." }, L2: [], L3: [], L4: { aussage: "Ein Ordner." }, L5: [{ komponente: "Kern", dateien: ["kern/abgleich.py"] }],
  L6: [], L7: { beziehungen: [], wege: [] }, L8: [], sicherheit: { stufe: "mittel", grund: "x" }, nicht_gesehen: [],
};
const FILE = "kern/abgleich.py";
let base = "";
let root = "";
const open = () => Project.open(root, client, { AINALYXR_DATA: join(base, "data") });
const dataDir = (p: Project) => (p as unknown as { dataDir: string }).dataDir;
async function finished(job: Job | Job[] | Promise<Job | Job[]>): Promise<Job> {
  const started = await job;
  const one = Array.isArray(started) ? started[0]! : started;
  for (let i = 0; i < 200 && one.status === "running"; i++) await new Promise((r) => setTimeout(r, 50));
  return one;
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
const whole = { kind: "kommentar", path: FILE, part: "ganz", index: null };

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "ainalyxr-followups-"));
  root = join(base, "project");
  await mkdir(join(root, "kern"), { recursive: true });
  await writeFile(join(root, "README.md"), "# Lager\nGleicht den Bestand ab.\n");
  await writeFile(join(root, FILE), "class Abgleich:\n    pass\n");
});
afterEach(() => rm(base, { recursive: true, force: true }));

describe("a follow-up question to a comment", () => {
  it("goes only to a current comment and says first what it sends, without sending", async () => {
    const p = await fixed();
    await expect(p.followUpAsk(whole, "Warum?")).rejects.toThrow(/keinen aktuellen Kommentar/);
    expect((await finished(p.startExplain(FILE))).status).toBe("done");
    const ask = await p.followUpAsk(whole, "Warum?");
    expect(ask).toMatchObject({ key: `kommentar|${FILE}|ganz|`, files: [{ path: FILE, lines: 2 }], history: 0, omitted: 0 });
    expect(ask.subject.join("\n")).toContain("Zweck: Platzhalter");
    expect((await p.summary()).jobs).toHaveLength(1);
  });

  it("is stored as a statement of an AI with its places checked, and the next one carries it along", async () => {
    const p = await fixed();
    await finished(p.startExplain(FILE));
    expect((await finished(p.startFollowUp(whole, "Warum eine Klasse?"))).status).toBe("done");
    expect((await finished(p.startFollowUp(whole, "Und sonst?"))).status).toBe("done");
    const items = (await p.file(FILE)).followUps;
    expect(items.map((x) => x.answer.text)).toEqual(["Zu „Warum eine Klasse?“, mit 0 früheren.", "Zu „Und sonst?“, mit 1 früheren."]);
    expect(items[0]!.answer.places.map((x) => [x.status, x.fileLines])).toEqual([["ok", undefined], ["bad_lines", 2]]);
    expect(items[0]).toMatchObject({ stale: [], earlier: false, files: { [FILE]: expect.any(String) }, answer: { unseen: ["Laufzeit"] } });
    // The comment itself is unchanged.
    expect((await p.file(FILE)).explanation?.sections.map((s) => s.text)).toEqual(["Eine Klasse."]);
  });

  it.each([false, true])("refuses a simultaneous second question at the same place (other window: %s)", async (other) => {
    const p = await fixed();
    await finished(p.startExplain(FILE));
    const q = other ? await open() : p;
    const attempts = await Promise.allSettled([p.startFollowUp(whole, "Eins?"), q.startFollowUp(whole, "Zwei?")]);
    for (const a of attempts) if (a.status === "fulfilled") await finished(a.value);
    const refused = attempts.filter((a) => a.status === "rejected");
    expect(refused).toHaveLength(1);
    expect(refused[0]!.reason.message).toMatch(/läuft/);
    expect((await p.followUpAsk(whole, "Noch?")).history).toBe(1);
  });

  it("requires a fresh confirmation if another answer has entered the history", async () => {
    const p = await fixed();
    await finished(p.startExplain(FILE));
    const ask = await p.followUpAsk(whole, "Weiter?");
    await finished(p.startFollowUp(whole, "Zuerst?"));
    const start = () => p.startFollowUp(whole, "Weiter?", undefined, null, ask.token);
    await expect(start().then(finished)).rejects.toThrow(/geändert/);
    expect(p.jobs.size).toBe(2);
  });

  it.each(["null", '{"items":[],"nextId":0}'])("never replaces a damaged history (%s)", async (raw) => {
    const p = await fixed();
    await finished(p.startExplain(FILE));
    const file = join(dataDir(p), "rueckfragen.json");
    await writeFile(file, raw);
    await expect(p.startFollowUp(whole, "Warum?").then(finished)).rejects.toThrow(/nicht lesbar/);
    expect(await readFile(file, "utf8")).toBe(raw);
  });

  it.each([false, true])("keeps every answer at different places (other window: %s)", async (other) => {
    const p = await fixed();
    await finished(p.startExplain(FILE));
    const section = { kind: "kommentar", path: FILE, part: "abschnitt", index: 0 };
    const q = other ? await open() : p;
    const jobs = await Promise.all([p.startFollowUp(whole, "Eins?"), q.startFollowUp(section, "Zwei?")]);
    await expect(p.startFollowUp(whole, "Drei?")).rejects.toThrow(/läuft/);
    for (const job of jobs) expect((await finished(job)).status).toBe("done");
    const items = (await p.file(FILE)).followUps;
    expect(items.map((x) => x.question).sort()).toEqual(["Eins?", "Zwei?"]);
    expect(items.map((x) => x.id)).toEqual(["r1", "r2"]);
  });

  it("asks at a section by its place in the comment, and refuses a place the comment does not have", async () => {
    const p = await fixed();
    await finished(p.startExplain(FILE));
    const section = { kind: "kommentar", path: FILE, part: "abschnitt", index: 0 };
    expect((await p.followUpAsk(section, "Was?")).subject.join("\n")).toContain("Eine Klasse.");
    await expect(p.followUpAsk({ ...section, index: 4 }, "Was?")).rejects.toThrow(/Diesen Teil gibt es/);
    await expect(p.followUpAsk({ kind: "kommentar", path: FILE, part: "irgendwo", index: 0 }, "Was?")).rejects.toThrow(/Unbekannte Stelle/);
  });

  it("is stale when its file changed, and belongs to the earlier comment once the file is commented anew", async () => {
    const p = await fixed();
    await finished(p.startExplain(FILE));
    await finished(p.startFollowUp(whole, "Warum?"));
    await writeFile(join(root, FILE), "class Abgleich:\n    zaehlen = 1\n");
    const again = await open();
    // Until the file is commented anew, its comment is still the latest one; it is stale, not earlier.
    expect((await again.file(FILE)).followUps[0]).toMatchObject({ stale: [FILE], earlier: false });
    await expect(again.startFollowUp(whole, "Noch?")).rejects.toThrow(/keinen aktuellen Kommentar/);
    await finished(again.startExplain(FILE));
    expect((await again.file(FILE)).followUps[0]).toMatchObject({ stale: [FILE], earlier: true });
    // The new comment starts without history: the earlier question is not carried along.
    expect((await again.followUpAsk(whole, "Noch?")).history).toBe(0);
  });
});

describe("a follow-up question to a finding", () => {
  it("sends the finding with its point and its files, and is listed with the finding and among the report's calls", async () => {
    const p = await fixed();
    await finished(p.startCheck(["MA1"]));
    const finding = (await p.summary()).review!.view!.findings[0]!;
    const anchor = { kind: "befund", finding: finding.id };
    const ask = await p.followUpAsk(anchor, "Ist das wirklich so?");
    expect(ask.subject[0]).toMatch(/^Prüfpunkt MA1: /);
    expect(ask.files.map((f) => f.path)).toEqual([finding.places[0]!.path]);
    expect((await finished(p.startFollowUp(anchor, "Ist das wirklich so?"))).status).toBe("done");
    const review = (await p.summary()).review!;
    expect(review.followUps.map((x) => x.key)).toEqual([`befund|${finding.id}`]);
    // Neither the finding nor its verdict changed.
    expect(review.view!.findings[0]).toMatchObject({ id: finding.id, text: finding.text, v: "offen" });
    const report = await p.report([]);
    expect(report.calls.find((c) => c.prompt === "followup")).toMatchObject({ what: `Rückfrage zu Befund B${finding.n}`, status: "aktuell" });
  });

  it("is refused for a finding whose file changed since its answer", async () => {
    const p = await fixed();
    await finished(p.startCheck(["MA1"]));
    const finding = (await p.summary()).review!.view!.findings[0]!;
    await writeFile(join(root, finding.places[0]!.path), "class Anders:\n    pass\n");
    await expect((await open()).followUpAsk({ kind: "befund", finding: finding.id }, "Noch so?")).rejects.toThrow(/seit seiner Antwort geändert/);
    await expect(p.followUpAsk({ kind: "befund", finding: "gibt-es-nicht" }, "Noch so?")).rejects.toThrow(/Diesen Befund gibt es nicht/);
  });
});

describe("what is not taken", () => {
  it("is an empty or too long question, and an answer without an answer, which is laid down under verworfen", async () => {
    const p = await fixed();
    await finished(p.startExplain(FILE));
    await expect(p.startFollowUp(whole, "   ")).rejects.toThrow(/leer/);
    await expect(p.startFollowUp(whole, "x".repeat(2001))).rejects.toThrow(/länger als 2000/);
    const job = await finished(p.startFollowUp(whole, "BITTE LEER"));
    expect(job.status).toBe("failed");
    expect((await p.file(FILE)).followUps).toEqual([]);
    expect((await readdir(join(dataDir(p), "verworfen"))).some((n) => n.includes("-followup-"))).toBe(true);
  });

  it("refuses a comment with no version time before it could corrupt earlier questions", async () => {
    const p = await fixed();
    await finished(p.startExplain(FILE));
    await finished(p.startFollowUp(whole, "Warum?"));
    const dir = join(dataDir(p), "files");
    const path = join(dir, (await readdir(dir))[0]!);
    const comment = JSON.parse(await readFile(path, "utf8"));
    delete comment.run.at;
    await writeFile(path, JSON.stringify(comment));
    await expect(p.startFollowUp(whole, "Weiter?").then(finished)).rejects.toThrow(/keinen aktuellen Kommentar/);
    const file = await p.file(FILE);
    expect(file.followUpsError).toBeNull();
    expect(file.followUps.map((x) => x.question)).toEqual(["Warum?"]);
    expect(file.explanation).toMatchObject({ stale: true, reason: "unbelegt" });
    const report = await p.report([FILE]);
    expect(report.summary.files.find((f) => f.path === FILE)?.explained).toBe("unbelegt");
    expect(report.comments[0]?.explanation?.reason).toBe("unbelegt");
  });

  it("is a file of follow-ups that cannot be read: it is shown as such, refused and never overwritten", async () => {
    const p = await fixed();
    await finished(p.startExplain(FILE));
    await writeFile(join(dataDir(p), "rueckfragen.json"), "{ kaputt");
    expect((await p.file(FILE)).followUpsError).toMatch(/kein gültiges JSON/);
    await expect(p.startFollowUp(whole, "Warum?")).rejects.toThrow(/kein gültiges JSON/);
    expect(await readFile(join(dataDir(p), "rueckfragen.json"), "utf8")).toBe("{ kaputt");
  });
});
