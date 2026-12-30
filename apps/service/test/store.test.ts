import { setting } from "./project-edit.js";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { unzip } from "./unzip.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Project } from "../src/project.js";
import { Application } from "../src/application.js";
import { zip } from "../src/zip.js";

const none = new URLSearchParams();

describe("a ZIP archive written without a dependency", () => {
  it("holds every entry unchanged, packed or stored, with UTF-8 names", () => {
    const entries = [
      { name: "inhalt.json", data: Buffer.from("{}"), modified: new Date() },
      { name: "daten/Größe.txt", data: Buffer.from("a".repeat(5000)), modified: new Date() },
      { name: "daten/leer", data: Buffer.alloc(0), modified: new Date() },
    ];
    const read = unzip(zip(entries));
    expect([...read.keys()]).toEqual(entries.map((e) => e.name));
    for (const e of entries) expect(read.get(e.name)?.equals(e.data)).toBe(true);
  });

  it("refuses a name that could leave the folder it is unpacked into, and a name twice", () => {
    const at = new Date();
    expect(() => zip([{ name: "../x", data: Buffer.alloc(1), modified: at }])).toThrow(/Unzulässig/);
    expect(() => zip([{ name: "/x", data: Buffer.alloc(1), modified: at }])).toThrow(/Unzulässig/);
    expect(() => zip([{ name: "a", data: Buffer.alloc(1), modified: at }, { name: "a", data: Buffer.alloc(1), modified: at }])).toThrow(/doppelt/);
  });
});

describe("the projects ainalyxr keeps", () => {
  let base = "";
  afterEach(async () => {
    if (base) await rm(base, { recursive: true, force: true });
  });

  async function setUp() {
    base = await mkdtemp(join(tmpdir(), "ainalyxr-store-"));
    const alpha = join(base, "alpha");
    const beta = join(base, "beta");
    for (const dir of [alpha, beta]) {
      await mkdir(dir);
      await writeFile(join(dir, "a.py"), "GEHEIM_IM_QUELLTEXT = 1\n");
    }
    const env = { AINALYXR_DATA: join(base, "data"), PATH: "", AINALYXR_CLIENT: process.execPath, AINALYXR_CLIENT_ARGS: JSON.stringify(["-e", "setTimeout(() => {}, 1500)", "--"]), AINALYXR_LMSTUDIO: "http://127.0.0.1:9" };
    return { alpha, beta, data: join(base, "data"), app: await Application.create(env) };
  }

  type Listed = { projects: { id: string; root: string | null; exists: boolean; openedAt: string | null; frame: { threat: boolean }; files: number }[]; current: string | null };

  it("refuses a prepared ZIP if even a ZIP-only file changes while choosing a destination", async () => {
    const { app, alpha, data } = await setUp();
    const opened = await app.call("POST", "/api/open", none, { path: alpha }) as { history: { project: string } };
    const id = opened.history.project;
    const extra = join(data, "projects", id, "extra");
    await writeFile(extra, "before");
    const pack = await app.call("GET", "/api/export", new URLSearchParams({ id }), {}) as { token: string };
    const check = () => app.call("POST", "/api/export/check", none, { id, token: pack.token });
    expect(await check()).toEqual({ current: true });
    await writeFile(extra, "after!");
    await expect(check()).rejects.toThrow();
    expect(await stat(extra)).toBeTruthy();
  });

  it("rejects an overview confirmed for another project with identical files", async () => {
    const { app, alpha, beta } = await setUp();
    const prepare = async (path: string) => {
      await app.call("POST", "/api/open", none, { path });
      await setting(app, "threat", "ki-fehler");
      return await setting(app, "environment", { kind: "unknown" }) as { dispatch?: { overview: string } };
    };
    const old = await prepare(alpha);
    await prepare(beta);
    await expect(app.call("POST", "/api/overview", none, { token: old.dispatch?.overview ?? "previous" })).rejects.toThrow();
    expect(app.running()).toBe(0);
  });

  it("preserves language and jobs from other projects when dismissing a held run", async () => {
    const { app, alpha, beta, data } = await setUp();
    await app.call("POST", "/api/open", none, { path: alpha });
    await setting(app, "threat", "ki-fehler");
    await setting(app, "environment", { kind: "unknown" });
    const job = await app.call("POST", "/api/overview", none, { token: (await app.call("GET", "/api/project", none, {}) as { dispatch: { overview: string } }).dispatch.overview }) as { id: string; status: string };
    const opened = await app.call("POST", "/api/open", none, { path: beta }) as { history: { project: string }; lang: unknown };
    const held = { id: "run", kind: "part", limit: 1, at: "2026-12-01T10:00:00Z", targets: ["A"], done: [], stopped: ["A"],
      spent: { reported: 0, estimated: 0 }, basis: "old", choice: { provider: "claude", model: "stand-in", effort: null },
      lang: "de", promptVersion: "old" };
    await writeFile(join(data, "projects", opened.history.project, "laeufe.json"), JSON.stringify({ angehalten: [held] }));
    try {
      const after = await app.call("POST", "/api/run/dismiss", none, { id: held.id });
      expect(after).toMatchObject({ lang: opened.lang, runs: { held: [] }, elsewhere: [{ root: alpha, job: { id: job.id } }] });
    } finally {
      if (job.status === "running") await app.call("POST", "/api/cancel", none, { what: "job", id: job.id });
      for (let i = 0; i < 200 && job.status === "running"; i++) await new Promise((r) => setTimeout(r, 20));
    }
  });

  it("lists them, the most recently opened first, with what was done and whether the directory is still there", async () => {
    const { alpha, beta, app } = await setUp();
    await app.call("POST", "/api/open", none, { path: alpha });
    await setting(app, "threat", "ki-fehler");
    await new Promise((r) => setTimeout(r, 15));
    await app.call("POST", "/api/open", none, { path: beta });
    let listed = (await app.call("GET", "/api/projects", none, {})) as Listed;
    expect(listed.projects.map((p) => p.root)).toEqual([beta, alpha]);
    expect(listed.current).toBe(listed.projects[0]?.id);
    expect(listed.projects.map((p) => p.frame.threat)).toEqual([false, true]);
    expect(listed.projects.every((p) => p.exists && p.openedAt !== null)).toBe(true);
    await rm(alpha, { recursive: true });
    listed = (await app.call("GET", "/api/projects", none, {})) as Listed;
    expect(listed.projects.find((p) => p.root === alpha)?.exists).toBe(false);
  });

  it("exports only published history, validates the requested state and deletes it with the project", async () => {
    const { alpha, app, data } = await setUp();
    const opened = await app.call("POST", "/api/open", none, { path: alpha }) as { history: { project: string; basis: string; revision: number } };
    const { project, basis, revision } = opened.history;
    const request = { operation: "op1", project, revision, basis };
    await app.call("POST", "/api/states", none, { name: "Old", request });
    await app.call("POST", "/api/states", none, { name: "Old", request });
    const list = await app.call("GET", "/api/states", none, {}) as { states: { id: string }[] };
    expect(list.states).toHaveLength(1);
    const state = list.states[0]!.id;
    const history = await app.call("GET", "/api/history", new URLSearchParams({ state }), {});
    expect(history).toMatchObject({ state: { name: "Old" } });
    expect(history).not.toHaveProperty("state.result");
    expect(history).not.toHaveProperty("state.manifest");
    expect(history).not.toHaveProperty("state.assessment");
    await expect(app.call("GET", "/api/history", new URLSearchParams({ state: "../unknown" }), {})).rejects.toThrow();
    await expect(app.call("POST", "/api/states", none, { name: "No revision" })).rejects.toThrow();
    const dir = join(data, "projects", project);
    const cycle = { kind: "start", reference: state };
    await app.call("POST", "/api/cycles", none, { action: cycle, request: { ...request, revision: 1, operation: "op2" } });
    await writeFile(join(dir, "review.json.x.neu"), "private");
    await writeFile(join(dir, "historie/objekte/left.json"), "private");
    const pack = await app.call("GET", "/api/export", new URLSearchParams({ id: project }), {}) as { data: string };
    const read = unzip(Buffer.from(pack.data, "base64"));
    const entries = [...read].filter(([name]) => name.startsWith("daten/"));
    const listed = await app.call("GET", "/api/projects", none, {}) as Listed;
    expect(listed.projects[0]).toMatchObject({ archive: { files: entries.length, bytes: entries.reduce((sum, [, data]) => sum + data.length, 0), states: 1, cycles: 1, active: true } });
    expect([...read.keys()].filter((name) => name.startsWith("daten/historie/"))).toHaveLength(2);
    expect([...read.keys()].some((name) => name.endsWith(".neu"))).toBe(false);
    const envelope = JSON.parse(read.get("daten/review.json")!.toString());
    const object = read.get(`daten/historie/objekte/${envelope.history[0].hash}.json`)!;
    expect(JSON.parse(object.toString()).state.id).toBe(state);
    const active = envelope.current.tracking.active;
    expect(active.reference).toBe(state);
    expect(JSON.parse(read.get(`daten/historie/objekte/${envelope.history[1].hash}.json`)!.toString()).event).toMatchObject({ cycle: active, action: cycle });
    expect(JSON.stringify([...read.values()].map((v) => v.toString()))).not.toContain("GEHEIM_IM_QUELLTEXT");
    await app.call("POST", "/api/delete", none, { id: project });
    await expect(stat(dir)).rejects.toMatchObject({ code: "ENOENT" });
    expect((await stat(alpha)).isDirectory()).toBe(true);
  });

  it("keeps the active review open when deleting is refused by another host", async () => {
    const { alpha, app, data } = await setUp();
    const opened = await app.call("POST", "/api/open", none, { path: alpha }) as { history: { project: string } };
    const id = opened.history.project;
    const job = { id: "0123456789ab", points: ["MA1"], group: null, kind: "check" };
    await writeFile(join(data, "projects", id, ".laufend-" + process.ppid + "-" + job.id), JSON.stringify(job));
    await expect(app.call("POST", "/api/delete", none, { id })).rejects.toThrow();
    expect(await app.call("GET", "/api/project", none, {})).toMatchObject({ root: alpha });
  });

  it("refuses new writes to the project until deletion has finished", async () => {
    const { alpha, app, data } = await setUp();
    const opened = await app.call("POST", "/api/open", none, { path: alpha }) as { history: { project: string; basis: string; revision: number } };
    const { project, basis, revision } = opened.history;
    const [deletion, saving] = await Promise.allSettled([
      app.call("POST", "/api/delete", none, { id: project }),
      app.call("POST", "/api/states", none, { name: "Too late", request: { project, basis, revision, operation: "late" } }),
    ]);
    expect(deletion).toMatchObject({ status: "fulfilled", value: { closed: true } });
    expect(saving).toMatchObject({ status: "rejected", reason: { status: 409 } });
    await expect(stat(join(data, "projects", project))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it.each(["/api/report", "/api/cycles"])("accepts a single rebuild during %s and rejects replay of the old request", async (route) => {
    const { alpha, app } = await setUp();
    const opened = await app.call("POST", "/api/open", none, { path: alpha }) as { history: { project: string; basis: string; revision: number } };
    const { project, basis, revision } = opened.history;
    const query = new URLSearchParams({ project, basis, revision: String(revision) });
    const notes = Project.prototype.notes;
    const hook = vi.spyOn(Project.prototype, "notes").mockImplementationOnce(async function (this: Project) {
      await this.saveState("Während des Lesens");
      return notes.call(this);
    });
    try {
      const result = await app.call("GET", route, query, {});
      expect(result).toMatchObject(route === "/api/report" ? { summary: { history: { project, revision: revision + 1 } } }
        : { project, revision: revision + 1, refreshed: { history: { project, revision: revision + 1 } } });
      await expect(app.call("GET", route, query, {})).rejects.toThrow();
    } finally { hook.mockRestore(); }
  });

  it("rejects a report for an old revision and a previous project, including cycle selection", async () => {
    const { alpha, beta, app } = await setUp();
    const opened = await app.call("POST", "/api/open", none, { path: alpha }) as { history: { project: string; basis: string; revision: number } };
    const { project, basis, revision } = opened.history;
    const query = new URLSearchParams({ project, basis, revision: String(revision) });
    await app.call("POST", "/api/states", none, { name: "A", request: { project, basis, revision, operation: "op" } });
    await expect(app.call("GET", "/api/report", query, {})).rejects.toThrow();
    await app.call("POST", "/api/open", none, { path: beta });
    for (const route of ["/api/report", "/api/cycles"]) await expect(app.call("GET", route, query, {})).rejects.toThrow();
  });

  it("exports what ainalyxr stored, with a table of contents, and no file of the project", async () => {
    const { alpha, app } = await setUp();
    await app.call("POST", "/api/open", none, { path: alpha });
    await setting(app, "threat", "ki-fehler");
    const { id } = ((await app.call("GET", "/api/projects", none, {})) as Listed).projects[0]!;
    const pack = (await app.call("GET", "/api/export", new URLSearchParams({ id }), {})) as { name: string; data: string; files: number };
    expect(pack.name).toMatch(/^ainalyxr-alpha-\d{4}-\d\d-\d\d\.zip$/);
    const read = unzip(Buffer.from(pack.data, "base64"));
    expect([...read.keys()]).toEqual(expect.arrayContaining(["inhalt.json", "daten/project.json", "daten/opened.json"]));
    expect([...read.keys()].some((name) => name.endsWith("a.py"))).toBe(false);
    for (const data of read.values()) expect(data.toString("utf8")).not.toContain("GEHEIM_IM_QUELLTEXT");
    const contents = JSON.parse(read.get("inhalt.json")!.toString("utf8")) as { projekt: string; hinweis: string; dateien: { pfad: string; sha256: string }[] };
    expect(contents.projekt).toBe(alpha);
    for (const term of ["Projektpfad", "Codezitate", "Testbelege", "Klärungsverlauf", "unverschlüsselte"]) expect(contents.hinweis).toContain(term);
    expect(contents.dateien).toHaveLength(pack.files);
    for (const f of contents.dateien) expect(createHash("sha256").update(read.get(f.pfad)!).digest("hex")).toBe(f.sha256);
  });

  it("deletes ainalyxr's folder of a project and never the project, and not while one of its calls runs", async () => {
    const { alpha, beta, data, app } = await setUp();
    await app.call("POST", "/api/open", none, { path: beta });
    await app.call("POST", "/api/open", none, { path: alpha });
    await setting(app, "threat", "ki-fehler");
    await setting(app, "environment", { kind: "unknown" });
    const ids = new Map(((await app.call("GET", "/api/projects", none, {})) as Listed).projects.map((p) => [p.root, p.id]));
    const { triage } = await app.call("GET", "/api/project", none, {}) as { triage: { token: string } };
    const job = (await app.call("POST", "/api/triage", none, { token: triage.token })) as { status: string };
    await expect(app.call("POST", "/api/delete", none, { id: ids.get(alpha) })).rejects.toMatchObject({ status: 409 });
    for (let i = 0; i < 200 && job.status === "running"; i++) await new Promise((r) => setTimeout(r, 20));

    expect(await app.call("POST", "/api/delete", none, { id: ids.get(alpha) })).toMatchObject({ closed: true, deleted: { root: alpha } });
    expect(await app.call("GET", "/api/project", none, {})).toBeNull();
    expect(await readdir(join(data, "projects"))).toEqual([ids.get(beta)]);
    expect((await stat(join(alpha, "a.py"))).isFile()).toBe(true);
    // Another project is not the open one; deleting it closes nothing.
    expect(await app.call("POST", "/api/delete", none, { id: ids.get(beta) })).toMatchObject({ closed: false });
    await expect(app.call("POST", "/api/delete", none, { id: "../../etc" })).rejects.toThrow(/Unbekanntes Projekt/);
    await expect(app.call("POST", "/api/delete", none, { id: ids.get(beta) })).rejects.toThrow();
  });
});
