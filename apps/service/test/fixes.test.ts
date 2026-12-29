import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { ProjectContradictions } from "../src/project-contradictions.js";
import { Connectors } from "../src/connectors.js";
import { Project, type Job } from "../src/project.js";

const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
async function finished(job: Job): Promise<Job> {
  for (let i = 0; i < 200 && job.status === "running"; i++) await new Promise((r) => setTimeout(r, 50));
  return job;
}

async function project(marker = "") {
  const root = await mkdtemp(join(tmpdir(), "ainalyxr-fixes-"));
  const data = await mkdtemp(join(tmpdir(), "ainalyxr-data-"));
  await mkdir(join(root, "src/a"), { recursive: true });
  await mkdir(join(root, "src/b"), { recursive: true });
  // The claim: "oben" (src/a) may use "unten" (src/b), not the other way round; B imports A.
  await writeFile(join(root, "src/a/A.java"), "package a;\nimport b.B;\nclass A {} // BITTE SCHICHTEN\n");
  await writeFile(join(root, "src/b/B.java"), `package b;\n\nimport a.A;\nclass B {} // ${marker}\n`);
  const p = await Project.open(root, client, { AINALYXR_DATA: data });
  await p.setThreat("ki-fehler");
  await p.setEnvironment({ kind: "unknown" });
  return { root, data, p, done: () => Promise.all([rm(root, { recursive: true, force: true }), rm(data, { recursive: true, force: true })]) };
}

describe("work instructions for contradictions", () => {
  it("asks about nothing before there is an overview", async () => {
    const { p, done } = await project();
    try {
      expect(await p.fixes()).toMatchObject({ open: null, result: null, items: [] });
      await expect(p.startFix()).rejects.toThrow();
    } finally {
      await done();
    }
  });

  it("asks about every contradiction, stores the answer with checked places, and marks it stale when a file that went along changes", async () => {
    const { root, data, p, done } = await project();
    try {
      expect((await finished(p.startOverview())).status).toBe("done");
      const before = await p.fixes();
      // The layer break, read without AI, is among them; the code goes along as an excerpt only.
      expect(before.open?.count).toBeGreaterThanOrEqual(1);
      expect(before.open?.files).toContain("src/b/B.java");
      expect(before.result).toBeNull();
      const job = await finished(await p.startFix());
      expect(job.status, job.error).toBe("done");
      const { result } = await p.fixes();
      expect(result?.stale).toBe(false);
      expect(result?.changed).toEqual([]);
      const first = result?.items[0];
      expect(first?.id).toBe("W1");
      expect(first?.kind).toBe("schicht");
      expect(first?.byTool).toBe(true);
      expect(first?.text).toContain("src/b/B.java");
      expect(first?.instruction?.task).toContain("Klären");
      // The place from the excerpt stands there; an invented one is marked, not dropped.
      expect(first?.instruction?.places.map((x) => x.status)).toEqual(["ok", "bad_lines"]);
      // Every other contradiction is answered too, as not handled with a reason.
      expect(result?.items.slice(1).every((i) => i.skipped !== null)).toBe(true);
      // The report names each contradiction and carries the instructions, listed as a call of their own.
      const report = await p.report([]);
      expect(report.contradictions.length).toBe(result?.items.length);
      expect(report.fixes?.items[0]?.instruction?.task).toBe(first?.instruction?.task);
      expect(report.calls.find((c) => c.prompt === "fix")?.promptNow).toBe("gleich");

      await writeFile(join(root, "src/b/B.java"), "package b;\n\nimport a.A;\nclass B { int x; }\n");
      const later = await Project.open(root, client, { AINALYXR_DATA: data });
      expect((await later.fixes()).result?.changed).toEqual(["src/b/B.java"]);
    } finally {
      await done();
    }
  });

  it("detects a mark added during report assembly before returning a copyable instruction", async () => {
    const { p, root, data, done } = await project("BITTE ZWEI ANWEISUNGEN");
    const report = ProjectContradictions.prototype.report;
    const hook = vi.spyOn(ProjectContradictions.prototype, "report");
    try {
      await conflicts(p, data);
      expect((await finished(await p.startFix())).status).toBe("done");
      const q = await Project.open(root, client, { AINALYXR_DATA: data });
      const layer = (await q.contradictions()).items.find((c) => c.kind === "schicht")!;
      hook.mockImplementationOnce(async function (this: ProjectContradictions, overview) {
        const before = await report.call(this, overview);
        await q.changeContradiction({ key: layer.key, reason: "Beabsichtigt" });
        return before;
      });
      const result = await p.report([]);
      expect(result.fixes?.items[0]).toMatchObject({ marked: { reason: "Beabsichtigt" }, canCopy: false });
      expect(result.contradictions.find((c) => c.kind === "schicht")).toMatchObject({ marked: { reason: "Beabsichtigt" } });
    } finally { hook.mockRestore(); await done(); }
  });

  it("retains a marked instruction separately and leaves other W numbers usable", async () => {
    const { p, data, done } = await project("BITTE ZWEI ANWEISUNGEN");
    try {
      await conflicts(p, data);
      const screen = await p.fixes();
      expect((await finished(await p.startFix(undefined, null, screen.open!.token))).status).toBe("done");
      const layer = (await p.contradictions()).items.find((c) => c.kind === "schicht")!;
      await p.changeContradiction({ key: layer.key, reason: "Beabsichtigt" });
      const { result } = await p.fixes();
      expect(result?.items[0]).toMatchObject({ id: "W1", marked: { reason: "Beabsichtigt" }, canCopy: false });
      expect(result?.items[1]).toMatchObject({ id: "W2", canCopy: true });
      expect((await p.report([])).fixes).toEqual(result);
      await p.changeContradiction({ key: layer.key, reason: null });
      expect((await p.fixes()).result?.items[0]?.canCopy).toBe(true);
    } finally { await done(); }
  });

  it("compares the GD0 selection note even when all file hashes are unchanged, and protects legacy answers", async () => {
    const { root, data, done } = await project();
    try {
      await writeFile(join(root, "README.md"), "# Test");
      const p = await Project.open(root, client, { AINALYXR_DATA: data });
      await finished(p.startOverview());
      await p.changeSplit({ exclude: { path: "README.md", reason: "Historie" } });
      expect((await finished(await p.startFix())).status).toBe("done");
      expect((await p.fixes()).result?.context).toBe("aktuell");
      const q = await Project.open(root, client, { AINALYXR_DATA: data });
      const preview = (await p.fixes()).open!;
      await q.changeSplit({ exclude: { path: "README.md", reason: "Beispiel" } });
      await expect(p.startFix(undefined, null, preview.token)).rejects.toThrow(/geändert/);
      const report = await p.report([]);
      expect(report.fixes).toMatchObject({ context: "veraltet", changed: [] });
      expect(report.fixes?.items[0]?.canCopy).toBe(false);
      expect(report.calls.find((c) => c.prompt === "fix")?.status).toBe("veraltet");
      await p.changeSplit({ exclude: { path: "README.md", reason: "Historie" } });
      expect((await p.fixes()).result?.items[0]?.canCopy).toBe(true);
      await p.changeSplit({ keep: { path: "README.md", on: true } });
      expect((await p.fixes()).result?.context).toBe("veraltet");
      const file = join(await storedDir(data), "fixes.json");
      const earlier = JSON.parse(await readFile(file, "utf8"));
      delete earlier.guidanceKey;
      await writeFile(file, JSON.stringify(earlier));
      const legacy = await p.report([]);
      expect(legacy.fixes?.items[0]).toMatchObject({ id: "W1", canCopy: false });
      expect(legacy.calls.find((c) => c.prompt === "fix")?.status).toBe("unbelegt");
    } finally { await done(); }
  });

  it("checks only sent code lines for possible secrets and includes the GD0 selection note", async () => {
    const { p, data, root, done } = await project();
    try {
      await finished(p.startOverview());
      const file = join(await storedDir(data), "overview.json");
      const { answer, run } = JSON.parse(await readFile(file, "utf8"));
      const fake = "sk-" + "ERFUNDEN".repeat(4);
      await writeFile(join(root, "README.md"), "# Test");
      await writeFile(join(root, "src/b/B.java"), "package b;\n\nimport a.A;\nclass B {}\n" + "\n".repeat(20) + "// " + fake);
      const q = await Project.open(root, client, { AINALYXR_DATA: data });
      await q.importOverview(answer, run);
      expect((await finished(await q.startFix())).status).toBe("done");
      await q.changeSplit({ exclude: { path: "README.md", reason: "Test " + fake } });
      await expect(q.startFix()).rejects.toMatchObject({ hits: [expect.objectContaining({ pattern: "sk- key" })] });
    } finally { await done(); }
  });

  it("discards an answer that leaves a contradiction out, and keeps nothing of it", async () => {
    const { p, done } = await project("BITTE UNVOLLSTÄNDIG");
    try {
      expect((await finished(p.startOverview())).status).toBe("done");
      const job = await finished(await p.startFix());
      expect(job.status).toBe("failed");
      expect(job.error).toMatch(/W\d+/);
      expect((await p.fixes()).result).toBeNull();
    } finally {
      await done();
    }
  });
});

async function storedDir(data: string) {
  const dir = join(data, "projects");
  return join(dir, (await readdir(dir)).find((name) => !name.includes("."))!);
}

async function conflicts(p: Project, data: string) {
  expect((await finished(p.startOverview())).status).toBe("done");
  const file = join(await storedDir(data), "overview.json");
  const { answer, run } = JSON.parse(await readFile(file, "utf8"));
  answer.vorgabe_widersprueche = ["A", "B"].map((aussage) => ({
    aussage, fundstellen: [{ datei: "src/a/A.java", zeilen: "1", zitat: "package a;" }],
  }));
  await p.importOverview(answer, run);
  return (await p.contradictions()).items.filter((c) => c.kind === "vorgabe");
}

describe("a contradiction marked irrelevant (decision 85)", () => {
  it.each(["{", "null", '{"marks":[]}', '{"marks":{"one":{"reason":"x","at":"y","overviewAt":"z","files":null}}}'])(
    "refuses unreadable marks in the report and before writing (%s)", async (raw) => {
      const { p, data, done } = await project();
      try {
        const [item] = await conflicts(p, data);
        const file = join(await storedDir(data), "widersprueche.json");
        await writeFile(file, raw);
        await expect(p.report([])).rejects.toThrow(/Markierungen/);
        await expect(p.changeContradiction({ key: item!.key, reason: "X" })).rejects.toThrow(/Markierungen/);
        expect(await readFile(file, "utf8")).toBe(raw);
      } finally { await done(); }
    });

  it("keeps the earlier reason and shows missing evidence in the list and report", async () => {
    const { p, data, done } = await project();
    try {
      await conflicts(p, data);
      const dir = await storedDir(data);
      const { answer, run } = JSON.parse(await readFile(join(dir, "overview.json"), "utf8"));
      answer.vorgabe_widersprueche[0].fundstellen.push({ datei: "fehlt.md", zeilen: "1", zitat: "x" });
      await p.importOverview(answer, run);
      const c = (await p.contradictions()).items.find((x) => x.kind === "vorgabe")!;
      expect(c.markable).toBe(false);
      expect(c.blocked).toContain("fehlt.md");
      await expect(p.changeContradiction({ key: c.key, reason: "A" })).rejects.toThrow(/fehlt.md/);
      const old = { at: "t", reason: "früher", files: {}, overviewAt: run.at };
      await writeFile(join(dir, "widersprueche.json"), JSON.stringify({ marks: { [c.key]: old } }));
      expect((await p.fixes()).items.find((x) => x.key === c.key)).toMatchObject({ holds: false, mark: { reason: "früher" } });
      const row = (await p.report([])).contradictions.find((x) => x.kind === "vorgabe");
      expect(row).toMatchObject({ earlier: { reason: "früher" } });
      expect(row?.blocked).toContain("fehlt.md");
    } finally { await done(); }
  });

  it("does not transfer a mark or instructions to a different overview imported with the same timestamp", async () => {
    const { p, data, done } = await project();
    try {
      const [a] = await conflicts(p, data);
      await p.changeContradiction({ key: a!.key, reason: "A" });
      await finished(await p.startFix());
      const file = join(await storedDir(data), "overview.json");
      const { answer, run } = JSON.parse(await readFile(file, "utf8"));
      await p.importOverview({ ...answer, L1: { aussage: "Anderer Zweck" } }, run);
      const screen = await p.fixes();
      expect(screen.result?.stale).toBe(true);
      expect(screen.items.find((c) => c.key === a!.key)).toMatchObject({ holds: false, mark: { reason: "A" } });
    } finally { await done(); }
  });

  it("preserves independent marks in two windows and refuses an outdated undo", async () => {
    const { p, root, data, done } = await project();
    try {
      const [a, b] = await conflicts(p, data);
      const q = await Project.open(root, client, { AINALYXR_DATA: data });
      await Promise.all([p.changeContradiction({ key: a!.key, reason: "A" }, a!.token),
        q.changeContradiction({ key: b!.key, reason: "B" }, b!.token)]);
      const marked = (await p.contradictions()).items.filter((c) => c.holds);
      expect(marked.map((c) => c.mark?.reason)).toEqual(["A", "B"]);
      await expect(q.changeContradiction({ key: a!.key, reason: null }, a!.token)).rejects.toThrow(/geändert/);
      expect((await q.report([])).contradictions.filter((c) => "marked" in c && c.marked)).toHaveLength(2);
    } finally { await done(); }
  });

  it("refuses an older preview even if the number of open contradictions stayed the same", async () => {
    const { p, data, done } = await project();
    try {
      const [a, b] = await conflicts(p, data);
      await p.changeContradiction({ key: a!.key, reason: "A" });
      const preview = (await p.fixes()).open!;
      await p.changeContradiction({ key: a!.key, reason: null });
      await p.changeContradiction({ key: b!.key, reason: "B" });
      expect((await p.fixes()).open?.count).toBe(preview.count);
      await expect(p.startFix(undefined, null, preview.token).then(finished)).rejects.toThrow(/geändert/);
      expect((await p.fixes()).result).toBeNull();
    } finally { await done(); }
  });

  it("does not count for the work instructions, stays in the report as marked, and is reopened by a changed file", async () => {
    const { root, data, p, done } = await project();
    try {
      expect((await finished(p.startOverview())).status).toBe("done");
      const { items } = await p.contradictions();
      const layer = items.find((c) => c.kind === "schicht")!;
      expect(layer).toMatchObject({ markable: true, mark: null, holds: false });
      const before = (await p.fixes()).open!.count;
      await expect(p.changeContradiction({ key: layer.key, reason: "" })).rejects.toThrow(/Begründung/);
      await expect(p.changeContradiction({ key: layer.key })).rejects.toThrow(/Unbekannte/);
      const after = await p.changeContradiction({ key: layer.key, reason: "Gewollt so" });
      expect(after.items.find((c) => c.key === layer.key)).toMatchObject({ mark: { reason: "Gewollt so" }, holds: true, reopened: [] });
      const open = (await p.fixes()).open;
      expect(open?.marked).toBe(1);
      expect(open === null ? 0 : open.count).toBe(before - 1);
      const report = await p.report([]);
      expect(report.contradictions.find((c) => c.kind === "schicht")).toMatchObject({ marked: { reason: "Gewollt so" } });

      await writeFile(join(root, "src/b/B.java"), "package b;\n\nimport a.A;\nclass B { int y; }\n");
      const later = await Project.open(root, client, { AINALYXR_DATA: data });
      const again = (await later.contradictions()).items.find((c) => c.key === layer.key);
      expect(again).toMatchObject({ holds: false, mark: { reason: "Gewollt so" } });
      expect(again?.reopened.join(" ")).toContain("src/b/B.java");
      // Taken back, the mark is gone.
      expect((await later.changeContradiction({ key: layer.key, reason: null })).items.find((c) => c.key === layer.key)?.mark).toBeNull();
    } finally {
      await done();
    }
  });
});
