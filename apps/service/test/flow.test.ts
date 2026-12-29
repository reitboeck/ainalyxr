import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Connectors } from "../src/connectors.js";
import { Project, type Job } from "../src/project.js";

const leaf = (path: string) => path.split(/[\\/]/).pop() ?? "";
const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
let root = "";
let data = "";
let project: Project;

async function finished(job: Job): Promise<Job> {
  for (let i = 0; i < 200 && job.status === "running"; i++) await new Promise((r) => setTimeout(r, 50));
  return job;
}

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "ainalyxr-project-"));
  data = await mkdtemp(join(tmpdir(), "ainalyxr-data-"));
  await mkdir(join(root, "src/a"), { recursive: true });
  await mkdir(join(root, "src/b"), { recursive: true });
  await mkdir(join(root, "data"), { recursive: true });
  await writeFile(join(root, "src/a/A.java"), "class A {} // GEHEIMER-QUELLTEXT\n");
  await writeFile(join(root, "src/b/B.java"), "class B {}\n");
  await writeFile(join(root, "data/x.java"), "class Daten {}\n");
  await writeFile(join(root, "README.md"), "# Testprojekt\n");
  project = await Project.open(root, client, { AINALYXR_DATA: data });
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
  await rm(data, { recursive: true, force: true });
});

describe("read-only return from a check point", () => {
  it("requires the same project, loaded file and actual bytes, even at the same path and size", async () => {
    const path = "src/b/B.java";
    const file = (await project.summary()).files.find(f => f.path === path)!;
    const expected = { root: project.root, path, sha256: file.sha256 };
    const original = (await project.readingPlace(expected))!;
    expect(await project.readingPlace(expected, true)).toBeNull();
    expect(original.text).toBe("class B {}\n");
    await expect(project.readingPlace({ ...expected, root: data })).rejects.toThrow();
    await expect(project.readingPlace({ ...expected, sha256: "wrong" })).rejects.toThrow();
    await expect(project.readingPlace({ ...expected, path: "../B.java" })).rejects.toThrow();
    try {
      await writeFile(join(root, path), "class C {}\n");
      await expect(project.readingPlace(expected, true)).rejects.toThrow();
      await rm(join(root, path));
      await expect(project.readingPlace(expected, true)).rejects.toThrow();
      expect((await project.file(path)).text).toBe(original.text);
    } finally { await writeFile(join(root, path), "class B {}\n"); }
  });
});

describe("approach for a project: first look, parts, summary", () => {
  it("sends nothing before the threat assumption is set", () => {
    expect(() => project.startTriage()).toThrow(/Bedrohungsannahme/);
  });

  it("refuses to explain a file before the threat assumption is set", async () => {
    await expect(project.startExplain("src/a/A.java")).rejects.toThrow(/Bedrohungsannahme/);
  });

  it("names the statements that go along when a file is explained", async () => {
    expect((await project.file("src/a/A.java")).claims).toEqual([]);
    const other = await mkdtemp(join(tmpdir(), "ainalyxr-data-"));
    try {
      const fresh = await Project.open(root, client, { AINALYXR_DATA: other });
      const [id] = await readdir(join(other, "projects"));
      await writeFile(join(other, "projects", id ?? "", "overview.json"), JSON.stringify({ answer: {
        L1: { aussage: "Testprodukt" }, L5: [{ komponente: "Kern", dateien: ["src/a/A.java"] }],
      } }));
      expect((await fresh.file("src/a/A.java")).claims).toEqual([
        "Zum Produkt: Testprodukt", "Die Datei gehört zur Komponente „Kern“. Deren Aufgabe: nicht genannt",
      ]);
    } finally {
      await rm(other, { recursive: true, force: true });
    }
  });

  it("takes a first look without source text and turns the answer into scope and parts", async () => {
    await project.setThreat("ki-fehler");
    await project.setEnvironment({ kind: "unknown" });
    expect((await finished(project.startTriage())).status).toBe("done");
    const summary = await project.summary();
    expect(summary.scope).toEqual({ excludedDirs: ["data"], extensions: [".java"] });
    expect(summary.plan?.parts.map((p) => [p.name, p.files, p.status])).toEqual([["A", 1, "offen"], ["B", 1, "offen"]]);
    expect(summary.files.find((f) => f.path === "data/x.java")?.inScope).toBe(false);
    const stored = JSON.parse(await (await import("node:fs/promises")).readFile(join(data, "projects", (await import("node:fs/promises").then((fs) => fs.readdir(join(data, "projects"))))[0] ?? "", "plan.json"), "utf8")) as { answer: { sawSource: boolean }; run: { lang?: string } };
    expect(stored.answer.sawSource).toBe(false);
    // The result carries the language its prompt was in.
    expect(stored.run.lang).toBe("de");
  });

  it("says what a narrower scope leaves out of the plan, and sets the scope back as planned (section 54)", async () => {
    expect((await project.summary()).plan?.gaps).toEqual([]);
    await project.setScope({ excludedDirs: ["data", "src/b"], extensions: [".java"] });
    expect((await project.summary()).plan?.gaps).toEqual([{ path: "src", files: 1 }]);
    // Taking the folder back in below an excluded one: the deeper line decides.
    await project.setScope({ excludedDirs: ["data", "src"], includedDirs: ["src/b"], extensions: [".java"] });
    const narrowed = await project.summary();
    expect(narrowed.files.filter((f) => f.inScope && f.path.endsWith(".java")).map((f) => f.path)).toEqual(["src/b/B.java"]);
    expect(narrowed.plan?.gaps).toEqual([{ path: "src", files: 1 }]);
    await project.scopeByPlan();
    const back = await project.summary();
    expect(back.scope).toEqual({ excludedDirs: ["data"], extensions: [".java"] });
    expect(back.plan?.gaps).toEqual([]);
    expect(back.plan?.parts.map((p) => p.status)).toEqual(["offen", "offen"]);
  });

  it("refuses a summary while a part has no description", async () => {
    await expect(project.startSynthesis()).rejects.toThrow(/noch kein aktuelles Lagebild: A, B/);
  });

  it("describes each part, then joins them and checks the summary's locations against the code", async () => {
    expect((await finished(await project.startPart("A"))).status).toBe("done");
    expect((await finished(await project.startPart("B"))).status).toBe("done");
    expect((await project.summary()).plan?.parts.map((p) => p.status)).toEqual(["aktuell", "aktuell"]);
    expect((await project.summary()).overview.present).toBe(false);
    expect((await finished(await project.startSynthesis())).status).toBe("done");
    const overview = await project.overview();
    expect(overview?.from).toEqual(["A", "B"]);
    // One location was taken over correctly, one was invented by the stand-in.
    expect(overview?.locations).toEqual({ ok: 1, quote_not_found: 1 });
  });

  it("uses the project's choice, lets one call differ, and stores what was asked for", async () => {
    const stored = async () => (await project.file("src/b/B.java")).explanation?.run;
    expect((await project.summary()).choice).toEqual({ provider: "claude", model: "m", effort: null });
    await project.setChoice({ model: "claude-sonnet-5-5", effort: "low" });
    expect((await finished(await project.startExplain("src/b/B.java"))).status).toBe("done");
    expect((await stored())?.requested).toEqual({ provider: "claude", model: "claude-sonnet-5-5", effort: "low" });
    expect((await finished(await project.startExplain("src/b/B.java", project.allowed({ model: "claude-opus-5-5", effort: "max" })))).status).toBe("done");
    expect((await stored())?.requested).toEqual({ provider: "claude", model: "claude-opus-5-5", effort: "max" });
    // The single call did not change the project's choice, and it survives reopening.
    const again = await Project.open(root, client, { AINALYXR_DATA: data });
    expect((await again.summary()).choice).toEqual({ provider: "claude", model: "claude-sonnet-5-5", effort: "low" });
  });

  it("refuses a choice it does not offer and keeps the old one", async () => {
    await expect(project.setChoice({ model: "--settings", effort: null })).rejects.toThrow(/Unbekannte Wahl/);
    await expect(project.setChoice(null)).rejects.toThrow(/Unbekannte Wahl/);
    expect(() => project.allowed({ model: "claude-opus-5-5", effort: "--tools" })).toThrow(/Unbekannte Wahl/);
    expect((await project.summary()).choice.model).toBe("claude-sonnet-5-5");
  });

  it("keeps a choice that is not on offer now and refuses to send instead of taking another model", async () => {
    const other = await mkdtemp(join(tmpdir(), "ainalyxr-data-"));
    try {
      await Project.open(root, client, { AINALYXR_DATA: other });
      const [id] = await readdir(join(other, "projects"));
      const gone = { provider: "lmstudio", model: "qwen/q", effort: "off" };
      await writeFile(join(other, "projects", id ?? "", "project.json"), JSON.stringify({ root, scope: null, threat: "ki-fehler", environment: { kind: "unknown" }, choice: gone }));
      const again = await Project.open(root, client, { AINALYXR_DATA: other });
      expect((await again.summary()).choice).toEqual(gone);
      expect(() => again.startTriage()).toThrow(/Nicht gesendet: .*qwen\/q.*nicht verfügbar/);
    } finally {
      await rm(other, { recursive: true, force: true });
    }
  });

  it("keeps no empty or cut answer, and does not take an incomplete one for a description", async () => {
    const other = await mkdtemp(join(tmpdir(), "ainalyxr-data-"));
    const source = (text: string) => writeFile(join(root, "src/a/A.java"), `class A {} // ${text}\n`);
    const open = () => Project.open(root, client, { AINALYXR_DATA: other });
    try {
      await source("GEHEIMER-QUELLTEXT");
      const first = await open();
      await first.setThreat("ki-fehler");
      await first.setEnvironment({ kind: "unknown" });
      await finished(first.startTriage());
      await finished(await first.startPart("B"));

      for (const [mark, message] of [["BITTE LEER", /keine der acht Fragen/], ["BITTE ABSCHNEIDEN", /kein vollständiges JSON/]] as const) {
        await source(mark);
        const p = await open();
        const job = await finished(await p.startPart("A"));
        expect([job.status, job.error]).toEqual(["failed", expect.stringMatching(message)]);
        expect((await p.summary()).plan?.parts[0]?.status).toBe("offen");
      }

      await source("BITTE HALB");
      const half = await open();
      expect((await finished(await half.startPart("A"))).status).toBe("done");
      expect((await half.summary()).plan?.parts.map((x) => x.status)).toEqual(["unvollständig", "aktuell"]);
      expect((await half.part("A"))?.missing).toEqual(["L8"]);
      await expect(half.startSynthesis()).rejects.toThrow(/noch kein aktuelles Lagebild: A/);

      await source("BITTE LEER");
      const empty = await open();
      const job = await finished(await empty.startExplain("src/a/A.java"));
      expect([job.status, job.error]).toEqual(["failed", expect.stringMatching(/keinen Kommentar/)]);
      expect((await empty.summary()).files.find((f) => f.path === "src/a/A.java")?.explained).toBe(null);
    } finally {
      await rm(other, { recursive: true, force: true });
    }
  });

  it("names files that came into scope after the overview was made", async () => {
    const other = await mkdtemp(join(tmpdir(), "ainalyxr-data-"));
    try {
      await writeFile(join(root, "src/a/A.java"), "class A {}\n");
      const p = await Project.open(root, client, { AINALYXR_DATA: other });
      await p.setThreat("ki-fehler");
      await p.setEnvironment({ kind: "unknown" });
      await p.setScope({ excludedDirs: ["data", "src/b"], extensions: [".java"] });
      expect((await finished(p.startOverview())).status).toBe("done");
      expect((await p.overview())?.uncovered).toEqual([]);
      await p.setScope({ excludedDirs: ["data"], extensions: [".java"] });
      expect((await p.overview())?.uncovered).toEqual(["src/b/B.java"]);
    } finally {
      await rm(other, { recursive: true, force: true });
    }
  });

  it("shows how far a running call is, and nothing of that afterwards", async () => {
    const dir = await mkdtemp(join(tmpdir(), "ainalyxr-slow-"));
    try {
      await mkdir(join(dir, "src/a"), { recursive: true });
      await writeFile(join(dir, "src/a/A.java"), "class A {} // BITTE LANGSAM\n");
      const slow = await Project.open(dir, client, { AINALYXR_DATA: join(dir, "..", `${leaf(dir)}-data`) });
      await slow.setThreat("ki-fehler");
      await slow.setEnvironment({ kind: "unknown" });
      const job = slow.startOverview();
      const seen = () => slow.jobList()[0];
      for (let i = 0; i < 100 && seen()?.progress?.phase !== "antwort"; i++) await new Promise((r) => setTimeout(r, 10));
      expect(seen()?.progress).toMatchObject({ phase: "antwort", live: true, key: "L1", files: 0 });
      // The answer itself does not leave the service before it is complete and checked.
      expect(JSON.stringify(slow.jobList())).not.toContain("ZWISCHENSTAND");
      expect((await slow.summary()).overview.present).toBe(false);
      expect((await finished(job)).status).toBe("done");
      expect(seen()).not.toHaveProperty("progress");
      expect(JSON.stringify((await slow.overview())?.answer)).not.toContain("ZWISCHENSTAND");
    } finally {
      await rm(dir, { recursive: true, force: true });
      await rm(join(dir, "..", `${leaf(dir)}-data`), { recursive: true, force: true });
    }
  });

  it("reports a failed call as a failed job with the client's message", async () => {
    await writeFile(join(root, "src/a/A.java"), "class A {} // BITTE SCHEITERN\n");
    const again = await Project.open(root, client, { AINALYXR_DATA: data });
    expect((await again.summary()).plan?.parts[0]?.status).toBe("veraltet");
    const job = await finished(await again.startPart("A"));
    expect([job.status, job.error]).toEqual(["failed", expect.stringMatching(/Failed to authenticate/)]);
  });
});
