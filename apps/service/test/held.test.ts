import { setting } from "./project-edit.js";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Application } from "../src/application.js";
import { Connectors } from "../src/connectors.js";
import { Held, Project, type Job } from "../src/project.js";

const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
// Put together here, so that this file itself holds nothing that looks like a key.
const fake = (n: number) => `sk-${"ERFUNDEN".repeat(4)}${n}`;
let root = "";
let data = "";
const stand = (p: string) => join(root, p);

async function finished(job: Job): Promise<Job> {
  for (let i = 0; i < 200 && job.status === "running"; i++) await new Promise((r) => setTimeout(r, 50));
  return job;
}
async function held(start: () => Job | Promise<Job>): Promise<Held> {
  try {
    await start();
  } catch (error) {
    if (error instanceof Held) return error;
    throw error;
  }
  throw new Error("not held");
}
const open = async () => {
  const p = await Project.open(root, client, { AINALYXR_DATA: data });
  await p.setThreat("ki-fehler");
  await p.setEnvironment({ kind: "unknown" });
  return p;
};
const stored = async (file: string) => readFile(join(data, "projects", (await readdir(join(data, "projects")))[0] ?? "", file), "utf8");

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "ainalyxr-held-"));
  data = await mkdtemp(join(tmpdir(), "ainalyxr-data-"));
  await mkdir(stand("src/a"), { recursive: true });
  await mkdir(stand("src/b"), { recursive: true });
  await writeFile(stand("src/a/A.java"), `class A {}\n// ${fake(1)}\n`);
  await writeFile(stand("src/b/B.java"), "class B {}\n");
  await writeFile(stand("README.md"), "# Testprojekt\n");
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
  await rm(data, { recursive: true, force: true });
});

describe("calls held because of possible secrets", () => {
  it("starts nothing without a release and names the places without the text", async () => {
    const p = await open();
    const h = await held(() => p.startExplain("src/a/A.java"));
    expect(h.hits).toEqual([{ file: "src/a/A.java", line: 2, pattern: "sk- key" }]);
    expect(h.estimate.inputTokens).toBeGreaterThan(0);
    expect(JSON.stringify([h.hits, h.key, h.message])).not.toContain(fake(1));
    expect(p.jobs.size).toBe(0);
    await held(() => p.startExplain("src/a/A.java", p.allowed(undefined), "irgendwas"));
    await held(() => p.startExplain("src/a/A.java", p.allowed(undefined), ""));
    expect(p.jobs.size).toBe(0);
  });

  it("sends on a release, says so in the result, and holds the next call again", async () => {
    const p = await open();
    const h = await held(() => p.startExplain("src/a/A.java"));
    expect((await finished(await p.startExplain("src/a/A.java", p.allowed(undefined), h.key))).status).toBe("done");
    expect((await p.file("src/a/A.java")).explanation?.run.released).toEqual(h.hits);
    const again = await open();
    expect((await again.file("src/a/A.java")).explanation?.run.released).toEqual(h.hits);
    await held(() => again.startExplain("src/a/A.java"));
    expect((await finished(await again.startExplain("src/b/B.java"))).status).toBe("done");
    expect((await again.file("src/b/B.java")).explanation?.run).not.toHaveProperty("released");
  });

  it("does not take a release for other hits, another text or another recipient", async () => {
    const p = await open();
    const h = await held(() => p.startExplain("src/a/A.java"));
    const other = { model: "claude-sonnet-5-5", effort: null };
    await held(() => p.startExplain("src/a/A.java", p.allowed(other), h.key));
    // Same place and pattern, another value.
    await writeFile(stand("src/a/A.java"), `class A {}\n// ${fake(2)}\n`);
    const changed = await open();
    expect((await held(() => changed.startExplain("src/a/A.java", changed.allowed(undefined), h.key))).hits).toEqual(h.hits);
    await writeFile(stand("src/a/A.java"), `class A {}\n// ${fake(1)}\n// ${fake(3)}\n`);
    const more = await open();
    expect((await held(() => more.startExplain("src/a/A.java", more.allowed(undefined), h.key))).hits).toHaveLength(2);
    expect([p, changed, more].map((x) => x.jobs.size)).toEqual([0, 0, 0]);
    // A release for one file is none for the whole.
    const whole = await held(() => p.startOverview(p.allowed(undefined), h.key));
    expect((await finished(p.startOverview(p.allowed(undefined), whole.key))).status).toBe("done");
    expect(JSON.parse(await stored("overview.json"))).toMatchObject({ run: { released: whole.hits } });
  });

  it("releases only hits, and asks for no release of what cannot be sent anyway", async () => {
    const p = await Project.open(root, client, { AINALYXR_DATA: data });
    await expect(p.startExplain("src/a/A.java")).rejects.toThrow(/Bedrohungsannahme/);
    await p.setThreat("ki-fehler");
    await p.setEnvironment({ kind: "unknown" });
    await writeFile(stand("src/a/Lang.java"), `// ${fake(1)}\n` + "int x = 1;\n".repeat(20_000));
    const long = await open();
    await expect(long.startExplain("src/a/Lang.java")).rejects.toThrow(/passt nicht|zu lang/);
  });

  it("holds parts and the guidance of the first look", async () => {
    await writeFile(stand("README.md"), `# Testprojekt\n${fake(1)}\n`);
    const p = await open();
    const first = await held(() => p.startTriage());
    expect(first.hits).toEqual([{ file: "README.md", line: 2, pattern: "sk- key" }]);
    expect((await finished(p.startTriage(p.allowed(undefined), first.key))).status).toBe("done");
    const part = await held(() => p.startPart("B"));
    expect((await finished(await p.startPart("B", p.allowed(undefined), part.key))).status).toBe("done");
    expect((await p.part("B"))?.run.released).toEqual(part.hits);
  });

  it("holds what an answer quoted: a release does not carry on to the calls built on it", async () => {
    await writeFile(stand("src/a/A.java"), "class A {}\n");
    const p = await open();
    await finished(p.startTriage());
    for (const name of ["A", "B"]) await finished(await p.startPart(name));
    const dir = join(data, "projects", (await readdir(join(data, "projects")))[0] ?? "");
    for (const file of await readdir(join(dir, "parts"))) {
      const part = JSON.parse(await readFile(join(dir, "parts", file), "utf8")) as { answer: { L5: { komponente: string }[]; L4: unknown } };
      if (part.answer.L5[0]?.komponente !== "A") continue;
      part.answer.L4 = { aussage: `Dort steht password = "hunter2hunter2" und ${fake(1)}` };
      await writeFile(join(dir, "parts", file), JSON.stringify(part));
    }
    const sum = await held(() => p.startSynthesis());
    expect(sum.hits.map((h) => [h.file, h.pattern]).sort()).toEqual([["Lagebild des Teils „A“", "assigned secret"], ["Lagebild des Teils „A“", "sk- key"]]);
    expect((await finished(await p.startSynthesis(p.allowed(undefined), sum.key))).status).toBe("done");
    const overview = JSON.parse(await stored("overview.json")) as { answer: Record<string, unknown> };
    overview.answer["L1"] = { aussage: `Schlüssel ${fake(1)}` };
    overview.answer["L5"] = [{ komponente: "Ganzes", dateien: ["src/b/B.java"] }];
    await writeFile(join(dir, "overview.json"), JSON.stringify(overview));
    const explain = await held(() => p.startExplain("src/b/B.java"));
    expect(explain.hits.map((h) => h.file)).toEqual(["Aussagen aus dem Lagebild"]);
  });

  it("also checks the selected statement before sending a follow-up", async () => {
    const p = await open();
    const path = "src/b/B.java";
    expect((await finished(await p.startExplain(path))).status).toBe("done");
    const dir = join(data, "projects", (await readdir(join(data, "projects")))[0]!, "files");
    const file = join(dir, (await readdir(dir))[0]!);
    const comment = JSON.parse(await readFile(file, "utf8"));
    comment.answer.datei.zweck = fake(3);
    await writeFile(file, JSON.stringify(comment));
    const anchor = { kind: "kommentar", part: "ganz", path, index: null };
    const h = await held(() => p.startFollowUp(anchor, "Warum?"));
    expect(h.hits.map((hit) => hit.file)).toEqual(["Aussage zur Rückfrage"]);
    expect(h.message).not.toContain(fake(3));
    expect(p.jobs.size).toBe(1);
  });

  it("crosses the hosts as an answer, and only a held call does", async () => {
    const none = new URLSearchParams();
    const app = await Application.create({ AINALYXR_DATA: data, PATH: "", AINALYXR_CLIENT: process.execPath, AINALYXR_CLIENT_ARGS: JSON.stringify([resolve(import.meta.dirname, "stand-in.mjs")]), AINALYXR_LMSTUDIO: "http://127.0.0.1:9" });
    await app.call("POST", "/api/open", none, { path: root });
    const path = "src/a/A.java";
    const { token } = await app.call("GET", "/api/file", new URLSearchParams({ path }), {}) as { token: string };
    await expect(app.call("POST", "/api/explain", none, { path })).rejects.toThrow(/token/);
    await expect(app.call("POST", "/api/explain", none, { path, token })).rejects.toThrow(/Bedrohungsannahme/);
    await setting(app, "threat", "ki-fehler");
    await setting(app, "environment", { kind: "unknown" });
    const answer = (await app.call("POST", "/api/explain", none, { path, token })) as { held: { key: string; hits: unknown[] } };
    expect(answer.held.hits).toHaveLength(1);
    expect(await app.call("POST", "/api/explain", none, { path, token, release: { key: answer.held.key } })).toHaveProperty("held");
    const job = (await app.call("POST", "/api/explain", none, { path, token, release: answer.held.key })) as Job;
    expect((await finished(job)).status).toBe("done");
    const question = { anchor: { kind: "kommentar", path, part: "ganz", index: null }, question: "Warum?" };
    const preview = await app.call("POST", "/api/followup/ask", none, question) as { token: string };
    const confirmed = { ...question, token: preview.token };
    await expect(app.call("POST", "/api/followup", none, question)).rejects.toThrow(/token/);
    await expect(app.call("POST", "/api/followup", none, { ...confirmed, question: "Andere Frage?" })).rejects.toThrow(/geändert/);
    const stop = await app.call("POST", "/api/followup", none, confirmed) as { held: { key: string } };
    const next = await app.call("POST", "/api/followup", none, { ...confirmed, release: stop.held.key }) as Job;
    expect((await finished(next)).status).toBe("done");
  });
});
