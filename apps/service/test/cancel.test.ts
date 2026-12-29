import { setting } from "./project-edit.js";
import { execFileSync } from "node:child_process";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Application } from "../src/application.js";
import { runCodex } from "../src/codex.js";
import { Connectors } from "../src/connectors.js";
import { Cancelled } from "../src/programs.js";
import { Project, type Job } from "../src/project.js";

const none = new URLSearchParams();
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (what: () => boolean | Promise<boolean>, ms = 8000) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(20)) if (await what()) return;
  throw new Error("nicht eingetreten");
};
const ended = (job: Job) => until(() => job.status !== "running");
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };

let base = "";
let root = "";
let data = "";
beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "ainalyxr-cancel-"));
  root = join(base, "project");
  data = join(base, "data");
  await mkdir(join(root, "src"), { recursive: true });
  await writeFile(join(root, "src/a.py"), "x = 1\n");
});

/** Every process number a stand-in of this test has written, in the order they started. */
const started = async () => (await readFile(join(base, "pids"), "utf8").catch(() => "")).split("\n").filter(Boolean).map(Number);
/** Whether a number still belongs to a stand-in of this test: numbers are given out again. */
const ours = (id: number) => { try { return execFileSync("ps", ["-o", "command=", "-p", String(id)], { encoding: "utf8" }).includes(base); } catch { return false; } };

// A test that fails before it cancels, or because the stopping it tests is broken, leaves its
// stand-in running. So what is left is ended here by process number, and not through the
// service's own stopping: a fault there must not leave programs behind after the run.
afterEach(async () => {
  for (const id of await started()) if (alive(id) && ours(id)) process.kill(id, "SIGKILL");
  await rm(base, { recursive: true, force: true });
});

/**
 * How a stand-in waits: until it is ended, but not beyond the run that started it. A run that
 * is stopped from outside never reaches the clean-up above, and a call's time limit lives in
 * the test process, so a stand-in left alone would wait for good.
 */
const waits = "const parent = process.ppid; setInterval(() => { if (process.ppid !== parent) process.exit(1); }, 250)";

/** A client that writes its process number, then waits; `deaf` does not end when asked to. */
const client = (more = "") => ({
  command: process.execPath, model: "m", timeoutMs: 60_000,
  leadingArgs: ["-e", `require("fs").appendFileSync(${JSON.stringify(join(base, "pids"))}, process.pid + "\\n"); ${more}; ${waits}`, "--"],
});
/** The stand-in started last; 0 while none has started. */
const pid = async () => (await started()).at(-1) ?? 0;
const opened = async (connectors: Connectors) => {
  const project = await Project.open(root, connectors, { AINALYXR_DATA: data });
  await project.setThreat("ki-fehler");
  await project.setEnvironment({ kind: "unknown" });
  return project;
};
const stored = async () => (await readdir(join(data, "projects"), { recursive: true })).filter((f) => /(plan|overview)\.json$|(files|parts).+json$/.test(f));

describe("cancelling a call to the client", () => {
  it("ends the program, stores nothing and is no failure", async () => {
    const project = await opened(new Connectors({ client: client() }));
    const job = project.startOverview();
    await until(async () => (await pid()) > 0);
    expect(project.boundLanguage).toBe("de");
    expect(project.cancel(job.id)).toBe(true);
    expect(project.jobList()[0]?.cancelling).toBe(true);
    await ended(job);
    expect([job.status, job.sent, job.error, job.cancelling]).toEqual(["cancelled", true, undefined, undefined]);
    expect(alive(await pid())).toBe(false);
    expect(await stored()).toEqual([]);
  });

  it("ends a program that does not end when asked to, and refuses to start anew until then", async () => {
    const project = await opened(new Connectors({ client: client('process.on("SIGTERM", () => {})') }));
    const job = project.startOverview();
    await until(async () => (await pid()) > 0);
    project.cancel(job.id);
    expect(() => project.startOverview()).toThrow(/gerade abgebrochen/);
    await ended(job);
    expect([job.status, alive(await pid())]).toEqual(["cancelled", false]);
  }, 15_000);

  it("drops an answer that arrives after the user has cancelled", async () => {
    let answer!: (run: unknown) => void;
    const connectors = new Connectors({ client: client() });
    connectors.run = async (...args) => {
      await args[5]?.();
      return new Promise((r) => { answer = r as typeof answer; });
    };
    const project = await opened(connectors);
    const job = project.startOverview();
    await until(() => typeof answer === "function");
    project.cancel(job.id);
    answer({ text: JSON.stringify({ L1: { aussage: "da" } }), model: "m", inputTokens: 1, outputTokens: 1, seconds: 1 });
    await ended(job);
    expect([job.status, await stored()]).toEqual(["cancelled", []]);
    expect((await readdir(join(data, "projects"), { recursive: true })).some((f) => f.includes("verworfen"))).toBe(false);
  });

  it("waits for a free place, says so, and a call cancelled while waiting has sent nothing (section 56)", async () => {
    const connectors = new Connectors({ client: client() });
    let calls = 0;
    connectors.run = () => { calls += 1; return new Promise(() => undefined); };
    // Both places are taken by calls of other projects.
    const others = [await connectors.gate.enter(undefined), await connectors.gate.enter(undefined)];
    const project = await opened(connectors);
    const job = project.startOverview();
    await until(() => project.jobList()[0]?.progress?.phase === "wartet");
    expect(project.jobList()[0]?.progress?.queue).toBe(1);
    expect(project.cancel(job.id)).toBe(true);
    await ended(job);
    expect([job.status, job.sent, calls, connectors.gate.state]).toEqual(["cancelled", false, 0, { running: 2, waiting: 0 }]);
    others.forEach((leave) => leave());
    expect(project.boundLanguage).toBeNull();
    expect((await Project.open(root, connectors, { AINALYXR_DATA: data })).boundLanguage).toBeNull();
  });

  it("does not enter the client if cancelled just as a queue place becomes free", async () => {
    const connectors = new Connectors({ client: client() });
    let calls = 0;
    connectors.run = async () => { calls++; throw new Error("Unreachable"); };
    const free = await connectors.gate.enter(undefined);
    const other = await connectors.gate.enter(undefined);
    const project = await opened(connectors);
    const job = project.startOverview();
    await until(() => connectors.gate.state.waiting === 1);
    // Both actions in the same turn, after the gate resolves and before the client can start.
    free();
    expect(project.cancel(job.id)).toBe(true);
    await ended(job);
    other();
    expect([job.status, job.sent, calls, (await project.usage()).calls]).toEqual(["cancelled", false, 0, 0]);
    expect(connectors.gate.state).toEqual({ running: 0, waiting: 0 });
    expect(project.boundLanguage).toBeNull();
  });

  it("lays a discarded answer down as it came, names where, and keeps none of an answer cancelled or accepted (section 57)", async () => {
    const connectors = new Connectors({ client: client() });
    const answer = "Hier ist das Lagebild:\n{\"L1\": {\"aussage\": \"abgeschnit";
    connectors.run = async (...args) => {
      await args[5]?.();
      return { text: answer, model: "m", inputTokens: 7, outputTokens: 3, seconds: 2 };
    };
    const project = await opened(connectors);
    const job = project.startOverview();
    await ended(job);
    expect(job.status).toBe("failed");
    expect(job.error).toMatch(/^Die Antwort ist kein vollständiges JSON.*Die verworfene Antwort liegt unverändert in .*verworfen[\\/].*-overview-[0-9a-f]{8}\.json; ainalyxr verwendet sie nicht\.$/s);
    const path = /unverändert in (\S+\.json);/.exec(job.error ?? "")?.[1] ?? "";
    const kept = JSON.parse(await readFile(path, "utf8")) as Record<string, unknown>;
    expect([kept["art"], kept["antwort"], kept["ausgabeTokens"], String(kept["grund"]).startsWith("Die Antwort ist kein")]).toEqual(["overview", answer, 3, true]);
    expect(await stored()).toEqual([]);
    // A call that failed before any answer came keeps nothing and says nothing about it.
    connectors.run = async (...args) => {
      await args[5]?.();
      throw new Error("Der Anbieter antwortet nicht.");
    };
    const none = project.startOverview();
    await ended(none);
    expect(none.error).toBe("Der Anbieter antwortet nicht.");
    expect((await readdir(join(data, "projects"), { recursive: true })).filter((f) => /verworfen[\\/]/.test(f))).toHaveLength(1);
  });

  it("is too late once the answer is accepted, and says so", async () => {
    const connectors = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20_000 } });
    const project = await opened(connectors);
    const job = project.startOverview();
    await ended(job);
    expect([job.status, project.cancel(job.id), project.cancel("unbekannt"), job.status]).toEqual(["done", false, null, "done"]);
  });

  it("leaves an earlier result in place", async () => {
    const good = await opened(new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20_000 } }));
    await ended(good.startOverview());
    const before = JSON.stringify(await good.overview());
    const project = await opened(new Connectors({ client: client() }));
    const job = project.startOverview();
    await until(async () => (await pid()) > 0);
    project.cancel(job.id);
    await ended(job);
    expect(JSON.stringify(await project.overview())).toBe(before);
  });
});

describe("cancelling a call to LM Studio", () => {
  let server: Server | null = null;
  afterEach(() => { server?.closeAllConnections(); server?.close(); server = null; });
  const choice = { provider: "lmstudio" as const, model: "q", effort: null };
  const seen: string[] = [];
  let held: Record<string, () => void> = {};
  let dropped = 0;

  async function lmStudio(hold: string[]): Promise<Connectors> {
    seen.length = 0;
    held = {};
    dropped = 0;
    server = createServer((request, response) => {
      request.resume().on("end", async () => {
        const name = (request.url ?? "").split("/").pop() ?? "";
        seen.push(name);
        response.on("close", () => { if (!response.writableFinished) dropped++; });
        if (hold.includes(name)) await new Promise<void>((go) => { held[name] = go; });
        response.end(JSON.stringify(name === "models" ? { models: [{ type: "llm", key: "q", max_context_length: 100_000, loaded_instances: [] }] }
          : name === "load" ? { instance_id: "q:2", load_config: { context_length: 100_000 } }
          : name === "chat" ? { output: [{ type: "message", content: "ok" }], stats: { input_tokens: 500, total_output_tokens: 2 } } : {}));
      });
    });
    await new Promise<void>((go) => server?.listen(0, "127.0.0.1", go));
    return new Connectors({ client: client(), lmstudio: { base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, timeoutMs: 60_000 } });
  }
  const run = (connectors: Connectors, abort: AbortController) => connectors.run("x".repeat(3000), choice, 100, () => undefined, abort.signal);

  it("drops the request and gives the memory back", async () => {
    const connectors = await lmStudio(["chat"]);
    const abort = new AbortController();
    const call = expect(run(connectors, abort)).rejects.toBeInstanceOf(Cancelled);
    await until(() => seen.includes("chat"));
    abort.abort(new Cancelled());
    await call;
    await until(() => dropped === 1);
    expect(seen).toEqual(["models", "load", "chat", "unload"]);
  });

  it("waits for a model that is being loaded, gives it back and sends nothing", async () => {
    const connectors = await lmStudio(["load"]);
    const abort = new AbortController();
    const call = expect(run(connectors, abort)).rejects.toBeInstanceOf(Cancelled);
    await until(() => seen.includes("load"));
    abort.abort(new Cancelled());
    await wait(100);
    held["load"]?.();
    await call;
    expect(seen).toEqual(["models", "load", "unload"]);
  });

  it("lets a call that still waits go at once, without sending it, and goes on with the next", async () => {
    const connectors = await lmStudio(["chat"]);
    const [first, second, third] = [new AbortController(), new AbortController(), new AbortController()];
    const one = run(connectors, first);
    const two = run(connectors, second);
    const three = run(connectors, third);
    await until(() => seen.includes("chat"));
    second.abort(new Cancelled());
    await expect(two).rejects.toBeInstanceOf(Cancelled);
    held["chat"]?.();
    expect((await one).text).toBe("ok");
    await until(() => seen.filter((n) => n === "chat").length === 2);
    held["chat"]?.();
    expect((await three).text).toBe("ok");
    expect(seen.filter((n) => n === "chat")).toHaveLength(2);
  });

  it("rechecks scope after loading a local model and unloads it without handing over stale text", async () => {
    const connectors = await lmStudio(["load"]);
    const project = await opened(connectors);
    const job = project.startOverview(choice);
    await until(() => seen.includes("load"));
    await project.setScope({ excludedDirs: ["src"], extensions: [".py"] });
    held["load"]?.();
    await ended(job);
    expect(seen).not.toContain("chat");
    expect(seen.at(-1)).toBe("unload");
    expect(project.boundLanguage).toBeNull();
    expect(job).toMatchObject({ status: "failed", sent: false });
    expect((await project.usage()).calls).toBe(0);
  });

  it("says that nothing was sent when it was cancelled before that", async () => {
    const connectors = await lmStudio(["load"]);
    await connectors.ready();
    const project = await opened(connectors);
    const job = project.startOverview(choice);
    await until(() => seen.includes("load"));
    project.cancel(job.id);
    held["load"]?.();
    await ended(job);
    expect([job.status, job.sent]).toEqual(["cancelled", false]);
    expect(project.boundLanguage).toBeNull();
  });

  it("binds only after local model loading, before the chat request", async () => {
    const connectors = await lmStudio(["load", "chat"]);
    const project = await opened(connectors);
    const job = project.startOverview(choice);
    await until(() => seen.includes("load"));
    const loading = project.boundLanguage;
    held["load"]?.();
    await until(() => seen.includes("chat"));
    const sent = project.boundLanguage;
    held["chat"]?.();
    await ended(job);
    expect([loading, sent]).toEqual([null, "de"]);
  });
});

describe("cancelling a call to Codex", () => {
  it("does not bind a language or count a handover when the local probe refuses the client", async () => {
    const connectors = new Connectors({ client: client(), codex: {
      command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "codex-stand-in.mjs"), "tools"],
      home: join(base, "codex"), timeoutMs: 20000,
    } });
    const project = await opened(connectors);
    const job = project.startOverview({ provider: "codex", model: "gpt-x", effort: "high" });
    await ended(job);
    expect(project.boundLanguage).toBeNull();
    expect(job).toMatchObject({ status: "failed", error: expect.stringMatching(/Nicht gesendet/), sent: false });
    expect((await project.usage()).calls).toBe(0);
  });

  it("starts nothing further, so nothing is sent", async () => {
    const log = join(base, "log");
    // Records each start; the first step, asking for the sign-in, hangs.
    const code = `require("fs").appendFileSync(${JSON.stringify(log)}, process.argv.slice(1).join(" ") + "\\n"); ${waits}`;
    const abort = new AbortController();
    const call = expect(runCodex("geheim", { provider: "codex", model: "gpt-x", effort: null },
      { command: process.execPath, leadingArgs: ["-e", code, "--"], home: join(base, "codex"), timeoutMs: 60_000, signal: abort.signal })).rejects.toBeInstanceOf(Cancelled);
    // Creation precedes the write. Cancelling on existence alone can leave an empty log.
    await until(() => readFile(log, "utf8").then(text => text.endsWith("\n"), () => false));
    abort.abort(new Cancelled());
    await call;
    await wait(200);
    expect((await readFile(log, "utf8")).trim().split("\n")).toEqual(["login status"]);
  });

  it("does not even start the first step when it is cancelled already", async () => {
    const abort = new AbortController();
    const log = join(base, "log");
    const call = expect(runCodex("geheim", { provider: "codex", model: "gpt-x", effort: null },
      { command: process.execPath, leadingArgs: ["-e", `require("fs").writeFileSync(${JSON.stringify(log)}, "")`, "--"], home: join(base, "codex"), timeoutMs: 60_000, signal: abort.signal })).rejects.toBeInstanceOf(Cancelled);
    abort.abort(new Cancelled()); // the folder is being made
    await call;
    await wait(300);
    await expect(readFile(log)).rejects.toThrow();
  });
});

describe("cancelling through the application", () => {
  const start = (more = "") => {
    const c = client(more);
    return Application.create({ AINALYXR_DATA: data, PATH: process.env["PATH"], AINALYXR_CLIENT: c.command, AINALYXR_CLIENT_ARGS: JSON.stringify(c.leadingArgs), AINALYXR_CODEX: "gibt-es-nicht-ainalyxr", AINALYXR_LMSTUDIO: "http://127.0.0.1:9" });
  };
  const post = (app: Application, path: string, body: Record<string, unknown> = {}) => app.call("POST", path, none, body) as Promise<any>;

  it("keeps showing a call of a project opened before, and cancels it", async () => {
    const app = await start();
    await post(app, "/api/open", { path: root });
    await setting(app, "threat", "ki-fehler");
    await setting(app, "environment", { kind: "unknown" });
    const preview = await app.call("GET", "/api/project", none, {}) as { dispatch: { overview: string } };
    const job = await post(app, "/api/overview", { token: preview.dispatch.overview });
    const other = join(base, "other");
    await mkdir(other);
    expect((await post(app, "/api/open", { path: other })).elsewhere).toMatchObject([{ root, job: { id: job.id, kind: "overview" } }]);
    expect(await post(app, "/api/cancel", { id: job.id })).toEqual({ cancelled: true });
    await until(() => app.running() === 0);
    expect(await app.call("GET", "/api/jobs", none, {})).toMatchObject({ root: other, elsewhere: [{ root, job: { id: job.id, status: "cancelled" } }] });
    await expect(post(app, "/api/cancel", { id: "unbekannt" })).rejects.toMatchObject({ status: 404 });
    await expect(post(app, "/api/cancel", {})).rejects.toMatchObject({ status: 400 });
  });

  it("stops opening a project and keeps the one that is open", async () => {
    const app = await start();
    await post(app, "/api/open", { path: root });
    // Application registers the open before its first await. Cancel immediately.
    // The separate read test below covers cancellation during a larger scan.
    const other = join(base, "other");
    await mkdir(other);
    await writeFile(join(other, "other.py"), "x\n");
    const opening = expect(post(app, "/api/open", { path: other })).rejects.toThrow(/Das Öffnen wurde abgebrochen/);
    expect(await post(app, "/api/cancel", { what: "open" })).toEqual({ cancelled: true });
    await opening;
    expect(await app.call("GET", "/api/project", none, {})).toMatchObject({ root });
    expect(await post(app, "/api/cancel", { what: "open" })).toEqual({ cancelled: false });
    expect((await post(app, "/api/open", { path: other })).root).toBe(other);
  });

  it("stops while files are being read", async () => {
    for (let i = 0; i < 300; i++) await writeFile(join(root, `f${i}.py`), "x\n");
    const abort = new AbortController();
    const connectors = new Connectors({ client: client() });
    // The last step before the files are read.
    connectors.ready = async () => { setImmediate(() => abort.abort(new Cancelled("beim Lesen"))); };
    await expect(Project.open(root, connectors, { AINALYXR_DATA: data }, abort.signal)).rejects.toThrow(/beim Lesen/);
  });

  it("stops looking for agents without taking that for an answer", async () => {
    const app = await start();
    const search = expect(app.call("GET", "/api/agents", none, {})).rejects.toThrow(/Suche nach Agenten wurde abgebrochen/);
    await until(async () => (await pid()) > 0);
    expect(await post(app, "/api/cancel", { what: "agents" })).toEqual({ cancelled: true });
    await search;
    // Opening a project meanwhile is not affected, and the next search is a new one.
    expect((await post(app, "/api/open", { path: root })).root).toBe(root);
    const again = expect(app.call("GET", "/api/agents", new URLSearchParams("again=1"), {})).rejects.toThrow(/abgebrochen/);
    await wait(200);
    await post(app, "/api/cancel", { what: "agents" });
    await again;
  });
});
