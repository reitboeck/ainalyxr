import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { beforeEach, afterEach, describe, it, expect } from "vitest";
import { Connectors } from "../src/connectors.js";
import { gitEnv, savedBlob } from "../src/git.js";
import { Project } from "../src/project.js";
import { readJournal, historyFile } from "../src/review-store.js";
import { projectId } from "../src/store.js";

let base: string, root: string, backup: string;
const old = "print('earlier')\r\n";
const recent = "print('current')\n";
const open = () => Project.open(root, new Connectors({ client: { command: "unavailable", model: "m", timeoutMs: 2000 } }),
  { AINALYXR_DATA: join(base, "data") });
const git = (dir: string, ...args: string[]) => execFileSync("git", ["-C", dir, "-c", "user.name=test", "-c",
  "user.email=t@example.invalid", ...args], { stdio: "pipe", env: gitEnv(process.env) });
const commit = (dir: string) => {
  git(dir, "init", "-q");
  git(dir, "config", "core.autocrlf", "false");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "invented");
};

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "ainalyxr-compare-"));
  root = join(base, "project");
  backup = join(base, "earlier");
  for (const dir of [root, backup]) {
    await mkdir(join(dir, "src"), { recursive: true });
    await writeFile(join(dir, "src/a.py"), old);
  }
});
afterEach(() => rm(base, { recursive: true, force: true }));

async function change(text = recent) {
  const p = await open();
  await p.saveState("A");
  await writeFile(join(root, "src/a.py"), text);
  const q = await open();
  const h = await q.states();
  const request = { ...h, left: h.states[0]!.id, right: null };
  const diff = await q.compare(request);
  return { q, request, diff, file: { token: diff.token, file: diff.files.find((f) => f.path === "src/a.py")!.id } };
}

describe("read-only state comparison", () => {
  it("compares the loaded bytes with an explicitly chosen folder, without opening it or writing a visit", async () => {
    const { q, diff, file, request } = await change();
    expect(diff.files[0]?.change).toBe("changed");
    expect(diff.comparable).toBe(false);
    expect((await q.compareFile(file)).left.problem).toBe("noGit");
    const dir = join(base, "data/projects", projectId(root));
    const prior = await readFile(join(dir, "review.json"));
    const folders = [backup, ""];
    await writeFile(join(root, "src/a.py"), "not loaded");
    expect(await q.compareFile({ ...file, folders })).toMatchObject({
      left: { text: old, endings: "CRLF", source: "folder" }, right: { text: recent, endings: "LF", source: "working" },
    });
    await writeFile(join(backup, "src/a.py"), "wrong");
    expect(await q.compareFile({ ...file, folders })).toMatchObject({ left: { problem: "mismatch", text: null }, right: { text: null } });
    expect(await readFile(join(dir, "review.json"))).toEqual(prior);
    expect(await readdir(dir)).not.toContain("besuch.json");
    expect(await readdir(join(base, "data/projects"))).toEqual([projectId(root)]);
    await expect(q.compare({ ...request, project: "other" })).rejects.toThrow();
    await expect(q.compare({ ...request, left: "../x" })).rejects.toThrow();
    await expect(q.compareFile({ ...file, token: "wrong" })).rejects.toThrow();
    await expect(q.compareFile({ ...file, file: "../x" })).rejects.toThrow();
    await expect(q.compareFile({ ...file, file: 100 })).rejects.toThrow();
    await expect((await open()).compareFile(file)).rejects.toThrow();
  });

  it("keeps the last three successful comparisons per open project and rejects expired tokens", async () => {
    const { q, request, file } = await change();
    await q.compare(request);
    await q.compare(request);
    await expect(q.compare({ ...request, basis: "expired" })).rejects.toThrow();
    const folders = [backup, ""];
    expect((await q.compareFile({ ...file, folders })).left.text).toBe(old);
    const latest = await q.compare(request);
    await expect(q.compareFile({ ...file, folders })).rejects.toThrow();
    expect((await q.compareFile({ ...file, folders, token: latest.token })).right.text).toBe(recent);
  });

  it("verifies the raw bytes before decoding Latin-1 and identifying an encoding-only change", async () => {
    const accented = "print('Grüße')\n";
    for (const dir of [root, backup]) await writeFile(join(dir, "src/a.py"), Buffer.from(accented, "latin1"));
    const { q, file } = await change("\ufeff" + accented);
    const result = await q.compareFile({ ...file, folders: [backup, ""] });
    expect(result.left).toMatchObject({ encoding: "Latin-1", text: accented });
    expect(result.right).toMatchObject({ encoding: "UTF-8 BOM", text: accented });
    expect(result.formatOnly).toBe(true);
    await writeFile(join(backup, "src/a.py"), accented);
    expect((await q.compareFile({ ...file, folders: [backup, ""] })).left.problem).toBe("mismatch");
  });

  it("checks integrity even for states between the two selected revisions", async () => {
    const p = await open();
    for (const name of ["A", "B", "C"]) await p.saveState(name);
    const h = await p.states();
    const [c, , a] = h.states;
    const dir = join(base, "data/projects", projectId(root));
    const selected = await readJournal(dir, new Set([a!.id, c!.id]));
    expect(selected.entries.map((e) => e.state?.name)).toEqual(["A", undefined, "C"]);
    await writeFile(join(dir, historyFile(selected.history[1]!.hash)), "{}");
    await expect(p.compare({ ...h, left: a!.id, right: c!.id })).rejects.toThrow(/Prüfverlauf/);
  });

  it("compares saved states in either order and identifies pure line ending changes", async () => {
    const { q, request, file } = await change(old.replace("\r", ""));
    expect((await q.compareFile({ ...file, folders: [backup, ""] })).formatOnly).toBe(true);
    await q.saveState("B");
    await expect(q.compare(request)).rejects.toThrow();
    const h = await q.states();
    const b = h.states[0]!.id;
    const diff = await q.compare({ ...h, left: b, right: request.left });
    expect(diff.left.revision).toBeGreaterThan(diff.right.revision);
    const texts = await q.compareFile({ token: diff.token, file: 0, folders: [root, backup] });
    expect(texts.left.text).toBe(old.replace("\r", ""));
    expect(texts.right.text).toBe(old);
    expect(texts.formatOnly).toBe(true);
    expect((await q.states()).revision).toBe(h.revision);
  });

  it("refuses symlinks, including linked parents inside the second folder", async () => {
    const { q, file } = await change();
    const read = () => q.compareFile({ ...file, folders: [backup, ""] });
    await rm(join(backup, "src"), { recursive: true });
    await mkdir(join(backup, "data"));
    await writeFile(join(backup, "data/a.py"), old);
    await symlink(join(backup, "data"), join(backup, "src"), process.platform === "win32" ? "junction" : "dir");
    expect((await read()).left.problem).toBe("excluded");
    await rm(join(backup, "src"));
    await mkdir(join(backup, "src"));
    await symlink("../data/a.py", join(backup, "src/a.py"));
    expect((await read()).left.problem).toBe("excluded");
  });

  it("loads the saved commit without a checkout and refuses a blob with the wrong hash", async () => {
    commit(root);
    const { q, file, request } = await change();
    git(root, "add", "-A");
    git(root, "commit", "-qm", "changed");
    expect(await q.compareFile(file)).toMatchObject({ left: { source: "git", text: old }, right: { text: recent } });
    const blob = (await q.reviewHistory(request.left)).state!.manifest.git!;
    expect(await savedBlob(root, blob, "src/a.py", 2)).toBe("large");
    expect(await savedBlob(root, "HEAD", "src/a.py", 200)).toBe("missing");
    expect(await savedBlob(root, blob, "../src/a.py", 200)).toBe("missing");
    expect(await readFile(join(root, "src/a.py"), "utf8")).toBe(recent);
    await writeFile(join(root, "src/a.py"), "uncommitted");
    const dirty = await open();
    await dirty.saveState("dirty");
    const h = await dirty.states();
    const cmp = await dirty.compare({ ...h, left: h.states[0]!.id, right: null });
    expect((await dirty.compareFile({ token: cmp.token, file: 0 })).left.problem).toBe("mismatch");
  });

  it("excludes untracked and ignored material in another checkout", async () => {
    const { q, file } = await change();
    await writeFile(join(backup, ".gitignore"), "*.py\n");
    commit(backup);
    expect((await q.compareFile({ ...file, folders: [backup, ""] })).left.problem).toBe("excluded");
    await rm(join(backup, ".gitignore"));
    expect((await q.compareFile({ ...file, folders: [backup, ""] })).left.problem).toBe("excluded");
    git(backup, "add", "src/a.py");
    expect((await q.compareFile({ ...file, folders: [backup, ""] })).left.text).toBe(old);
  });

  it("keeps binary data out and reports add, disappearance, copies, imports and network access", async () => {
    await writeFile(join(root, "stuff"), Buffer.from([1, 0, 3]));
    const p = await open();
    await p.saveState("A");
    await rm(join(root, "src/a.py"));
    await writeFile(join(root, "b.py"), old);
    await writeFile(join(root, "c.py"), old);
    await writeFile(join(root, "d.py"), "import b\nimport requests\nrequests.get(url)\n");
    const q = await open();
    const h = await q.states();
    const diff = await q.compare({ ...h, left: h.states[0]!.id, right: null });
    expect(diff.moves).toHaveLength(1);
    expect(diff.moves[0]!.after.map((n) => diff.files[n]!.path)).toEqual(["b.py", "c.py"]);
    expect(diff.facts?.relations).toContainEqual({ item: { from: "d.py", to: "b.py", line: 1 }, added: true });
    expect(diff.facts?.effects.some((e) => e.added && e.item.kind === "Netz")).toBe(true);
    const result = await q.compareFile({ token: diff.token, file: diff.files.find((f) => f.path === "stuff")!.id });
    expect(result.left.problem).toBe("unreadable");
    expect(result.right.text).toBeNull();
  });
});
