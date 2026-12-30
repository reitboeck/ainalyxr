/** Run after pnpm build. Exercise the desktop's Application and the loopback web
 * service in separate processes, using one temporary data directory. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { Application } from "../dist/application.js";

const temp = await mkdtemp(join(tmpdir(), "ainalyxr-hosts-"));
const path = join(temp, "project");
const probe = createServer();
probe.listen(0, "127.0.0.1");
await once(probe, "listening");
const address = probe.address();
assert(address && typeof address !== "string");
const port = String(address.port);
probe.close();
await once(probe, "close");
const env = {
  PATH: "", AINALYXR_PORT: port, AINALYXR_DATA: join(temp, "data"),
  AINALYXR_CLIENT: process.execPath, AINALYXR_CLIENT_ARGS: JSON.stringify([join(import.meta.dirname, "stand-in.mjs")]),
  AINALYXR_LMSTUDIO: "http://127.0.0.1:9",
};
const server = spawn(process.execPath, [join(import.meta.dirname, "../dist/main.js")], { env, stdio: ["ignore", "pipe", "inherit"] });
const stopped = once(server, "exit");
try {
  await mkdir(path);
  await writeFile(join(path, "example.py"), "class Example: pass\n");
  const ready = await Promise.race([once(server.stdout, "data", { signal: AbortSignal.timeout(15000) }), stopped]);
  assert(Buffer.isBuffer(ready[0]), "web service did not start");
  const origin = "http://127.0.0.1:" + port;
  const page = await fetch(origin);
  const cookie = page.headers.get("set-cookie")?.split(";")[0];
  assert(page.ok && cookie);
  await page.body?.cancel();
  const app = await Application.create(env);
  type State = { revision: number; project: string; basis: string; states: { name: string }[] };
  const desktop = (route: string, input?: object) =>
    app.call(input ? "POST" : "GET", "/api/" + route, new URLSearchParams(), { ...input }) as Promise<State>;
  const web = async <T = State>(route: string, input?: object): Promise<T> => {
    const response = await fetch(origin + "/api/" + route, {
      method: input ? "POST" : "GET", headers: { origin, cookie, "content-type": "application/json" },
      body: JSON.stringify(input), signal: AbortSignal.timeout(15000),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  };
  if (process.platform === "linux") {
    const { createHash } = await import("node:crypto");
    const id = createHash("sha256").update(path.toLowerCase()).digest("hex").slice(0, 16);
    const old = join(env.AINALYXR_DATA, "projects", id);
    await mkdir(old, { recursive: true });
    await writeFile(join(old, "opened.json"), JSON.stringify({ root: path }));
    await writeFile(join(old, "extra.txt"), "OtherReview");
    await assert.rejects(web("open", { path }));
    await assert.rejects(web("export?id=" + id));
    await assert.rejects(web("delete", { id }));
    const inspection = await web<{ token: string }>("origin", { action: "inspect", path, id });
    await desktop("origin", { action: "separate", path, id });
    await assert.rejects(web("origin", { action: "confirm", path, id, confirmed: true, token: inspection.token }));
    await assert.rejects(web("export?id=" + id));
    console.log("Both hosts kept the earlier data locked across a separate start");
  }
  await desktop("open", { path });
  await web("open", { path });
  const a = await desktop("states");
  assert.deepEqual(await web("states"), a);
  const save = ({ revision, project, basis }: State, name: string) => ({ name, request: { revision, project, basis, operation: name } });
  const both = await Promise.allSettled([desktop("states", save(a, "desktop")), web("states", save(a, "web"))]);
  assert.equal(both.filter((r) => r.status === "fulfilled").length, 1);
  const b = await web("states");
  assert.equal(b.revision, 1);
  assert.deepEqual(b, await desktop("states"));
  if (both[0].status === "rejected") await desktop("states", save(b, "desktop"));
  else await web("states", save(b, "web"));
  const c = await desktop("states");
  assert.deepEqual(await web("states"), c);
  assert.equal(c.revision, 2);
  assert.deepEqual(c.states.map((s) => s.name).sort(), ["desktop", "web"]);
  console.log("Desktop and web service refused a stale write and preserved both states after refresh");

  // Both hosts share the same history and use only the stand-in client.
  const { settingTokens } = await web<{ settingTokens: Record<string, string> }>("project");
  await desktop("threat", { threat: "ki-fehler", token: settingTokens.threat });
  await assert.rejects(web("threat", { threat: "feindliche-quelle", token: settingTokens.threat }));
  await desktop("environment", { environment: { kind: "unknown" }, token: settingTokens.environment });
  const note = { project: c.project, add: { anchor: { kind: "project" }, text: "First" } };
  const { notes } = await web<{ notes: { list: { id: string; version: string }[] } }>("notes", note);
  const { id, version } = notes.list[0]!;
  await desktop("notes", { project: c.project, change: { id, text: "Second" }, version });
  await assert.rejects(web("notes", { project: c.project, remove: id, version }));
  assert.equal((await web<{ notes: { list: { text: string }[] } }>("project")).notes.list[0]?.text, "Second");
  console.log("Desktop and web service protected a concurrent setting and a reviewer note");
  await web("open", { path });
  const file = "example.py";
  const view = () => web<{ token: string; followUps: { question: string }[] }>("file?path=" + file);
  const completed = async (job: { status: string; error?: string }) => {
    for (let i = 0; i < 200 && job.status === "running"; i++) await pause(50);
    assert.equal(job.status, "done", job.error);
  };
  const start = async (route: string, body: object) =>
    await app.call("POST", "/api/" + route, new URLSearchParams(), { ...body }) as { status: string; error?: string };
  await completed(await start("explain", { path: file, token: (await view()).token }));
  const ask = async (part: string, index: number | null, question: string) => {
    const input = { anchor: { kind: "kommentar", path: file, part, index }, question };
    return { ...input, token: (await web<{ token: string }>("followup/ask", input)).token };
  };
  const first = await ask("ganz", null, "BITTE LANGSAM");
  const second = await ask("abschnitt", 0, "Welcher Abschnitt?");
  const running = await start("followup", first);
  await assert.rejects(web("followup", first), /läuft|running/);
  const other = await web<{ id: string }>("followup", second);
  await completed(running);
  for (let i = 0; i < 200; i++) {
    const { jobs } = await web<{ jobs: { id: string; status: string }[] }>("jobs");
    const job = jobs.find((x) => x.id === other.id);
    assert(job);
    if (job.status !== "running") { assert.equal(job.status, "done"); break; }
    await pause(50);
  }
  assert.deepEqual((await view()).followUps.map((q) => q.question).sort(), [first.question, second.question]);
  console.log("Desktop and web service refused a duplicate follow-up and kept both independent answers");
} finally {
  server.kill();
  await stopped;
  await rm(temp, { recursive: true, force: true });
}
