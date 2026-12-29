import { mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Connectors } from "../src/connectors.js";
import { Held, Project, type Job } from "../src/project.js";

const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
const path = "src/a/A.java";
const anchor = { kind: "kommentar", path, part: "ganz", index: null };
const run = { model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at: "2026-12-04T09:00:00.000Z" };
const overview = {
  L1: { aussage: "Lager" }, L2: [], L3: [], L4: { aussage: "Module" },
  L5: [{ komponente: "A", dateien: [path] }], L6: [], L7: { beziehungen: [], wege: [] },
  L8: [], sicherheit: { stufe: "mittel", grund: "x" }, nicht_gesehen: [],
};
let base: string, root: string, dir: string, p: Project;
const open = () => Project.open(root, client, { AINALYXR_DATA: join(base, "data") });
async function done(job: Job | Promise<Job>): Promise<void> {
  const running = await job;
  await expect.poll(() => running.status, { timeout: 5000 }).toBe("done");
}

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "ainalyxr-context-"));
  root = join(base, "project");
  await mkdir(join(root, "src/a"), { recursive: true });
  await mkdir(join(root, "src/b"), { recursive: true });
  await writeFile(join(root, path), "class A {}\n");
  await writeFile(join(root, "src/b/B.java"), "class B {}\n");
  await writeFile(join(root, "README.md"), "# Lager\n");
  p = await open();
  await p.setThreat("ki-fehler");
  await p.setEnvironment({ kind: "unknown" });
  dir = join(base, "data/projects", (await readdir(join(base, "data/projects")))[0]!);
});
afterEach(() => rm(base, { recursive: true, force: true }));

describe("the material sent with a file", () => {
  it("ignores an unpublished comment in the summary, report and follow-up history", async () => {
    await done(p.startExplain(path));
    await done(p.startFollowUp(anchor, "Warum?"));
    const folder = join(dir, "files");
    const file = join(folder, (await readdir(folder))[0]!);
    await rename(file, file + ".neu");
    const view = await p.file(path);
    expect(view.explanation).toBeNull();
    const report = await p.report([path]);
    expect(report.summary.files.find((f) => f.path === path)?.explained).toBeNull();
    expect(report.calls.some((c) => c.prompt === "explain")).toBe(false);
    expect(view.followUps[0]?.earlier).toBe(true);
  });

  it("requires confirmation again when the overview changes what goes along with a comment", async () => {
    const view = await p.file(path);
    await p.importOverview(overview, run);
    await expect(p.startExplain(path, undefined, null, view.token).then(done)).rejects.toThrow(/geändert/);
    expect(p.jobs.size).toBe(0);
  });

  it("uses the claims sent for that file, independently of other claims, the run and its date", async () => {
    await p.importOverview(overview, run);
    await done(p.startExplain(path));
    await done(p.startExplain("src/b/B.java"));
    await done(p.startFollowUp(anchor, "Warum?"));
    await p.importOverview({ ...overview, L6: [{ komponente: "B", aufgabe: "Andere" }] }, { ...run, at: new Date().toISOString() });
    expect((await p.file(path)).explanation?.stale).toBe(false);
    await p.importOverview({ ...overview, L6: [{ komponente: "A", aufgabe: "Zählt." }] }, run);
    const again = await open();
    const report = await again.report([path]);
    expect(report.comments[0]?.explanation).toMatchObject({ stale: true, sections: [], info: null });
    expect(report.summary.files.find((f) => f.path === path)?.explained).toBe("veraltet");
    expect(report.calls.find((c) => c.what.includes(path) && c.prompt === "explain")?.status).toBe("veraltet");
    expect((await again.file("src/b/B.java")).explanation?.stale).toBe(false);
    await expect(again.followUpAsk(anchor, "Noch?")).rejects.toThrow(/keinen aktuellen Kommentar/);
    await p.importOverview(overview, run);
    expect((await p.file(path)).explanation?.stale).toBe(false);
  });

  it("refuses a comment if the claims change before the client receives it", { timeout: 10000 }, async () => {
    await p.importOverview(overview, run);
    const slots = await Promise.all([client.gate.enter(undefined), client.gate.enter(undefined)]);
    const job = await p.startExplain(path);
    try {
      await expect.poll(() => client.gate.state.waiting, { timeout: 5000 }).toBe(1);
      await p.importOverview({ ...overview, L1: { aussage: "Neuer Zweck" } }, run);
    } finally { slots.forEach((leave) => leave()); }
    await expect.poll(() => job.status).toBe("failed");
    expect(job.sent).toBe(false);
    expect((await p.file(path)).explanation).toBeNull();
  });

  it("uses the claims at dispatch when the overview changes during a call", async () => {
    await p.importOverview(overview, run);
    const original = client.run.bind(client);
    const reply = Promise.withResolvers<void>();
    let delivered = false;
    const sent = vi.spyOn(client, "run").mockImplementationOnce(async (...args) => {
      const result = await original(...args);
      delivered = true;
      await reply.promise;
      return result;
    });
    try {
      const job = await p.startExplain(path);
      await expect.poll(() => delivered).toBe(true);
      await p.importOverview({ ...overview, L1: { aussage: "Neuer Zweck" } }, run);
      reply.resolve();
      await done(job);
      expect((await p.file(path)).explanation).toMatchObject({ stale: true, reason: "kontext" });
    } finally {
      reply.resolve();
      sent.mockRestore();
    }
  });

  it("does not invent a context for an imported answer", async () => {
    await p.importOverview(overview, run);
    await p.importExplanation(path, { datei: { zweck: "A" }, abschnitte: [{ zeilen: "1", zitat: "class", erklaerung: "Klasse" }] }, run);
    const report = await p.report([path]);
    expect(report.comments[0]?.explanation).toMatchObject({ stale: true, reason: "unbelegt" });
    expect(report.summary.files.find((f) => f.path === path)?.explained).toBe("unbelegt");
    expect(report.calls.find((c) => c.prompt === "explain")?.status).toBe("unbelegt");
    await expect(p.startFollowUp(anchor, "Warum?")).rejects.toThrow(/keinen aktuellen Kommentar/);
  });

  it("notices a new incoming import, but ignores an unrelated change to a caller", async () => {
    await writeFile(join(root, "x.ts"), "export class X {}\n");
    await writeFile(join(root, "y.ts"), "export class Y {}\n");
    const q = await open();
    await q.setScope({ extensions: [".ts"], excludedDirs: [] });
    await done(q.startExplain("x.ts"));
    await writeFile(join(root, "y.ts"), "export class Z {}\n");
    expect((await (await open()).file("x.ts")).explanation?.stale).toBe(false);
    await writeFile(join(root, "y.ts"), 'import { X } from "./x";\n');
    expect(await (await open()).file("x.ts")).toMatchObject({ usedBy: ["y.ts"], explanation: { stale: true } });
  });
});

describe("confirmed model material", () => {
  it("stops every queued part of a shared preview even when only other parts switch files", async () => {
    for (const name of ["c", "d"]) {
      await mkdir(join(root, "src", name));
      await writeFile(join(root, "src", name, "Item.java"), "class Item {}");
    }
    const q = await open();
    await done(q.startTriage());
    const preview = (await q.summary()).dispatch.part;
    const targets = ["A", "B"];
    const { id } = await q.openRun({ kind: "part", targets, limit: null, choice: q.choice }, preview);
    const slots = await Promise.all([client.gate.enter(undefined), client.gate.enter(undefined)]);
    const jobs = await Promise.all(targets.map((name) => q.startPart(name, q.choice, null, id, preview)));
    try {
      await expect.poll(() => client.gate.state.waiting).toBe(2);
      const file = join(dir, "plan.json");
      const plan = JSON.parse(await readFile(file, "utf8"));
      const [, , c, d] = plan.answer.teile;
      [c.pfade, d.pfade] = [d.pfade, c.pfade];
      await writeFile(file, JSON.stringify(plan));
    } finally { slots.forEach((leave) => leave()); }
    await expect.poll(() => jobs.map((j) => [j.status, j.sent])).toEqual([["failed", false], ["failed", false]]);
  });

  it.each(["division", "guidance"])("does not offer to resume after changing %s without renaming parts", async (change) => {
    await done(p.startTriage());
    const request = { kind: "part", targets: ["A"], limit: 1, choice: p.choice };
    const { id } = await p.openRun(request);
    const job = await p.startPart("A", p.choice, null, id);
    await expect.poll(() => job.status).toBe("stopped");
    if (change === "guidance") {
      await p.changeSplit({ keep: { path: "README.md", on: true } });
    } else {
      const file = join(dir, "plan.json");
      const plan = JSON.parse(await readFile(file, "utf8"));
      const [a, b] = plan.answer.teile;
      [a.pfade, b.pfade] = [b.pfade, a.pfade];
      await writeFile(file, JSON.stringify(plan));
    }
    const next = await open();
    const held = (await next.summary()).runs.held[0]!;
    expect(held.resumable).toBe(false);
    await expect(next.openRun({ ...request, resume: id })).rejects.toThrow();
  });

  it("refuses a stale part preview at run opening and after a run was opened", async () => {
    await done(p.startTriage());
    const preview = (await p.summary()).dispatch.part;
    const request = { kind: "part", targets: ["A"], limit: null, choice: p.choice };
    const { id } = await p.openRun(request, preview);
    await p.changeSplit({ keep: { path: "README.md", on: true } });
    await expect(p.openRun(request, preview)).rejects.toThrow(/bestätigte Anfrage/);
    await expect(p.startPart("A", p.choice, null, id)).rejects.toThrow(/bestätigte Anfrage/);
    expect(p.jobList().some((job) => job.kind === "part")).toBe(false);
  });

  it("checks each synthesis preview against the answers that will be sent", async () => {
    await done(p.startTriage());
    for (const name of ["A", "B"]) await done(p.startPart(name));
    const s = await p.summary();
    const folder = join(dir, "parts");
    const file = join(folder, (await readdir(folder))[0]!);
    const part = JSON.parse(await readFile(file, "utf8"));
    part.answer.L1 = { aussage: "Andere Aussage" };
    await writeFile(file, JSON.stringify(part));
    await expect(p.startSynthesis(p.choice, null, null, s.dispatch.synthesis)).rejects.toThrow(/bestätigte Anfrage/);
  });

  it("retains a legacy run for inspection without substituting a new material digest", async () => {
    await done(p.startTriage());
    const request = { kind: "part", targets: ["A"], limit: 1, choice: p.choice };
    const { id } = await p.openRun(request);
    const job = await p.startPart("A", p.choice, null, id);
    await expect.poll(() => job.status).toBe("stopped");
    const path = join(dir, "laeufe.json");
    const old = JSON.parse(await readFile(path, "utf8"));
    delete old.angehalten[0].material;
    await writeFile(path, JSON.stringify(old));
    const q = await open();
    expect((await q.summary()).runs.held[0]).toMatchObject({ id, changes: ["unbelegt"], resumable: false });
    await expect(q.openRun({ ...request, resume: id })).rejects.toThrow(/Nachweis/);
    expect(JSON.parse(await readFile(path, "utf8"))).toEqual(old);
  });

  it("keeps a run resumable after a reviewer note and a plan hint unrelated to its parts", async () => {
    await done(p.startTriage());
    const request = { kind: "part", targets: ["A"], limit: 1, choice: p.choice };
    const { id } = await p.openRun(request);
    const job = await p.startPart("A", p.choice, null, id);
    await expect.poll(() => job.status).toBe("stopped");
    await p.changeNotes({ add: { anchor: { kind: "project" }, text: "Für mich" } });
    const path = join(dir, "plan.json");
    const plan = JSON.parse(await readFile(path, "utf8"));
    plan.answer.hinweise = ["Geänderter Hinweis"];
    await writeFile(path, JSON.stringify(plan));
    const q = await open();
    expect((await q.summary()).runs.held[0]).toMatchObject({ id, changes: [], resumable: true });
    const resumed = await q.openRun({ ...request, limit: null, resume: id });
    await done(q.startPart("A", q.choice, null, resumed.id));
  });

  it("does not dispatch or charge an overview whose window lost a selected folder in the queue", async () => {
    const slots = await Promise.all([client.gate.enter(undefined), client.gate.enter(undefined)]);
    const job = p.startOverview();
    try {
      await expect.poll(() => client.gate.state.waiting).toBe(1);
      await (await open()).setScope({ excludedDirs: ["src/b"], extensions: [".java"] });
    } finally { slots.forEach((leave) => leave()); }
    await expect.poll(() => job.status).not.toBe("running");
    expect(job).toMatchObject({ status: "failed", sent: false });
    expect(await p.overview()).toBeNull();
    expect((await p.usage()).byOutcome).toEqual(expect.objectContaining({ gespeichert: 0, ohneAntwort: 0 }));
  });

  it("does not reuse a secret release for a different surrounding prompt", async () => {
    await writeFile(join(root, path), "// sk-" + "ERFUNDEN".repeat(4));
    const q = await open();
    const held = await Promise.resolve().then(() => q.startOverview()).catch((e: unknown) => e);
    expect(held).toBeInstanceOf(Held);
    if (!(held instanceof Held)) throw new Error("expected a held call");
    await q.changeSplit({ keep: { path: "README.md", on: true } });
    expect(() => q.startOverview(q.choice, held.key)).toThrow(Held);
    expect(q.jobList()).toEqual([]);
  });
});

describe("the first look", () => {
  it.each(["same", "other"])("preserves edits in the %s window while triage runs until explicitly applied", async (window) => {
    await writeFile(join(root, "README.md"), "BITTE LANGSAM");
    const sender = await open();
    const editor = window === "same" ? sender : await open();
    const job = sender.startTriage();
    await expect.poll(() => sender.jobList().find((j) => j.id === job.id)?.progress?.phase).toMatch(/^(uebergeben|begonnen|antwort)$/);
    const scope = { excludedDirs: ["src/b"], extensions: [".java"] };
    await editor.setScope(scope);
    await done(job);
    const s = await sender.summary();
    expect(s.scope).toEqual(scope);
    expect(s.plan?.deferred).toBe(true);
    expect(s.plan?.parts.map((part) => part.name)).toEqual(["A"]);
    const reopened = await open();
    expect((await reopened.summary()).plan?.deferred).toBe(true);
    await reopened.scopeByPlan(s.plan!.confirmation, s.plan!.token);
    expect(reopened.scope.excludedDirs).toEqual(["data"]);
    expect((await reopened.summary()).plan?.deferred).toBe(false);
  });

  it("preserves a manual return to the original scope even when the plan would only narrow it", async () => {
    await writeFile(join(root, "README.md"), "BITTE LANGSAM");
    await mkdir(join(root, "data"));
    await writeFile(join(root, "data/Extra.java"), "class Extra {}");
    const sender = await open();
    const original = sender.scope;
    const job = sender.startTriage();
    await expect.poll(() => sender.jobList().find((j) => j.id === job.id)?.progress?.phase).toMatch(/^(uebergeben|begonnen|antwort)$/);
    await sender.setScope({ excludedDirs: ["data"], extensions: [".java"] });
    await sender.setScope(original);
    await done(job);
    const s = await sender.summary();
    expect(s.scope).toEqual(original);
    expect(s.plan?.gaps).toEqual([]);
    expect(s.plan?.deferred).toBe(true);
    await sender.scopeByPlan(s.plan!.confirmation, s.plan!.token);
    expect(sender.scope.excludedDirs).toEqual(["data"]);
  });

  it("reports a guidance cut even when the truncation notice makes the excerpt longer", async () => {
    await writeFile(join(root, "README.md"), "a".repeat(59999) + "\nx");
    const s = await (await open()).summary();
    expect(s.gaps.map(g => g.path)).toContain("README.md");
    expect(s.overview.guidance).toEqual([{ path: "README.md", cut: true }]);
  });

  it("previews exactly the guidance and build excerpts with their actual truncation and no raw text", async () => {
    await writeFile(join(root, "README.md"), "# Werkstatt\n" + "ü".repeat(12000));
    await writeFile(join(root, "pom.xml"), "a".repeat(24000));
    const sender = await open();
    const before = (await sender.summary()).triage;
    expect(before.excerpts).toEqual(expect.arrayContaining([
      { path: "README.md", kind: "guidance", cut: true }, { path: "pom.xml", kind: "build", cut: false },
    ]));
    expect(before.excerpts).toHaveLength(2);
    await done(sender.startTriage(undefined, null, before.token));
    const plan = JSON.parse(await readFile(join(dir, "plan.json"), "utf8"));
    expect(Object.keys(plan.excerpts).sort()).toEqual(before.excerpts.map(f => f.path).sort());
  });

  it("keeps excluded folder structure but omits build text and records the actual omission", async () => {
    await writeFile(join(root, "src/pom.xml"), "BITTE FALSCHER PLAN A");
    await writeFile(join(root, "src/a/pom.xml"), "Sent build");
    const sender = await open();
    await sender.setScope({ excludedDirs: ["src"], includedDirs: ["src/a"], extensions: [".java"] });
    expect((await sender.summary()).triage.omittedBuilds).toEqual(["src/pom.xml"]);
    expect((await sender.summary()).triage.excerpts.map(f => f.path)).not.toContain("src/pom.xml");
    await done(sender.startTriage());
    const plan = JSON.parse(await readFile(join(dir, "plan.json"), "utf8"));
    expect(Object.keys(plan.excerpts)).toContain("src/a/pom.xml");
    expect(Object.keys(plan.excerpts)).not.toContain("src/pom.xml");
    const after = await sender.summary();
    expect(after.plan?.omittedBuilds).toEqual(["src/pom.xml"]);
    expect(after.triage.omittedBuilds).toEqual([]);
    expect(after.plan?.validity).toBe("veraltet");
    await sender.setScope({ excludedDirs: ["src"], includedDirs: ["src/a"], extensions: [".java"] });
    await writeFile(join(root, "src/pom.xml"), "BITTE FALSCHER PLAN B");
    expect((await (await open()).summary()).plan?.validity).toBe("aktuell");
  });

  it("binds dispatch and plan application to the specific previews, even when both plans are current", async () => {
    const initial = await p.summary();
    await p.setScope({ excludedDirs: ["src/b"], extensions: [".java"] });
    expect(() => p.startTriage(undefined, null, initial.triage.token)).toThrow(/Sichtung/);
    const current = await p.summary();
    await done(p.startTriage(undefined, null, current.triage.token));
    const first = (await p.summary()).plan!;
    await done((await open()).startTriage());
    await expect(p.scopeByPlan(first.confirmation, first.token)).rejects.toThrow(/Sichtung/);
    const latest = (await p.summary()).plan!;
    expect(latest.validity).toBe("aktuell");
    await p.scopeByPlan(latest.confirmation, latest.token);
  });

  it.each([["README.md", "# Lager\n", "# Waren\n"], ["pom.xml", "build A", "build B"]])("detects changed text in %s even with identical sizes", async (file, before, after) => {
    await writeFile(join(root, file), before);
    const initial = await open();
    await done(initial.startTriage());
    await writeFile(join(root, file), after);
    const changed = await open();
    await expect(changed.scopeByPlan()).rejects.toThrow(/Sichtung/);
    expect((await changed.report([])).calls.find((c) => c.prompt === "triage")?.status).toBe("veraltet");
  });

  it("distinguishes source text from structure and binds consent to the displayed comparison", async () => {
    await done(p.startTriage());
    await writeFile(join(root, path), "class C {}\n");
    const q = await open();
    await q.setScope({ extensions: [".java"], excludedDirs: ["src/b"] });
    await q.scopeByPlan();
    expect((await q.summary()).plan?.validity).toBe("aktuell");
    await writeFile(join(root, "src/b/C.java"), "class C {}\n");
    const changed = await open();
    await changed.setScope({ extensions: [".java"], excludedDirs: ["src/b"] });
    const plan = (await changed.summary()).plan!;
    expect(plan.validity).toBe("veraltet");
    await expect(changed.scopeByPlan()).rejects.toThrow(/Sichtung/);
    expect((await changed.summary()).scope.excludedDirs).toEqual(["src/b"]);
    await changed.scopeByPlan(plan.confirmation);
    expect((await changed.summary()).plan?.gaps).toEqual([]);
    await writeFile(join(root, "src/b/D.java"), "class D {}\n");
    await expect((await open()).scopeByPlan(plan.confirmation)).rejects.toThrow(/Sichtung/);
  });

  it("sees a changed cross-folder import even when names, byte counts and line counts match", async () => {
    const caller = join(root, "src/b/use.ts");
    await writeFile(join(root, "src/a/x.ts"), "export class X {}\n");
    await writeFile(caller, 'import { X } from "../a/x";\n');
    const fresh = await open();
    await done(fresh.startTriage());
    await writeFile(caller, 'import { X } from "../a/y";\n');
    expect((await (await open()).summary()).plan?.validity).toBe("veraltet");
  });

  it("compares the excerpt of a long build file and keeps changes outside the cut separate", async () => {
    const build = join(root, "pom.xml");
    const prefix = "A".repeat(23000) + "\n" + "B".repeat(2500);
    await writeFile(build, prefix + "1");
    await done((await open()).startTriage());
    await writeFile(build, prefix + "2");
    const report = await (await open()).report([]);
    expect(report.summary.plan?.validity).toBe("aktuell");
    expect(report.calls[0]?.files).toContainEqual(expect.objectContaining({ path: "pom.xml", now: "gleich" }));
  });

  it("never attributes today's inputs to a legacy result", async () => {
    await done(p.startTriage());
    await done(p.startExplain(path));
    for (const file of [join(dir, "plan.json"), join(dir, "files", (await readdir(join(dir, "files")))[0]!)]) {
      const old = JSON.parse(await readFile(file, "utf8"));
      delete old.context;
      await writeFile(file, JSON.stringify(old));
    }
    const again = await open();
    const plan = (await again.summary()).plan!;
    expect(plan.validity).toBe("unbelegt");
    expect((await again.report([])).calls.find((c) => c.prompt === "triage")?.status).toBe("unbelegt");
    expect((await again.file(path)).explanation).toMatchObject({ stale: true, reason: "unbelegt" });
    await expect(again.scopeByPlan()).rejects.toThrow(/Sichtung/);
    await again.scopeByPlan(plan.confirmation);
    expect((await again.summary()).plan?.validity).toBe("unbelegt");
  });
});
