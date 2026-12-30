import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setLanguage } from "@ainalyxr/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Application } from "../src/application.js";
import { Connectors } from "../src/connectors.js";
import { Project } from "../src/project.js";
import { projectId } from "../src/store.js";
import { withProjectLock } from "../src/project-storage.js";
import { unzip } from "./unzip.js";

let base: string, root: string, dir: string, settings: string;
const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
const env = () => ({ AINALYXR_DATA: join(base, "data"), PATH: "", AINALYXR_LMSTUDIO: "http://127.0.0.1:9" });
const open = () => Project.open(root, client, env());
const none = new URLSearchParams();
const baseSettings = () => ({ root, scope: null, threat: "ki-fehler", environment: { kind: "unknown" } });

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "ainalyxr-session-"));
  root = join(base, "project");
  dir = join(base, "data", "projects", projectId(root));
  settings = join(dir, "project.json");
  await mkdir(dir, { recursive: true });
  await mkdir(root);
  await writeFile(join(root, "a.py"), "x = 1\n");
});
afterEach(async () => {
  setLanguage("de");
  vi.restoreAllMocks();
  await rm(base, { recursive: true, force: true });
});

describe.runIf(process.platform === "linux")("case-sensitive project identity", () => {
  const oldId = (path: string) => createHash("sha256").update(path.toLowerCase()).digest("hex").slice(0, 16);
  it("keeps projects differing only by case separate before the first settings change", async () => {
    const app = await Application.create(env());
    const upper = join(base, "Atelier"), lower = join(base, "atelier");
    for (const path of [upper, lower]) await mkdir(path);
    const visit = async (path: string) => await app.call("POST", "/api/open", none, { path }) as {
      history: { project: string }; notes: { list: { text: string }[] };
    };
    const first = await visit(upper);
    const add = { project: first.history.project, add: { anchor: { kind: "project" }, text: "First only" } };
    await app.call("POST", "/api/notes", none, add);
    const second = await visit(lower);
    expect(second.notes.list).toEqual([]);
    expect(second.history.project).not.toBe(first.history.project);
    await expect(app.call("POST", "/api/notes", none, add)).rejects.toThrow(/Notiz/);
    expect((await visit(upper)).notes.list.map(n => n.text)).toEqual(["First only"]);
  });

  it.each(["opened.json", "project.json"])("retains an earlier ID from %s only after checking origin, with a separate lowercase sibling", async (file) => {
    const upper = join(base, "Archive"), lower = join(base, "archive");
    const id = oldId(upper);
    const old = join(base, "data", "projects", id);
    for (const path of [upper, lower, old]) await mkdir(path);
    await writeFile(join(old, file), JSON.stringify(file === "project.json"
      ? { ...baseSettings(), root: upper } : { root: upper, at: new Date().toISOString() }));
    const app = await Application.create(env());
    const visit = (path: string) => app.call("POST", "/api/open", none, { path });
    const origin = (action: string, path: string, more = {}) => app.call("POST", "/api/origin", none, { action, path, id, ...more });
    await expect(visit(lower)).rejects.toThrow();
    await origin("separate", lower);
    await expect(visit(upper)).rejects.toThrow();
    const inspected = await origin("inspect", upper) as { token: string };
    await origin("confirm", upper, { token: inspected.token, confirmed: true });
    expect(await visit(lower)).toMatchObject({ history: { project: projectId(lower) } });
    expect(projectId(lower)).not.toBe(id);
    const earlier = await Project.open(upper, client, env());
    await earlier.saveState("Original");
    const journal = join(base, "data", "projects", "verified", id, "review.json");
    const bytes = await readFile(journal);
    expect(await visit(upper)).toMatchObject({ history: { project: id } });
    expect(await app.call("GET", "/api/projects", none, {})).toMatchObject({ current: id });
    await app.call("POST", "/api/notes", none, { project: id, add: { anchor: { kind: "project" }, text: "Old" } });
    const reopened = await Project.open(upper, client, env());
    const h = await reopened.states();
    expect(h.project).toBe(id);
    expect(await reopened.compare({ ...h, left: h.states[0]!.id, right: null })).toMatchObject({ project: id });
    expect(await visit(lower)).toMatchObject({ notes: { list: [] } });
    expect(await readFile(journal)).toEqual(bytes);
    await expect(readFile(join(base, "data", "projects", projectId(upper), "opened.json"))).rejects.toMatchObject({ code: "ENOENT" });
    const archive = async (id: string) => {
      const pack = await app.call("GET", "/api/export", new URLSearchParams({ id }), {}) as { data: string };
      return unzip(Buffer.from(pack.data, "base64"));
    };
    expect((await archive(id)).get("daten/notes.json")?.toString()).toContain('"Old"');
    expect((await archive(projectId(lower))).has("daten/notes.json")).toBe(false);
    expect(await app.call("POST", "/api/delete", none, { id: projectId(lower) })).toMatchObject({ closed: true });
    expect(await visit(upper)).toMatchObject({ notes: { list: [{ text: "Old" }] } });
    expect(await app.call("POST", "/api/delete", none, { id })).toMatchObject({ closed: true });
    expect(await visit(upper)).toMatchObject({ notes: { list: [] }, history: { project: projectId(upper) } });
  });

  it.each(["unknown", "conflict", "broken", "duplicate"])("stops before changing an ambiguous legacy folder (%s)", async (kind) => {
    const old = join(base, "data", "projects", oldId(root));
    await mkdir(old);
    await writeFile(join(old, "notes.json"), "untouched");
    if (kind !== "unknown") await writeFile(join(old, "opened.json"), JSON.stringify({ root }));
    if (kind === "conflict") await writeFile(join(old, "project.json"), JSON.stringify({ ...baseSettings(), root: join(base, "Project") }));
    if (kind === "broken") await writeFile(join(old, "project.json"), "{");
    if (kind !== "duplicate") await rm(dir, { recursive: true });
    await expect(open()).rejects.toThrow(/eindeutigen Projektpfad/);
    expect(await readFile(join(old, "notes.json"), "utf8")).toBe("untouched");
    await expect(readFile(join(old, "besuch.json"))).rejects.toMatchObject({ code: "ENOENT" });
  });
});

describe("project settings", () => {
  it.each(["{", "null", "[]", '{"root":"elsewhere","scope":null,"threat":null}'])("refuses a damaged or foreign file %s without switching projects", async (raw) => {
    const app = await Application.create(env());
    const previous = join(base, "previous");
    await mkdir(previous);
    await app.call("POST", "/api/open", none, { path: previous });
    await writeFile(settings, raw);
    await expect(app.call("POST", "/api/open", none, { path: root })).rejects.toThrow(/project.json/);
    expect(await app.call("GET", "/api/project", none, {})).toMatchObject({ root: previous });
    expect(await readFile(settings, "utf8")).toBe(raw);
    await expect(readFile(join(dir, "besuch.json"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it.each([{ threat: "?" }, { scope: { extensions: [1], excludedDirs: [] } }, { choice: {} },
    { tools: [2] }, { lang: "?" }, { environment: { kind: "?" } }])("checks %j on opening and before writing", async (patch) => {
    const p = await open();
    const raw = JSON.stringify({ ...baseSettings(), ...patch });
    await writeFile(settings, raw);
    await expect(open()).rejects.toThrow(/project.json/);
    await expect(p.setThreat("ki-fehler")).rejects.toThrow(/project.json/);
    expect(await readFile(settings, "utf8")).toBe(raw);
  });

  it("does not mistake an unreadable file for a first opening", async () => {
    await mkdir(settings);
    await expect(open()).rejects.toThrow(/project.json/);
  });

  it("refreshes the saved model even if no review condition changed", async () => {
    const p = await open(), q = await open();
    const choice = { provider: "claude", model: "m", effort: "high" };
    await q.setChoice(choice);
    expect((await p.summary()).choice).toEqual(choice);
  });
});

describe("concurrent openings", () => {
  it("compares the second opening with the first even when both were prepared together", async () => {
    const p = await open(), q = await open();
    await Promise.all([p.visit(), q.visit()]);
    const visits = await Promise.all([p.summary(), q.summary()]);
    expect(visits.map((s) => s.visit.known).sort()).toEqual([false, true]);
  });

  it("does not claim unchanged files for invalid dates or file hashes", async () => {
    for (const bad of [{ at: "?", files: {} }, { at: new Date().toISOString(), files: { "a.py": "?" } }]) {
      await writeFile(join(dir, "besuch.json"), JSON.stringify(bad));
      const p = await open();
      await p.visit();
      expect((await p.summary()).visit.known).toBe(false);
    }
  });

  it("warns when the comparison cannot be published", async () => {
    await mkdir(join(dir, "besuch.json"));
    const p = await open();
    await p.visit();
    expect((await p.summary()).visit).toMatchObject({ known: false, saveFailed: true });
  });
});

describe("notes from two windows", () => {
  it.each(["edit", "delete"])("refuses a stale %s but permits an unrelated edit", async (action) => {
    const p = await open(), q = await open();
    for (const text of ["A", "B"]) await p.changeNotes({ add: { anchor: { kind: "project" }, text } });
    const [a, b] = (await q.notes()).list;
    await p.changeNotes({ change: { id: a!.id, text: "A1" } }, a!.version);
    const stale = action === "edit" ? { change: { id: a!.id, text: "A2" } } : { remove: a!.id };
    await expect(q.changeNotes(stale, a!.version)).rejects.toThrow(/Notiz/);
    await q.changeNotes({ change: { id: b!.id, text: "B1" } }, b!.version);
    expect((await p.notes()).list.map((n) => n.text)).toEqual(["A1", "B1"]);
  });

  it("does not overwrite a stored JSON null as if no file existed", async () => {
    const p = await open();
    await writeFile(join(dir, "notes.json"), "null");
    await expect(p.changeNotes({ add: { anchor: { kind: "project" }, text: "A" } })).rejects.toThrow();
    expect(await readFile(join(dir, "notes.json"), "utf8")).toBe("null");
  });
});

describe("several tabs using the same service", () => {
  it("refuses a stale field even after the host has refreshed, and accepts independent fields", async () => {
    const app = await Application.create(env());
    const initial = await app.call("POST", "/api/open", none, { path: root }) as { settingTokens: Record<string, string> };
    const tokens = initial.settingTokens;
    await app.call("POST", "/api/threat", none, { threat: "ki-fehler", token: tokens.threat });
    await expect(app.call("POST", "/api/threat", none, { threat: "feindliche-quelle", token: tokens.threat })).rejects.toThrow();
    await expect(app.call("POST", "/api/environment", none, { environment: { kind: "unknown" }, token: tokens.environment }))
      .resolves.toMatchObject({ threat: "ki-fehler", frame: { choice: { kind: "unknown" } } });
  });

  it("rejects a note for the previous project and a waiting write after a project switch", async () => {
    const app = await Application.create(env());
    const next = join(base, "next");
    await mkdir(next);
    await app.call("POST", "/api/open", none, { path: root });
    const add = { project: projectId(root), add: { anchor: { kind: "project" }, text: "A" } };
    let pending!: Promise<void>;
    await withProjectLock(dir, async () => {
      pending = expect(app.call("POST", "/api/notes", none, add)).rejects.toThrow(/Notiz/);
      await app.call("POST", "/api/open", none, { path: next });
    });
    await pending;
    await expect(app.call("POST", "/api/notes", none, add)).rejects.toThrow(/Notiz/);
    expect(await app.call("GET", "/api/project", none, {})).toMatchObject({ notes: { list: [] } });
    expect((await (await open()).notes()).list).toEqual([]);
  });
});

describe("language and settings in another window", () => {
  it("binds the language without blocking independent triage or reverting another window's threat", async () => {
    await writeFile(settings, JSON.stringify(baseSettings()));
    const p = await open(), other = await open();
    const slots = [await client.gate.enter(undefined), await client.gate.enter(undefined)];
    const job = p.startTriage();
    try {
      await expect.poll(() => client.gate.state.waiting).toBe(1);
      await other.setThreat("feindliche-quelle");
    } finally { slots.forEach((leave) => leave()); }
    await expect.poll(() => job.status).not.toBe("running");
    expect(job.status).toBe("done");
    expect(JSON.parse(await readFile(settings, "utf8"))).toMatchObject({ lang: "de", threat: "feindliche-quelle" });
  });

  it("stops a call when the first language was bound elsewhere", async () => {
    await writeFile(settings, JSON.stringify(baseSettings()));
    const p = await open();
    const slots = [await client.gate.enter(undefined), await client.gate.enter(undefined)];
    const job = p.startTriage();
    try {
      await expect.poll(() => client.gate.state.waiting).toBe(1);
      await writeFile(settings, JSON.stringify({ ...baseSettings(), lang: "en" }));
    } finally { slots.forEach((leave) => leave()); }
    await expect.poll(() => job.status).toBe("failed");
    expect(job).toMatchObject({ sent: false, error: expect.stringContaining("Projektsprache") });
    expect((await p.usage()).calls).toBe(0);
    expect((await open()).boundLanguage).toBe("en");
  });

  it("honours a legacy model selection and earliest stored language on an unrelated edit", async () => {
    await writeFile(settings, JSON.stringify({ ...baseSettings(), choice: { model: "formerly available" } }));
    await writeFile(join(dir, "old.json"), JSON.stringify({ run: { model: "m", inputTokens: 1, lang: "en", at: "2026-01-02T03:04:05Z" } }));
    const p = await open();
    await p.setThreat("feindliche-quelle");
    expect(p.choice).toEqual({ provider: "claude", model: "formerly available", effort: null });
    expect((await open()).boundLanguage).toBe("en");
  });
});

it("retains the previous project when the settings become corrupt during inventory", async () => {
  const app = await Application.create(env());
  const previous = join(base, "previous");
  await mkdir(previous);
  await app.call("POST", "/api/open", none, { path: previous });
  await writeFile(settings, JSON.stringify(baseSettings()));
  vi.spyOn(app.connectors, "ready").mockImplementationOnce(async () => { await writeFile(settings, "{"); });
  await expect(app.call("POST", "/api/open", none, { path: root })).rejects.toThrow(/project.json/);
  expect(await app.call("GET", "/api/project", none, {})).toMatchObject({ root: previous });
  await expect(readFile(join(dir, "besuch.json"))).rejects.toMatchObject({ code: "ENOENT" });
});

it("does not overwrite a newer environment or create an orphan catalogue from a stale tab", async () => {
  const app = await Application.create(env());
  const s = await app.call("POST", "/api/open", none, { path: root }) as { settingTokens: { environment: string } };
  const token = s.settingTokens.environment;
  await app.call("POST", "/api/environment", none, { environment: { kind: "unknown" }, token });
  const create = { name: "Lager", owner: "Team", about: "Inventur" };
  await expect(app.call("POST", "/api/catalogue", none, { create, token })).rejects.toThrow(/project.json/);
  await expect(readFile(join(base, "data", "kataloge", "lager.json"))).rejects.toMatchObject({ code: "ENOENT" });
});

it("does not let a second open replace the first opening or its cancellation", async () => {
  const app = await Application.create(env());
  let resume!: () => void;
  const waiting = new Promise<void>((resolve) => { resume = resolve; });
  const ready = vi.spyOn(app.connectors, "ready").mockImplementationOnce(() => waiting);
  const first = app.call("POST", "/api/open", none, { path: root });
  await expect.poll(() => ready.mock.calls.length).toBe(1);
  try {
    await expect(app.call("POST", "/api/open", none, { path: root })).rejects.toMatchObject({ status: 409 });
  } finally {
    resume();
    await first;
  }
  expect(await app.call("GET", "/api/project", none, {})).toMatchObject({ root, visit: { known: false } });
});
