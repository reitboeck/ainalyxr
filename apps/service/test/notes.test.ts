import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Connectors } from "../src/connectors.js";
import { Project, type Job } from "../src/project.js";
import { ProjectStore, projectId } from "../src/store.js";

const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
let root = "";
let data = "";
let project: Project;

async function finished(job: Job | Promise<Job>): Promise<Job> {
  const started = await job;
  for (let i = 0; i < 200 && started.status === "running"; i++) await new Promise((r) => setTimeout(r, 50));
  return started;
}

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "ainalyxr-project-"));
  data = await mkdtemp(join(tmpdir(), "ainalyxr-data-"));
  await mkdir(join(root, "src/a"), { recursive: true });
  await writeFile(join(root, "src/a/A.java"), "class A {\n  int x;\n}\n");
  await writeFile(join(root, "README.md"), "# Testprojekt\n");
  project = await Project.open(root, client, { AINALYXR_DATA: data });
  await project.setThreat("ki-fehler");
  await project.setEnvironment({ kind: "unknown" });
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
  await rm(data, { recursive: true, force: true });
});

describe("notes of the reviewer", () => {
  it("are stored at the project, a file, lines of a file, a question of the overview and of the classification", async () => {
    await project.changeNotes({ add: { anchor: { kind: "project" }, text: "  Gesamteindruck\r\nzweite Zeile  " } });
    await project.changeNotes({ add: { anchor: { kind: "file", path: "src/a/A.java", lines: null }, text: "Zur ganzen Datei" } });
    await project.changeNotes({ add: { anchor: { kind: "file", path: "src/a/A.java", lines: [2, 3] }, text: "Zu zwei Zeilen" } });
    await project.changeNotes({ add: { anchor: { kind: "overview", key: "L4" }, text: "Zur Struktur" } });
    await project.changeNotes({ add: { anchor: { kind: "classification", id: "S4" }, text: "Zu den Geheimnissen" } });
    const { list, error } = await project.notes();
    expect(error).toBeNull();
    expect(list.map((n) => [n.anchor.kind, n.text, n.now])).toEqual([
      ["project", "Gesamteindruck\nzweite Zeile", "gleich"],
      ["file", "Zur ganzen Datei", "gleich"],
      ["file", "Zu zwei Zeilen", "gleich"],
      ["overview", "Zur Struktur", "gleich"],
      ["classification", "Zu den Geheimnissen", "gleich"],
    ]);
    expect(list[2]?.anchor).toEqual({ kind: "file", path: "src/a/A.java", lines: [2, 3], sha256: expect.stringMatching(/^[0-9a-f]{64}$/) });
    // In the summary, so the app shows them; and in ainalyxr's folder of the project, so the export carries them.
    expect((await project.summary()).notes.list).toHaveLength(5);
    const pack = await ProjectStore.in({ AINALYXR_DATA: data }).describe(projectId(root));
    expect(pack.notes).toBe(5);
  });

  it("refuse what has no place or no text, and lines beyond the file", async () => {
    await expect(project.changeNotes({ add: { anchor: { kind: "project" }, text: "   " } })).rejects.toThrow(/leere Notiz/);
    await expect(project.changeNotes({ add: { anchor: { kind: "file", path: "gibt/es/nicht", lines: null }, text: "x" } })).rejects.toThrow(/gibt es im Projekt nicht/);
    await expect(project.changeNotes({ add: { anchor: { kind: "file", path: "src/a/A.java", lines: [2, 9] }, text: "x" } })).rejects.toThrow(/nur 3 Zeilen/);
    await expect(project.changeNotes({ add: { anchor: { kind: "overview", key: "L9" }, text: "x" } })).rejects.toThrow(/Unbekannte Änderung/);
    await expect(project.changeNotes({ add: { anchor: { kind: "classification", id: "S99" }, text: "x" } })).rejects.toThrow(/Unbekannte Änderung/);
    expect((await project.notes()).list).toHaveLength(5);
  });

  it("go to no model", async () => {
    // The stand-in fails when its prompt holds this; the notes hold it, the call does not.
    await project.changeNotes({ add: { anchor: { kind: "file", path: "src/a/A.java", lines: [1, 1] }, text: "BITTE SCHEITERN" } });
    await project.changeNotes({ add: { anchor: { kind: "project" }, text: "BITTE SCHEITERN" } });
    const job = await finished(project.startExplain("src/a/A.java"));
    expect(job.error).toBeUndefined();
    expect(job.status).toBe("done");
  });

  it("are changed and removed, and many changes at once all arrive", async () => {
    const first = (await project.notes()).list[0]!;
    await project.changeNotes({ change: { id: first.id, text: "Neu gefasst" } }, first.version);
    const changed = (await project.notes()).list[0]!;
    expect(changed.text).toBe("Neu gefasst");
    expect(changed.changed).not.toBeNull();
    expect(changed.at).toBe(first.at);
    await Promise.all(Array.from({ length: 12 }, (_, i) => project.changeNotes({ add: { anchor: { kind: "project" }, text: `Schnell ${i}` } })));
    expect((await project.notes()).list.filter((n) => n.text.startsWith("Schnell"))).toHaveLength(12);
    for (const n of (await project.notes()).list.filter((n) => n.text.startsWith("Schnell"))) await project.changeNotes({ remove: n.id }, n.version);
    await expect(project.changeNotes({ remove: first.id + "x" })).rejects.toThrow(/gibt es nicht mehr/);
    expect((await project.notes()).list.some((n) => n.text.startsWith("Schnell"))).toBe(false);
  });

  it("stay where they were written when the file changes, marked as written to an earlier state", async () => {
    await writeFile(join(root, "src/a/A.java"), "// davor\nclass A {\n  int x;\n}\n");
    const reopened = await Project.open(root, client, { AINALYXR_DATA: data });
    const lines = (await reopened.notes()).list.find((n) => n.text === "Zu zwei Zeilen");
    expect(lines?.now).toBe("geändert");
    expect(lines?.anchor).toMatchObject({ lines: [2, 3] });
  });

  it("show none and write nothing over a damaged file, and say where it lies", async () => {
    const file = join(data, "projects", projectId(root), "notes.json");
    await writeFile(file, "{ kaputt", "utf8");
    const reopened = await Project.open(root, client, { AINALYXR_DATA: data });
    const { list, error } = await reopened.notes();
    expect(list).toEqual([]);
    expect(error).toMatch(/kein gültiges JSON.*schreibt nichts darüber.*notes\.json/);
    await expect(reopened.changeNotes({ add: { anchor: { kind: "project" }, text: "x" } })).rejects.toThrow(/kein gültiges JSON/);
    expect(await readFile(file, "utf8")).toBe("{ kaputt");
  });
});
