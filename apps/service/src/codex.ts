import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { UNKNOWN_LIMITS, type Choice, type ModelInfo } from "@ainalyxr/core";
import type { ClientRun, Report } from "./client.js";
import { track } from "./programs.js";
import { S } from "./texts/index.js";

/**
 * Connector "Codex". Codex is an agent: by default it offers its model a shell, file edits
 * and further agents, and it has no switch that turns all of that off. Three measures:
 *
 *  - A home of its own (CODEX_HOME and HOME). The user's own home would bring along a global
 *    AGENTS.md, plugins, MCP servers and "full access"; `--ignore-user-config` alone does not
 *    keep the AGENTS.md out (measured 2026-12-03). ainalyxr never reads the sign-in stored there.
 *  - Codex's own model catalogue with every tool taken out, plus the features switched off.
 *  - Before every call Codex is run against a stand-in on
 *    127.0.0.1, without sign-in and without any project text, to see which tools it offers.
 *    If one is left that can act, nothing is sent. Updates come with the ChatGPT app, so a
 *    version that behaves differently has to be noticed here and not later. It takes about a second.
 *
 * Afterwards every event other than text and reasoning discards the answer.
 */

export interface CodexOptions {
  readonly command: string;
  readonly leadingArgs?: readonly string[];
  readonly home: string;
  readonly timeoutMs: number;
  /** Ends what runs and starts nothing further. */
  readonly signal?: AbortSignal;
}

export function codexHome(env: NodeJS.ProcessEnv): string {
  return join(env["AINALYXR_DATA"] ?? join(homedir(), ".ainalyxr"), "codex");
}

/** Asking the user is refused by `codex exec` itself, so it cannot act. */
const HARMLESS = new Set(["request_user_input"]);

const OFF = [
  "shell_tool", "unified_exec", "code_mode_host", "multi_agent", "apps", "plugins", "remote_plugin", "hooks", "goals", "sleep_tool",
  "image_generation", "view_image", "browser_use", "computer_use", "in_app_browser", "tool_suggest", "skill_search",
  "skill_mcp_dependency_install", "workspace_dependencies", "daemon_auto_start",
];

/** Variables that would bring another account, address or home into the call stay out. */
function environment(home: string): NodeJS.ProcessEnv {
  const kept = Object.entries(process.env).filter(([name]) => !/^(OPENAI|CODEX)_/i.test(name));
  return { ...Object.fromEntries(kept), HOME: home, USERPROFILE: home, CODEX_HOME: home };
}

interface Output { stdout: string; stderr: string; code: number | null }

async function start(options: CodexOptions, args: readonly string[], input: string, timeoutMs: number, cwd: string): Promise<Output> {
  const { signal } = options;
  await mkdir(options.home, { recursive: true, mode: 0o700 });
  signal?.throwIfAborted();
  return new Promise((resolve, reject) => {
    const child = track(spawn(options.command, [...(options.leadingArgs ?? []), ...args], { cwd, env: environment(options.home), stdio: ["pipe", "pipe", "pipe"], windowsHide: true }), signal);
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(S().calls.timeout));
    }, timeoutMs);
    child.stdout.on("data", (chunk: Buffer) => out.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => err.push(chunk));
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(new Error(S().codex.noStart(error.message)));
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (signal?.aborted) reject(signal.reason as Error);
      else resolve({ stdout: Buffer.concat(out).toString("utf8"), stderr: Buffer.concat(err).toString("utf8"), code });
    });
    child.stdin.on("error", () => undefined);
    child.stdin.end(input, "utf8");
  });
}

type Raw = Record<string, unknown>;
const object = (value: unknown): Raw => (typeof value === "object" && value !== null ? (value as Raw) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

async function catalog(options: CodexOptions): Promise<Raw[]> {
  const { stdout } = await start(options, ["debug", "models", "--bundled"], "", 20_000, tmpdir());
  try {
    return list(object(JSON.parse(stdout))["models"]).map(object);
  } catch {
    return [];
  }
}

/** The catalogue Codex ships with, every field that gives the model a tool set to none. */
export function withoutTools(models: readonly Raw[]): Raw[] {
  return models.map((m) => ({
    ...m, shell_type: "disabled", apply_patch_tool_type: null, experimental_supported_tools: [], supports_search_tool: false,
    tool_mode: "direct", multi_agent_version: "disabled",
  }));
}

export function readCatalog(models: readonly Raw[]): ModelInfo[] {
  return models.flatMap((m) => {
    const id = m["slug"];
    const context = m["context_window"];
    if (m["visibility"] !== "list" || typeof id !== "string" || typeof context !== "number") return [];
    const efforts = list(m["supported_reasoning_levels"]).map((l) => object(l)["effort"]).filter((e): e is string => typeof e === "string");
    // The catalogue names no output limit.
    return [{ provider: "codex" as const, id, label: typeof m["display_name"] === "string" ? m["display_name"] : id, limits: { context, output: UNKNOWN_LIMITS.output }, efforts }];
  });
}

export async function codexModels(options: CodexOptions): Promise<ModelInfo[]> {
  return readCatalog(await catalog(options));
}

export async function codexVersion(options: CodexOptions): Promise<string | null> {
  const { stdout } = await start(options, ["--version"], "", 15_000, tmpdir());
  return /\b\d+\.\d+\.\d+\S*/.exec(stdout)?.[0] ?? null;
}

export interface CodexSignIn { readonly signedIn: boolean; readonly method: string | null; readonly provider: string | null; readonly plan: string | null }

/** Only the kind of sign-in is kept: with an API key the status shows part of the key. */
export function readLoginStatus(output: string): CodexSignIn | null {
  if (/not logged in/i.test(output)) return { signedIn: false, method: null, provider: null, plan: null };
  if (/logged in using chatgpt/i.test(output)) return { signedIn: true, method: "ChatGPT", provider: "OpenAI", plan: null };
  if (/logged in using an api key/i.test(output)) return { signedIn: true, method: S().codex.apiKey, provider: "OpenAI", plan: null };
  return null;
}

export async function codexSignIn(options: CodexOptions): Promise<CodexSignIn | null> {
  const { stdout, stderr } = await start(options, ["login", "status"], "", 15_000, tmpdir());
  return readLoginStatus(`${stdout}\n${stderr}`);
}

const toml = (text: string) => JSON.stringify(text);

function execArgs(choice: Choice, catalogPath: string, cwd: string, extra: readonly string[]): string[] {
  return [
    "exec", "--json", "--ephemeral", "--ignore-user-config", "--ignore-rules", "--skip-git-repo-check", "-s", "read-only", "-C", cwd, "-m", choice.model,
    ...OFF.flatMap((feature) => ["--disable", feature]),
    "-c", 'web_search="disabled"', "-c", "project_doc_max_bytes=0", "-c", "include_environment_context=false",
    "-c", `model_catalog_json=${toml(catalogPath)}`,
    ...(choice.effort === null ? [] : ["-c", `model_reasoning_effort=${toml(choice.effort)}`]),
    ...extra, "-",
  ];
}

/** Names of the tools in a request, also those Codex carries inside the input. */
export function toolsIn(request: unknown): string[] {
  const body = object(request);
  const named = (tools: unknown): string[] => list(tools).map(object).flatMap((t) => (Array.isArray(t["tools"]) ? named(t["tools"]) : [String(t["name"] ?? t["type"])]));
  return [...named(body["tools"]), ...list(body["input"]).flatMap((i) => named(object(i)["tools"]))];
}

async function probe(options: CodexOptions, choice: Choice, catalogPath: string): Promise<void> {
  const requests: unknown[] = [];
  const server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => {
      if (request.method !== "POST" || !(request.url ?? "").includes("/responses")) return void response.writeHead(404).end();
      try {
        requests.push(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        requests.push(null);
      }
      const event = (type: string, data: object) => response.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
      response.writeHead(200, { "content-type": "text/event-stream" });
      event("response.created", { response: { id: "r" } });
      event("response.output_item.done", { item: { type: "message", role: "assistant", id: "m", content: [{ type: "output_text", text: "ok" }] } });
      event("response.completed", { response: { id: "r", usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } } });
      response.end();
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const cwd = await mkdtemp(join(tmpdir(), "ainalyxr-probe-"));
  try {
    const { stderr } = await start(options, execArgs(choice, catalogPath, cwd, [
      "-c", 'model_provider="ainalyxr_probe"',
      "-c", `model_providers.ainalyxr_probe={name="ainalyxr_probe",base_url="http://127.0.0.1:${port}/v1",wire_api="responses",requires_openai_auth=false}`,
    ]), "Probe ohne Inhalt.", 60_000, cwd);
    if (requests.length === 0 || requests.includes(null)) {
      throw new Error(S().codex.toolsUnknown(stderr.trim().slice(0, 200)));
    }
    const tools = [...new Set(requests.flatMap(toolsIn))].filter((name) => !HARMLESS.has(name));
    if (tools.length > 0) throw new Error(S().codex.toolsOn(tools));
  } finally {
    server.closeAllConnections();
    server.close();
    await rm(cwd, { recursive: true, force: true });
  }
}

async function withCatalog<T>(options: CodexOptions, work: (catalogPath: string) => Promise<T>): Promise<T> {
  const models = withoutTools(await catalog(options));
  if (models.length === 0) throw new Error(S().codex.noCatalogue);
  const folder = await mkdtemp(join(tmpdir(), "ainalyxr-catalog-"));
  try {
    const catalogPath = join(folder, "catalog.json");
    await writeFile(catalogPath, JSON.stringify({ models }));
    return await work(catalogPath);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

/** The tool check alone; it needs no sign-in and calls no model. */
export function checkTools(choice: Choice, options: CodexOptions): Promise<void> {
  return withCatalog(options, (catalogPath) => probe(options, choice, catalogPath));
}

export async function runCodex(prompt: string, choice: Choice, options: CodexOptions, report: Report = () => undefined, beforePrompt?: () => Promise<void>): Promise<ClientRun> {
  const signIn = await codexSignIn(options);
  if (signIn?.signedIn === false) throw new Error(S().codex.notSignedIn);
  return withCatalog(options, async (catalogPath) => {
    await probe(options, choice, catalogPath);
    options.signal?.throwIfAborted();
    return send(prompt, choice, options, catalogPath, report, beforePrompt);
  });
}

async function send(prompt: string, choice: Choice, options: CodexOptions, catalogPath: string, report: Report, beforePrompt?: () => Promise<void>): Promise<ClientRun> {
  const started = Date.now();
  const cwd = await mkdtemp(join(tmpdir(), "ainalyxr-call-"));
  try {
    await beforePrompt?.();
    options.signal?.throwIfAborted();
    report({ phase: "uebergeben" });
    const { stdout, stderr } = await start(options, execArgs(choice, catalogPath, cwd, []), prompt, options.timeoutMs, cwd);
    return readEvents(stdout, stderr, Math.round((Date.now() - started) / 1000));
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

/** Codex does not say which model answered, so the run names none. */
export function readEvents(stdout: string, stderr: string, seconds: number): ClientRun {
  const events = stdout.split("\n").filter((line) => line.trim().startsWith("{")).flatMap((line) => {
    try {
      return [object(JSON.parse(line))];
    } catch {
      return [];
    }
  });
  const texts: string[] = [];
  let usage: Raw | null = null;
  let error: string | null = null;
  for (const event of events) {
    if (event["type"] === "turn.completed") usage = object(event["usage"]);
    if (event["type"] === "turn.failed" || event["type"] === "error") error = String(object(event["error"])["message"] ?? event["message"] ?? S().calls.noReason);
    const item = object(event["item"]);
    if (Object.keys(item).length === 0) continue;
    if (item["type"] === "agent_message") {
      if (event["type"] === "item.completed" && typeof item["text"] === "string") texts.push(item["text"]);
    } else if (item["type"] !== "reasoning" && item["type"] !== "error") {
      throw new Error(S().codex.didOther(String(item["type"])));
    }
  }
  const text = (texts.at(-1) ?? "").trim();
  if (!usage || text === "") throw new Error(S().calls.failed((error ?? stderr.trim()).slice(0, 300)));
  const count = (key: string) => (typeof usage[key] === "number" ? usage[key] : 0);
  // cached_input_tokens is a part of input_tokens, reasoning a part of output_tokens.
  return { text, model: "", inputTokens: count("input_tokens"), outputTokens: count("output_tokens"), seconds };
}

/**
 * Asks Codex's app server what is left of the account's allowance (`account/rateLimits/read`,
 * decision 61). Codex asks OpenAI with its own sign-in in ainalyxr's Codex home; no model
 * is called and nothing of a project goes along. The server is started for this one question and
 * ended after it. Rejects when Codex says nothing readable within the time.
 */
export function codexRateLimits(options: CodexOptions, timeoutMs = 15_000): Promise<unknown> {
  return mkdir(options.home, { recursive: true, mode: 0o700 }).then(() => new Promise((resolve, reject) => {
    const child = track(spawn(options.command, [...(options.leadingArgs ?? []), "app-server"], { cwd: tmpdir(), env: environment(options.home), stdio: ["pipe", "pipe", "ignore"], windowsHide: true }), options.signal);
    let buffer = "";
    let done = false;
    const end = (error: Error | null, value?: unknown) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      child.stdin.end();
      child.kill();
      if (error) reject(error); else resolve(value);
    };
    const timer = setTimeout(() => end(new Error(S().calls.timeout)), timeoutMs);
    const send = (message: unknown) => child.stdin.write(JSON.stringify(message) + "\n");
    child.on("error", (error) => end(new Error(S().codex.noStart(error.message))));
    child.on("close", () => end(new Error(S().codex.noRateLimits)));
    child.stdin.on("error", () => undefined);
    child.stdout.on("data", (chunk: Buffer) => {
      buffer += chunk.toString("utf8");
      let newline = buffer.indexOf("\n");
      while (newline >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        newline = buffer.indexOf("\n");
        let message: Raw;
        try { message = object(JSON.parse(line)); } catch { continue; }
        if (message["id"] === 1) {
          if (message["error"]) return end(new Error(S().codex.noRateLimits));
          send({ method: "initialized" });
          send({ id: 2, method: "account/rateLimits/read" });
        } else if (message["id"] === 2) {
          return message["error"] ? end(new Error(S().codex.noRateLimits)) : end(null, message["result"]);
        }
      }
    });
    send({ id: 1, method: "initialize", params: { clientInfo: { name: "ainalyxr", version: "1" } } });
  }));
}
