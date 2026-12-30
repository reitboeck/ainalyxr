import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { chmod, mkdir, mkdtemp, readdir, readFile, rm, symlink, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Connectors } from "../src/connectors.js";
import { Project } from "../src/project.js";

// Opening reads a project of unknown origin: nothing of it may run, nothing from outside of
// it may come in, and nothing may be missing without being named.

let base = "";
let root = "";
const git = (...args: string[]) => execFileSync("git", ["-C", root, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args], { stdio: "pipe" });
const open = () => Project.open(root, new Connectors({ client: { command: "does-not-exist", model: "m", timeoutMs: 1000 } }), { AINALYXR_DATA: join(base, "data") });
const gaps = async () => Object.fromEntries((await (await open()).summary()).gaps.map((g) => [g.path, g.reason]));

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "ainalyxr-open-"));
  root = join(base, "project");
  await mkdir(root);
});
afterEach(() => rm(base, { recursive: true, force: true }));

describe("opening a project", () => {
  it.runIf(process.platform === "linux")("keeps case-distinct Git paths and reports unreadable files and named pipes", async () => {
    await writeFile(join(root, "Parser.py"), "mode = 1\n");
    await writeFile(join(root, "parser.py"), "mode = 2\n");
    const locked = join(root, "private.py");
    await writeFile(locked, "mode = 3\n");
    git("init", "-q");
    git("add", "-A");
    git("commit", "-qm", "invented");
    const project = await open();
    expect((await project.file("Parser.py")).text).toBe("mode = 1\n");
    expect((await project.file("parser.py")).text).toBe("mode = 2\n");
    await rm(join(root, ".git"), { recursive: true });
    execFileSync("mkfifo", [join(root, "stream.py")]);
    await chmod(locked, 0);
    try {
      const missing = await gaps();
      expect(missing["stream.py"]).toMatch(/gewöhnliche Datei/);
      if (process.getuid!() !== 0) expect(missing["private.py"]).toMatch(/nicht lesbar/);
    } finally { await chmod(locked, 0o600); }
  });

  it("lists the root's own files like a folder, so that they can be kept from a model; guidance goes along anyway", async () => {
    await mkdir(join(root, "pkg"));
    await writeFile(join(root, "make.py"), "x = 1\n");
    await writeFile(join(root, "pkg/a.py"), "y = 2\n");
    await writeFile(join(root, "README.md"), "# Projekt\n");
    const project = await open();
    const sent = async () => (await project.summary()).files.filter((f) => f.inScope).map((f) => f.path).sort();
    // The guidance file is not counted: the line does not decide about it.
    expect((await project.summary()).dirs).toEqual([{ dir: "(Wurzel)", files: 1 }, { dir: "pkg", files: 1 }]);
    expect(await sent()).toEqual(["README.md", "make.py", "pkg/a.py"]);
    await project.setScope({ excludedDirs: ["(Wurzel)"], extensions: [".py"] });
    expect(await sent()).toEqual(["README.md", "pkg/a.py"]);
  });

  it("starts no program the repository's own configuration names, and writes nothing into it", async () => {
    git("init", "-q");
    await writeFile(join(root, "A.java"), "class A {}\n");
    await writeFile(join(root, ".gitattributes"), "*.java filter=evil\n");
    git("add", "-A");
    git("commit", "-qm", "x");
    // Git for Windows runs hooks and filters with its POSIX shell.
    const mark = (name: string) => join(base, name).replaceAll("\\", "/");
    git("config", "core.fsmonitor", `touch '${mark("fsmonitor")}'; false`);
    for (const kind of ["clean", "smudge", "process"]) git("config", `filter.evil.${kind}`, `touch '${mark(kind)}'; cat`);
    git("config", "filter.evil.required", "true");
    const hook = join(root, ".git/hooks/post-index-change");
    await mkdir(join(root, ".git/hooks"), { recursive: true });
    await writeFile(hook, `#!/bin/sh\ntouch '${mark("hook")}'\n`);
    await chmod(hook, 0o755);
    await writeFile(join(root, "A.java"), "class B {}\n");
    await utimes(join(root, "A.java"), 1, 1);
    const index = await readFile(join(root, ".git/index"));

    expect((await open()).state).toMatch(/Arbeitskopie mit Änderungen$/);
    expect(["fsmonitor", "clean", "smudge", "process", "hook"].filter((name) => existsSync(mark(name)))).toEqual([]);
    expect((await readFile(join(root, ".git/index"))).equals(index)).toBe(true);
  });

  it("does not ask for changes when a filter cannot be switched off", async () => {
    git("init", "-q");
    await writeFile(join(root, "A.java"), "class A {}\n");
    git("add", "-A");
    git("commit", "-qm", "x");
    git("config", "filter.a=b.clean", `touch '${join(base, "ran").replaceAll("\\", "/")}'; cat`);
    await writeFile(join(root, ".gitattributes"), "*.java filter=a=b\n");
    await writeFile(join(root, "A.java"), "class B {}\n");
    await utimes(join(root, "A.java"), 1, 1);
    expect((await open()).state).toMatch(/nicht geprüft$/);
    expect(existsSync(join(base, "ran"))).toBe(false);
  });

  it("follows no link, with git and without", async () => {
    await writeFile(join(base, "outside.txt"), "draußen");
    await mkdir(join(base, "elsewhere"));
    await writeFile(join(base, "elsewhere/x.py"), "draussen = 1\n");
    await symlink(join(base, "outside.txt"), join(root, "link.py"));
    await symlink(join(base, "elsewhere"), join(root, "dir"), "dir");
    const expected = { "link.py": expect.stringMatching(/Verknüpfung/), dir: expect.stringMatching(/Verknüpfung/) };
    expect(await gaps()).toEqual(expected);
    git("init", "-q");
    git("config", "core.symlinks", "true");
    git("add", "-A");
    git("commit", "-qm", "x");
    expect(await gaps()).toEqual(expected);
    expect((await (await open()).summary()).files).toEqual([]);
  });

  it("does not read through a folder that was replaced by a link", async () => {
    git("init", "-q");
    await mkdir(join(root, "src"));
    await writeFile(join(root, "src/x.py"), "innen = 1\n");
    git("add", "-A");
    git("commit", "-qm", "x");
    await mkdir(join(base, "elsewhere"));
    await writeFile(join(base, "elsewhere/x.py"), "draussen = 1\n");
    await rm(join(root, "src"), { recursive: true });
    await symlink(join(base, "elsewhere"), join(root, "src"), process.platform === "win32" ? "junction" : "dir");
    expect((await gaps())["src/x.py"]).toMatch(/außerhalb/);
  });

  it("keeps Unicode and spaces in project paths and uses forward slashes in stored names", async () => {
    root = join(base, "Prüfung & Entwurf");
    await mkdir(join(root, "München"), { recursive: true });
    const name = "München/mein Test.py";
    await writeFile(join(root, name), "x = 'ü'\r\n");
    git("init", "-q");
    git("add", "-A");
    git("commit", "-qm", "invented");
    const project = await open();
    expect((await project.summary()).files.map((f) => f.path)).toEqual([name]);
    expect((await project.file(name)).text).toBe("x = 'ü'\r\n");
    await project.saveState("Erste Prüfung");
    expect((await (await open()).states()).states).toHaveLength(1);
  });

  it("names source it could not read cleanly and files git does not track", async () => {
    git("init", "-q");
    await writeFile(join(root, "latin.py"), Buffer.from([0x78, 0x3d, 0xe4, 0x0a]));
    await writeFile(join(root, "gone.py"), "x = 1\n");
    await writeFile(join(root, "picture.bin"), Buffer.from([0, 1, 2]));
    git("add", "-A");
    git("commit", "-qm", "x");
    await rm(join(root, "gone.py"));
    await writeFile(join(root, "new.py"), "x = 1\n");
    await writeFile(join(root, "README.md"), "x\n".repeat(40_000));
    git("add", "README.md");
    expect(await gaps()).toEqual({
      "latin.py": "nicht in UTF-8; als Latin-1 gelesen (angenommen), Zeichen über 127 können falsch erscheinen", "gone.py": "von Git geführt, aber nicht vorhanden",
      "new.py": "von Git nicht geführt", "README.md": "Vorgabedatei, geht nur gekürzt mit",
    });
  });

  it("names folders it skips without git", async () => {
    await mkdir(join(root, "build"));
    await writeFile(join(root, "build/x.py"), "x = 1\n");
    expect(await gaps()).toEqual({ "build/": expect.stringMatching(/ohne Git-Stand/) });
  });

  it("names per file the kinds of outward effect it found, and only for code in scope", async () => {
    await mkdir(join(root, "raus"));
    await writeFile(join(root, "netz.py"), "import os\nx = os.environ['A']\nrequests.get(x)\nos.getenv('B')\n");
    await writeFile(join(root, "still.py"), "x = 1\n");
    await writeFile(join(root, "raus/weg.py"), "subprocess.run(['ls'])\n");
    const project = await open();
    await project.setScope({ excludedDirs: ["raus"], extensions: [".py"] });
    const effects = Object.fromEntries((await project.summary()).files.map((f) => [f.path, f.effects]));
    expect(effects).toEqual({ "netz.py": ["Netz", "Umgebung"], "still.py": [], "raus/weg.py": [] });
  });

  it("reads source that is not UTF-8 as Latin-1 and names the assumption; other such files stay unread", async () => {
    // "Größe" in a one-byte code page, as a Clipper program of an old system would have it.
    await writeFile(join(root, "alt.prg"), Buffer.from([0x3f, 0x20, 0x22, 0x47, 0x72, 0xf6, 0xdf, 0x65, 0x22, 0x0a]));
    await writeFile(join(root, "blob.dat"), Buffer.from([0xff, 0xfe, 0x41, 0x0a]));
    const project = await open();
    expect((await gaps())).toMatchObject({ "alt.prg": "nicht in UTF-8; als Latin-1 gelesen (angenommen), Zeichen über 127 können falsch erscheinen" });
    expect(Object.keys(await gaps())).not.toContain("blob.dat");
    expect((await project.file("alt.prg")).text).toBe('? "Größe"\n');
    expect((await project.file("blob.dat")).text).toBeNull();
  });
});

it("checks original bytes and omissions again before saving a review state", async () => {
  const blob = join(root, "image.dat");
  await writeFile(join(root, "legacy.prg"), Buffer.from([0x3f, 0x20, 0xe4, 0x0a]));
  await writeFile(blob, Buffer.from([0, 1]));
  const project = await open();
  await project.saveState("A");
  const [first] = (await project.states()).states;
  const { manifest } = (await project.reviewHistory(first!.id)).state!;
  expect(manifest.gaps).toContainEqual({ path: "legacy.prg", reason: "latin1" });
  expect(manifest.files.find((f) => f.path === "image.dat")?.readable).toBe(false);
  await writeFile(blob, Buffer.from([0, 2]));
  await expect(project.saveState("B")).rejects.toThrow(/image.dat/);
  await writeFile(blob, Buffer.from([0, 1]));
  await mkdir(join(root, "node_modules"));
  await expect(project.saveState("C")).rejects.toThrow(/node_modules/);
  expect((await project.states()).revision).toBe(first!.revision);
  expect((await project.file("legacy.prg")).text).toBe("? ä\n");
});

describe("what changed since the project was last opened (decision 81)", () => {
  const visit = async () => { const p = await open(); await p.visit(); return (await p.summary()).visit; };

  it("compares the files with those kept at the last opening and then keeps today's", async () => {
    await writeFile(join(root, "a.py"), "x = 1\n");
    await writeFile(join(root, "b.py"), "y = 2\n");
    await writeFile(join(root, "README.md"), "# Projekt\n");
    // The first time there is nothing to compare with, and that is said, not "nothing changed".
    expect(await visit()).toEqual({ before: null, known: false, changed: [], added: [], removed: [] });
    await writeFile(join(root, "a.py"), "x = 2\n");
    await rm(join(root, "b.py"));
    await writeFile(join(root, "c.py"), "z = 3\n");
    const second = await visit();
    expect(second).toMatchObject({ known: true, changed: ["a.py"], added: ["c.py"], removed: ["b.py"] });
    expect(typeof second.before).toBe("string");
    // Opened again without a change: nothing is said to have changed since.
    expect(await visit()).toMatchObject({ known: true, changed: [], added: [], removed: [] });
  });

  it("takes a kept comparison that cannot be read as none and keeps today's anew", async () => {
    await writeFile(join(root, "a.py"), "x = 1\n");
    const p = await open();
    await p.visit();
    const [id] = await readdir(join(base, "data", "projects"));
    await writeFile(join(base, "data", "projects", id!, "besuch.json"), "{\"at\": 1}");
    expect(await visit()).toMatchObject({ before: null, known: false, changed: [] });
    expect(await visit()).toMatchObject({ known: true, changed: [] });
  });

  it("is not compared before the project is opened through the service: the summary says the comparison is missing", async () => {
    await writeFile(join(root, "a.py"), "x = 1\n");
    expect((await (await open()).summary()).visit).toEqual({ before: null, known: false, changed: [], added: [], removed: [] });
  });
});
