import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Connectors } from "../src/connectors.js";
import { Project, type Job } from "../src/project.js";

// A directory under review often carries the tools it was analysed with. They are not the
// product: recognised by fixed marks, they are kept out once, named, and left to the user.

const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
const tool = "werkzeuge/ghidra_1";
let base = "";
let root = "";
let data = "";
const open = () => Project.open(root, client, { AINALYXR_DATA: data });
const put = async (path: string, text: string) => { await mkdir(dirname(join(root, path)), { recursive: true }); await writeFile(join(root, path), text); };
const sent = async (project: Project) => (await project.summary()).files.filter((f) => f.inScope).map((f) => f.path).sort();
const finished = async (job: Job) => { for (let i = 0; i < 200 && job.status === "running"; i++) await new Promise((r) => setTimeout(r, 50)); return job; };

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "ainalyxr-tools-"));
  root = join(base, "project");
  data = join(base, "data");
  await put("src/a/A.java", "class A {}\n");
  await put("src/b/B.java", "class B {}\n");
  // Nothing of a real tool: empty files with the names that mark an installation.
  await put(`${tool}/ghidraRun`, "#!/bin/sh\n");
  await put(`${tool}/Ghidra/application.properties`, "application.name=Platzhalter\n");
  await put(`${tool}/Ghidra/Debug/Agent.java`, "class Agent { java.net.ServerSocket s; }\n");
});
afterEach(() => rm(base, { recursive: true, force: true }));

describe("analysis tools in a reviewed directory", () => {
  it("keeps the previous plan and scope when a malformed area would silently exclude a folder", async () => {
    const p = await open();
    await p.setThreat("ki-fehler");
    await p.setEnvironment({ kind: "unknown" });
    expect((await finished(p.startTriage())).status).toBe("done");
    const before = await p.summary();
    await put("README.md", "BITTE FALSCHER PLAN");
    const q = await open();
    expect((await finished(q.startTriage())).status).toBe("failed");
    const after = await q.summary();
    expect(after.plan!.run).toEqual(before.plan!.run);
    expect(after.scope).toEqual(before.scope);
    expect(after.plan!.unseen).toEqual(["Inhalte der Quelldateien"]);
    const [id] = await readdir(join(data, "projects"));
    const discarded = join(data, "projects", id!, "verworfen");
    const [file] = await readdir(discarded);
    const kept = JSON.parse(await readFile(join(discarded, file!), "utf8"));
    expect(kept.art).toBe("triage");
    expect(kept.antwort).toContain('"senden":"ja"');
  });

  it("refuses a triage from a window that would still send a tool excluded in another window", async () => {
    const p = await open();
    await p.setThreat("ki-fehler");
    await p.setEnvironment({ kind: "unknown" });
    await p.setScope({ excludedDirs: [], extensions: [".java"] });
    await (await open()).setScope({ excludedDirs: [tool], extensions: [".java"] });
    expect((await finished(p.startTriage())).status).toBe("failed");
    expect((await (await open()).summary()).plan).toBeNull();
  });

  it("sends no build excerpt from an excluded tool, but includes it when the reviewer enables the tool", async () => {
    const path = `${tool}/package.json`;
    await put(path, '{"name":"example"}');
    const p = await open();
    await p.setThreat("ki-fehler");
    await p.setEnvironment({ kind: "unknown" });
    const excerpts = async () => {
      expect((await finished(p.startTriage())).status).toBe("done");
      return (await p.report([])).calls.find((c) => c.prompt === "triage")!.files!.map((f) => f.path);
    };
    expect(await excerpts()).not.toContain(path);
    await p.setScope({ excludedDirs: [], extensions: [".java"] });
    expect(await excerpts()).toContain(path);
  });

  it("a deeper area proposed by a plan cannot re-enable a file inside an excluded tool", async () => {
    await put("README.md", "BITTE WERKZEUG");
    const p = await open();
    await p.setThreat("ki-fehler");
    await p.setEnvironment({ kind: "unknown" });
    expect((await finished(p.startTriage())).status).toBe("done");
    expect(await sent(p)).not.toContain(`${tool}/Ghidra/Debug/Agent.java`);
    expect((await p.summary()).tools[0]!.scoped).toBe(0);
  });

  it("can record a review state immediately after a new tool was recognised on reopening", async () => {
    await (await open()).setScope({ excludedDirs: [tool], extensions: [".java"] });
    await put("extra/package.json", '{"name":"rea-agents"}');
    const p = await open();
    expect(p.scope.excludedDirs).toContain("extra");
    await p.saveState("New tool");
  });

  it("refuses to overwrite a newer scope in a second window", async () => {
    const p = await open(), q = await open();
    await p.setScope({ excludedDirs: [tool, "src/a"], extensions: [".java"] });
    await expect(q.setScope({ excludedDirs: [tool, "src/b"], extensions: [".java"] })).rejects.toThrow(/project.json/);
    expect((await open()).scope.excludedDirs).toEqual([tool, "src/a"]);
  });

  it("keeps independent changes to the scope and threat in different windows", async () => {
    const p = await open(), q = await open();
    await p.setScope({ excludedDirs: [tool, "src/a"], extensions: [".java"] });
    await q.setThreat("feindliche-quelle");
    const s = await (await open()).summary();
    expect(s.threat).toBe("feindliche-quelle");
    expect(s.scope.excludedDirs).toContain("src/a");
  });

  it("keeps project notes written in parallel by two windows", async () => {
    const p = await open(), q = await open();
    const add = (project: Project, text: string) => project.changeNotes({ add: { anchor: { kind: "project" }, text } });
    const writes = await Promise.allSettled([add(p, "Links"), add(q, "Rechts")]);
    expect(writes.map((w) => w.status)).toEqual(["fulfilled", "fulfilled"]);
    expect((await q.notes()).list.map((n) => n.text).sort()).toEqual(["Links", "Rechts"]);
  });

  it("keeps a recognised tool out from the first reading on, and says what it found and by what", async () => {
    const summary = await (await open()).summary();
    expect(summary.tools).toEqual([{ what: "Ghidra, installiert", mark: "ghidraRun und Ghidra/application.properties", paths: [tool], files: 3, scoped: 0, out: true, by: null }]);
    expect(summary.knownTools).toEqual(["Ghidra", "REA"]);
    expect(summary.scope.excludedDirs).toEqual([tool]);
    expect(summary.files.filter((f) => f.inScope).map((f) => f.path)).toEqual(["src/a/A.java", "src/b/B.java"]);
    // It has a block of its own; the list of folders does not name it a second time.
    expect(summary.dirs.map((d) => d.dir)).toEqual(["src", "werkzeuge"]);
  });

  it("keeps it out once in a project whose scope was stored before, and leaves it in when the user takes it back", async () => {
    await open();
    const [id] = await readdir(join(data, "projects"));
    await writeFile(join(data, "projects", id ?? "", "project.json"), JSON.stringify({ root, scope: { excludedDirs: [], extensions: [".java"] }, threat: null }));
    const project = await open();
    expect((await project.summary()).scope.excludedDirs).toEqual([tool]);
    await project.setScope({ excludedDirs: [], extensions: [".java"] });
    const again = await open();
    expect(await sent(again)).toContain(`${tool}/Ghidra/Debug/Agent.java`);
    expect((await again.summary()).tools[0]).toMatchObject({ out: false, by: null, scoped: 1 });
  });

  it("says when a tool is out because a folder above it is", async () => {
    const project = await open();
    await project.setScope({ excludedDirs: ["werkzeuge"], extensions: [".java"] });
    expect((await project.summary()).tools[0]).toMatchObject({ out: false, by: "werkzeuge", scoped: 0 });
  });

  it("does not let a plan bring a tool back in, but leaves one in that the user took back", async () => {
    const project = await open();
    await project.setThreat("ki-fehler");
    await project.setEnvironment({ kind: "unknown" });
    expect((await finished(project.startTriage())).status).toBe("done");
    // The plan of the stand-in names neither the tool nor its folder.
    expect((await project.summary()).scope.excludedDirs).toEqual(["data", tool]);
    expect((await project.summary()).plan?.parts.map((p) => p.name)).toEqual(["A", "B"]);

    await project.setScope({ excludedDirs: [], extensions: [".java"] });
    expect((await finished(project.startTriage())).status).toBe("done");
    expect((await project.summary()).scope.excludedDirs).toEqual(["data"]);
    expect((await project.summary()).plan?.parts.map((p) => [p.name, p.note])).toEqual([["A", null], ["B", null], ["Übrige Dateien", "vom Plan nicht zugeordnet"]]);
  });
});

describe("foreign projects inside a project (decision 74)", () => {
  it("names a probable foreign project as a hint and leaves the scope to the user", async () => {
    await put("src/vendor/lib/LICENSE", "Invented licence text\n");
    await put("src/vendor/lib/pom.xml", "<project/>\n");
    await put("src/vendor/lib/L.java", "class L {}\n");
    const project = await open();
    const summary = await project.summary();
    expect(summary.foreign).toEqual([{ path: "src/vendor/lib", mark: "eigene LICENSE und eigene pom.xml im selben Ordner", files: 3, scoped: 1 }]);
    // Never kept out by itself, unlike a tool.
    expect(summary.scope.excludedDirs).toEqual([tool]);
    expect(await sent(project)).toContain("src/vendor/lib/L.java");
    // One click: the folder enters the excluded folders.
    await project.setScope({ excludedDirs: [tool, "src/vendor/lib"], extensions: [".java"] });
    expect((await project.summary()).foreign[0]).toMatchObject({ scoped: 0 });
    expect(await sent(project)).toEqual(["src/a/A.java", "src/b/B.java"]);
  });
});

it("keeps a deliberate restoration from another window even when the old stored scope looks identical", async () => {
  await (await open()).setScope({ excludedDirs: [tool], extensions: [".java"] });
  await put("extra/package.json", '{"name":"rea-agents"}');
  const p = await open(), q = await open();
  expect(p.scope.excludedDirs).toContain("extra");
  await q.setScope({ excludedDirs: [tool], extensions: [".java"] });
  await p.setThreat("ki-fehler");
  expect((await open()).scope.excludedDirs).toEqual([tool]);
  expect(p.scope.excludedDirs).toEqual([tool]);
});
