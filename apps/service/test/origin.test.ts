import { createHash } from "node:crypto";
import { link, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OriginInspection, OriginPage } from "@ainalyxr/core";
import { Application } from "../src/application.js";
import { Project } from "../src/project.js";
import { Connectors } from "../src/connectors.js";
import * as store from "../src/store.js";
import { unzip } from "./unzip.js";

describe.runIf(process.platform === "linux")("review origin on Linux", () => {
  let base: string, data: string, upper: string, lower: string, old: string, id: string, app: Application;
  const env = () => ({ AINALYXR_DATA: data, PATH: "", AINALYXR_CLIENT: "/absent", AINALYXR_LMSTUDIO: "http://127.0.0.1:9" });
  const post = (route: string, body: Record<string, unknown>) => app.call("POST", "/api/" + route, new URLSearchParams(), body);
  const get = (route: string, query = {}) => app.call("GET", "/api/" + route, new URLSearchParams(query), {});
  const origin = (action: string, more = {}) => post("origin", { id, path: lower, action, ...more });
  const inspect = () => origin("inspect") as Promise<OriginInspection>;
  const confirm = (token: string) => origin("confirm", { token, confirmed: true });
  const current = () => new store.ProjectStore(data);
  const bytes = async () => {
    const files = await readdir(old, { recursive: true, withFileTypes: true });
    return Object.fromEntries(await Promise.all(files.filter(f => f.isFile()).map(async f => {
      const file = join(f.parentPath, f.name);
      return [file, (await readFile(file)).toString("base64")];
    })));
  };
  beforeEach(async () => {
    base = await mkdtemp(join(tmpdir(), "origin-"));
    data = join(base, "data");
    upper = join(base, "Team", "app");
    lower = join(base, "team", "app");
    id = createHash("sha256").update(upper.toLowerCase()).digest("hex").slice(0, 16);
    old = join(data, "projects", id);
    for (const dir of [upper, lower, old]) await mkdir(dir, { recursive: true });
    await writeFile(join(upper, "north.md"), "North");
    await writeFile(join(lower, "south.md"), "South");
    app = await Application.create(env());
  });
  afterEach(async () => { vi.restoreAllMocks(); await rm(base, { recursive: true, force: true }); });

  // Simulate only the old directory choice. Use the actual note, checkpoint and visit writers.
  async function original(last: string) {
    const mock = vi.spyOn(store, "projectDirectory").mockResolvedValue(old);
    try {
      const p = await Project.open(upper, new Connectors({ client: {
        command: "/absent", model: "none", timeoutMs: 2000,
      } }), env());
      await p.changeNotes({ add: { anchor: { kind: "project" }, text: "NorthNote" } });
      await p.saveState("OnlyNorth");
      await p.visit();
    } finally { mock.mockRestore(); }
    await writeFile(join(old, "opened.json"), JSON.stringify({ root: last, at: new Date().toISOString() }));
  }

  it.each([false, true])("isolates an already mixed review even with matching settings (%s)", async settings => {
    await original(lower);
    if (settings) await writeFile(join(old, "project.json"), JSON.stringify({ root: lower, threat: "ki-fehler", scope: null }));
    const saved = await bytes();
    const previous = join(base, "other");
    await mkdir(previous);
    await post("open", { path: previous });
    expect(await origin("check")).toMatchObject({ recorded: [lower] });
    await expect(post("open", { path: lower })).rejects.toThrow();
    expect(await get("project")).toMatchObject({ root: previous });
    const list = await get("projects");
    expect(list).toMatchObject({ earlier: [{ id }], projects: [{ root: previous }] });
    expect(JSON.stringify(list)).not.toContain("NorthNote");
    await expect(get("export", { id })).rejects.toThrow();
    await expect(post("delete", { id })).rejects.toThrow();
    await expect(current().describe(id)).rejects.toThrow();
    const inspection = await inspect();
    const read = async (name: string) => await origin("read", {
      index: inspection.files.findIndex(f => f.name.includes(name)), offset: 0, token: inspection.token,
    }) as OriginPage;
    expect((await read("notes.json")).text).toContain("NorthNote");
    expect((await read("historie/objekte/")).text).toContain("OnlyNorth");
    await expect(origin("confirm", { token: inspection.token })).rejects.toThrow();
    expect(await bytes()).toEqual(saved);
    await origin("separate");
    const fresh = store.projectId(lower);
    expect(await post("open", { path: lower })).toMatchObject({ notes: { list: [] }, history: { project: fresh, revision: 0 }, visit: { known: false } });
    app = await Application.create(env());
    expect(await get("projects")).toMatchObject({ earlier: [{ id, separate: true }] });
    await origin("separate");
    expect(await post("open", { path: lower })).toMatchObject({ history: { project: fresh } });
    await expect(confirm(inspection.token)).rejects.toThrow();
    await expect(confirm((await inspect()).token)).rejects.toThrow();
    const pack = await current().export(fresh);
    const contents = [...unzip(pack.data).values()].join("");
    expect(contents).not.toMatch(/OnlyNorth|NorthNote|north\.md|\.origin/);
    await post("delete", { id: fresh });
    expect(await bytes()).toEqual(saved);
  });

  it("keeps the original journal and isolates later writes by the old version", async () => {
    lower = upper;
    await original(upper);
    const journal = await readFile(join(old, "review.json"));
    const { token } = await inspect();
    await confirm(token);
    const destination = join(data, "projects", "verified", id);
    expect(await readFile(join(destination, "review.json"))).toEqual(journal);
    await mkdir(old);
    await writeFile(join(old, "opened.json"), JSON.stringify({ root: upper }));
    await writeFile(join(old, "notes.json"), "later private note");
    app = await Application.create(env());
    expect(await get("projects")).toMatchObject({ projects: [{ id }], earlier: [{ id, canConfirm: false, separate: true }] });
    expect(await post("open", { path: upper })).toMatchObject({ history: { project: id }, notes: { list: [{ text: "NorthNote" }] } });
    await origin("separate");
    const archive = unzip((await current().export(id)).data);
    expect([...archive.values()].join("")).not.toContain("later private note");
    expect(archive.get("daten/review.json")).toEqual(journal);
    const proof = JSON.parse(await readFile(destination + ".json", "utf8"));
    await writeFile(destination + ".json", JSON.stringify({ ...proof, token: "1".repeat(64) }));
    await expect(current().describe(id)).rejects.toThrow();
    await writeFile(destination + ".json", "{}");
    await expect(get("export", { id })).rejects.toThrow();
    await expect(post("delete", { id })).rejects.toThrow();
    await expect(get("project")).rejects.toThrow();
    expect(await get("projects")).toMatchObject({ projects: [], earlier: [
      { id, detached: true, canConfirm: false }, { id, detached: false, canConfirm: false },
    ] });
    const detached = await origin("inspect", { detached: true }) as OriginInspection;
    expect(detached.files.some(f => f.name === "review.json")).toBe(true);
    await expect(confirm(detached.token)).rejects.toThrow();
    await rm(old, { recursive: true });
    expect(await origin("check")).toMatchObject({ detached: true, canConfirm: false });
    await origin("separate", { detached: true });
    expect(await post("open", { path: upper })).toMatchObject({ notes: { list: [] } });
    expect(await readFile(join(destination, "review.json"))).toEqual(journal);
  });

  it("refuses a stale window after a different review is confirmed at the same path", async () => {
    await original(lower);
    await confirm((await inspect()).token);
    await post("open", { path: lower });
    const first = app;
    app = await Application.create(env());
    await post("delete", { id });
    await mkdir(old);
    await writeFile(join(old, "opened.json"), JSON.stringify({ root: lower }));
    await confirm((await inspect()).token);
    await expect(first.call("GET", "/api/report", new URLSearchParams(), {})).rejects.toThrow();
    await expect(first.call("POST", "/api/delete", new URLSearchParams(), { id })).rejects.toThrow();
    expect(await post("open", { path: lower })).toMatchObject({ notes: { list: [] } });
  });

  it("deletes only the confirmed folder and its proof", async () => {
    await original(lower);
    await confirm((await inspect()).token);
    await mkdir(old);
    await writeFile(join(old, "opened.json"), JSON.stringify({ root: lower }));
    const saved = await bytes();
    await post("delete", { id });
    expect(await readdir(join(data, "projects", "verified"))).toEqual([]);
    expect(await bytes()).toEqual(saved);
    await expect(post("open", { path: lower })).rejects.toThrow();
    await expect(get("export", { id })).rejects.toThrow();
  });

  it("checks ZIP-only material, large Unicode pages, concurrent changes and a failed move", async () => {
    await original(lower);
    const extra = "a".repeat(65535) + "🌳end";
    await writeFile(join(old, "extra.txt"), extra);
    const v = await inspect();
    const index = v.files.findIndex(f => f.name === "extra.txt");
    const page = (offset: number) => origin("read", { token: v.token, index, offset }) as Promise<OriginPage>;
    const first = await page(0);
    expect(first.next).toBe(65535);
    expect(first.text + (await page(first.next!)).text).toBe(extra);
    await writeFile(join(old, "extra.txt"), extra.replace("end", "abc"));
    await expect(confirm(v.token)).rejects.toThrow();
    await expect(page(0)).rejects.toThrow();
    const newer = await inspect();
    const before = await bytes();
    await mkdir(join(data, "projects", "verified", id + ".json"), { recursive: true });
    await expect(confirm(newer.token)).rejects.toThrow();
    expect(await bytes()).toEqual(before);
    await expect(get("export", { id })).rejects.toThrow();
  });

  it.each(["broken", "conflict", "absent", "link", "hardlink", "binary", "journal", "notes"])("never adopts %s data", async kind => {
    await original(lower);
    if (kind === "broken") await writeFile(join(old, "project.json"), "{");
    if (kind === "absent") await rm(join(old, "opened.json"));
    if (kind === "conflict") await writeFile(join(old, "project.json"), JSON.stringify({ root: upper, scope: null, threat: null }));
    if (kind === "link") await symlink(join(upper, "north.md"), join(old, "external"));
    if (kind === "hardlink") await link(join(upper, "north.md"), join(old, "external"));
    if (kind === "binary") await writeFile(join(old, "extra"), Buffer.from([255, 0]));
    if (kind === "notes") await writeFile(join(old, "notes.json"), "null");
    if (kind === "journal") await writeFile(join(old, "review.json"), "{}");
    const v = await inspect();
    expect(v.canConfirm).toBe(false);
    await expect(confirm(v.token)).rejects.toThrow();
    await origin("separate");
    expect(await origin("check")).toBeNull();
  });
});
