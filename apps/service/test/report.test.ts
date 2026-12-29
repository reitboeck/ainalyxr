import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Connectors } from "../src/connectors.js";
import { Project, type Job } from "../src/project.js";
import { promptVersion } from "../src/prompt-version.js";

const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
let root = "";
let data = "";
let project: Project;

async function finished(job: Job | Promise<Job>): Promise<Job> {
  const started = await job;
  for (let i = 0; i < 200 && started.status === "running"; i++) await new Promise((r) => setTimeout(r, 50));
  expect(started.status).toBe("done");
  return started;
}

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "ainalyxr-project-"));
  data = await mkdtemp(join(tmpdir(), "ainalyxr-data-"));
  await mkdir(join(root, "src/a"), { recursive: true });
  await mkdir(join(root, "src/b"), { recursive: true });
  await writeFile(join(root, "src/a/A.java"), "class A {} // GEHEIMER-QUELLTEXT\n");
  await writeFile(join(root, "src/b/B.java"), "class B {}\n");
  await writeFile(join(root, "README.md"), "# Testprojekt\n");
  project = await Project.open(root, client, { AINALYXR_DATA: data });
  await project.setThreat("ki-fehler");
  await project.setEnvironment({ kind: "unknown" });
  await finished(project.startTriage());
  await finished(project.startPart("A"));
  await finished(project.startPart("B"));
  await finished(project.startSynthesis());
  await finished(project.startExplain("src/a/A.java"));
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
  await rm(data, { recursive: true, force: true });
});

describe("the data of a report", () => {
  it("lists every call whose result is kept, with the prompt it sent and the files it carried", async () => {
    const report = await project.report([]);
    expect(report.calls.map((c) => [c.prompt, c.what, c.status])).toEqual([
      ["triage", "Sichtung", "Plan"],
      ["part", "Lagebild des Teils „A“", "aktuell"],
      ["part", "Lagebild des Teils „B“", "aktuell"],
      ["synthesis", "Zusammenfassung aus 2 Teilen", "aktuell"],
      ["explain", "Kommentar zu src/a/A.java", "aktuell"],
    ]);
    expect(report.calls[0]?.files).toEqual([expect.objectContaining({ path: "README.md", now: "gleich" })]);
    expect(report.calls[1]?.files?.map((f) => [f.path, f.now])).toEqual([["README.md", "gleich"], ["src/a/A.java", "gleich"]]);
    expect(report.prompts.map((p) => p.key)).toEqual(["triage", "part", "synthesis", "overview", "explain", "check", "fix", "sort", "split", "followup", "challenge"]);
    // Each result names the version of the prompt's fixed text it was made with, and whether it still holds.
    expect(report.calls.map((c) => [c.prompt, c.run.promptVersion, c.promptNow])).toEqual(report.calls.map((c) => [c.prompt, promptVersion(c.prompt, "de"), "gleich"]));
    expect(new Set(report.calls.map((c) => c.run.promptVersion)).size).toBe(4);
  });

  it("carries the chosen comments without the file's text, and names a file asked for that has none", async () => {
    const report = await project.report(["src/a/A.java", "src/b/B.java"]);
    expect(report.comments.map((c) => c.entry.path)).toEqual(["src/a/A.java"]);
    expect(report.comments[0]).not.toHaveProperty("text");
    expect(report.comments[0]?.explanation?.sections.map((s) => s.text)).toEqual(["Eine Klasse."]);
    expect(report.left).toEqual(["src/b/B.java"]);
    // No source: the marker stands in the code of A and nowhere in what the report is made of.
    expect(JSON.stringify(report)).not.toContain("GEHEIMER-QUELLTEXT");
  });

  it("lists a missing selection once and still accounts for its earlier comment", async () => {
    const path = "src/a/A.java";
    await rm(join(root, path));
    try {
      const changed = await Project.open(root, client, { AINALYXR_DATA: data });
      const report = await changed.report([path, "src/b/B.java", path]);
      expect(report.left).toEqual([path, "src/b/B.java"]);
      expect(report.comments).toEqual([]);
      expect(report.calls.find((c) => c.prompt === "explain")).toMatchObject({
        status: "veraltet", files: [{ path, now: "fehlt" }],
      });
    } finally {
      await writeFile(join(root, path), "class A {} // GEHEIMER-QUELLTEXT\n");
    }
  });

  it("does not allow synthesis from parts whose original guidance changed on disk", async () => {
    await writeFile(join(root, "README.md"), "# Neues Testprojekt\n");
    try {
      const changed = await Project.open(root, client, { AINALYXR_DATA: data });
      const report = await changed.report([]);
      expect(report.calls.filter((c) => c.prompt === "part").map((c) => c.status)).toEqual(["veraltet", "veraltet"]);
      expect((await changed.summary()).plan?.synthesis.ready).toBe(false);
    } finally {
      await writeFile(join(root, "README.md"), "# Testprojekt\n");
    }
  });

  it("says which results a change made stale, and which file changed", async () => {
    await writeFile(join(root, "src/a/A.java"), "class A { int x; }\n");
    const changed = await Project.open(root, client, { AINALYXR_DATA: data });
    const report = await changed.report(["src/a/A.java"]);
    const explain = report.calls.find((c) => c.prompt === "explain");
    expect(explain?.status).toBe("veraltet");
    expect(explain?.files).toEqual([expect.objectContaining({ path: "src/a/A.java", now: "geändert" })]);
    expect(report.calls.find((c) => c.prompt === "synthesis")?.status).toBe("veraltet");
    expect(report.comments[0]?.explanation?.stale).toBe(true);
  });
});

describe("the checks beside each cited place of a summary", () => {
  it("marks the place the summary formed itself, apart from whether its quote stands there", async () => {
    const overview = await project.overview();
    expect(overview?.notFromParts).toEqual(["src/b/B.java|1|erfunden"]);
    expect(overview?.checks).toMatchObject({ "src/a/A.java|1|class": "ok", "src/b/B.java|1|erfunden": "quote_not_found" });
    expect(overview?.offPath).toEqual([]);
    // A quote that stands nowhere has no other place to name.
    expect(overview?.placeDetails).toEqual({});
  });
});

describe("the version of a prompt", () => {
  it("follows the fixed text and its language, and nothing of a single call", () => {
    expect(promptVersion("overview", "de")).toMatch(/^[0-9a-f]{12}$/);
    expect(promptVersion("overview", "de")).not.toBe(promptVersion("overview", "en"));
    expect(promptVersion("overview", "de")).not.toBe(promptVersion("part", "de"));
    expect(promptVersion("check", "en")).toBe(promptVersion("check", "en"));
  });
});
