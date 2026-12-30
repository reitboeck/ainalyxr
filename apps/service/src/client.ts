import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { StringDecoder } from "node:string_decoder";
import { readQuota, silentQuota, type Phase, type Quota } from "@ainalyxr/core";
import { track } from "./programs.js";
import { S } from "./texts/index.js";

/**
 * Connector "local agent": the model client as it is installed and signed in on this
 * machine. No token passes through ainalyxr; the client holds its own sign-in.
 *
 * The client is started without tools and without MCP servers, in an empty folder, and the
 * session is not persisted: the prompt contains source text of the reviewed project and
 * must not end up in the client's session files, and the model must not be able to act.
 * No setting sources are read: otherwise the user's global CLAUDE.md goes along with every
 * call (measured 2026-12-03), which the question before the call does not name.
 */

export interface ClientRun {
  readonly text: string;
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly seconds: number;
}

/**
 * What a running call reports: `text` is the answer so far. It is for display only. `null`
 * is a sign of life without news.
 */
export type Report = (news: { phase: Phase; text?: string } | null) => void;

export interface ClientOptions {
  readonly command: string;
  /** Automatic Windows discovery binds both status checks and calls to one executable. */
  readonly windowsExecutable?: string | null;
  /** Arguments placed before the client's own; lets a test start a stand-in through Node. */
  readonly leadingArgs?: readonly string[];
  readonly model: string;
  /** Absent or null: nothing is passed on and the client's own default applies. */
  readonly effort?: string | null;
  readonly timeoutMs: number;
  /** Ends the call; nothing of its answer is used. */
  readonly signal?: AbortSignal;
}

// A configured JS entry point belongs in leadingArgs after the Node executable.
export const windowsScript = (command: string) => /\.(cmd|bat|ps1|[cm]?js)$/i.test(command);

export function clientOptions(env: NodeJS.ProcessEnv): ClientOptions {
  return {
    command: env["AINALYXR_CLIENT"] ?? "claude",
    // For a client that has to be started through a wrapper, e.g. "node path/to/cli.js".
    ...(env["AINALYXR_CLIENT_ARGS"] ? { leadingArgs: JSON.parse(env["AINALYXR_CLIENT_ARGS"]) as string[] } : {}),
    model: env["AINALYXR_MODEL"] ?? "claude-opus-5-5",
    timeoutMs: 45 * 60 * 1000,
  };
}

export async function runClient(prompt: string, options: ClientOptions, report: Report = () => undefined, limits: (quota: Quota) => void = () => undefined,
  beforePrompt?: () => Promise<void>): Promise<ClientRun> {
  const { signal } = options;
  signal?.throwIfAborted();
  const command = options.windowsExecutable === undefined ? options.command : options.windowsExecutable;
  if (command === null) throw new Error(S().agents.noWindowsExecutable);
  if (process.platform === "win32" && windowsScript(command)) throw new Error(S().agents.windowsScript);
  const folder = await mkdtemp(join(tmpdir(), "ainalyxr-call-"));
  let told = false;
  try {
    await beforePrompt?.();
    signal?.throwIfAborted();
    const stdout = await new Promise<string>((resolve, reject) => {
      const child = track(spawn(
        command,
        [...(options.leadingArgs ?? []), "-p", "--model", options.model, ...(options.effort ? ["--effort", options.effort] : []), "--output-format", "stream-json", "--verbose", "--include-partial-messages", "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence"],
        { cwd: folder, stdio: ["pipe", "pipe", "ignore"], windowsHide: true },
      ), signal);
      const stream = new ClientStream(report, (quota) => { told = true; limits(quota); });
      const timer = setTimeout(() => {
        child.kill();
        reject(new Error(S().calls.timeout));
      }, options.timeoutMs);
      child.stdout.on("data", (chunk: Buffer) => stream.add(chunk));
      child.on("error", (error) => {
        clearTimeout(timer);
        reject(new Error(S().client.noStart(command, error.message)));
      });
      child.on("close", () => {
        clearTimeout(timer);
        if (signal?.aborted) reject(signal.reason as Error);
        else resolve(stream.end());
      });
      child.stdin.on("error", () => undefined); // a client that exits early must not crash the service
      // Said before it is true: a call that was cancelled must never claim that nothing was sent.
      report({ phase: "uebergeben" });
      child.stdin.end(prompt, "utf8");
    });
    const run = readEnvelope(stdout);
    if (!told) limits(silentQuota(new Date().toISOString()));
    return run;
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

type Raw = Record<string, unknown>;
const object = (value: unknown): Raw => (typeof value === "object" && value !== null ? (value as Raw) : {});

/**
 * The client's event lines. Of all of them only the closing "result" is the answer; the
 * pieces before it are shown while the call runs and then forgotten.
 */
export class ClientStream {
  private readonly decoder = new StringDecoder("utf8");
  private rest = "";
  private text = "";
  private result = "";

  constructor(private readonly report: Report, private readonly limits: (quota: Quota) => void = () => undefined) {}

  add(chunk: Buffer): void {
    const lines = (this.rest + this.decoder.write(chunk)).split("\n");
    this.rest = lines.pop() ?? "";
    for (const line of lines) this.line(line);
  }

  /** The result line, empty when there was none. */
  end(): string {
    this.line(this.rest + this.decoder.end());
    this.rest = "";
    return this.result;
  }

  private line(line: string): void {
    let raw: Raw;
    try {
      raw = object(JSON.parse(line));
    } catch {
      return;
    }
    if (raw["type"] === "result") this.result = line;
    const quota = raw["type"] === "rate_limit_event" ? readQuota(raw["rate_limit_info"], new Date().toISOString()) : null;
    if (quota) this.limits(quota);
    const event = raw["type"] === "stream_event" ? object(raw["event"]) : {};
    const delta = object(event["delta"]);
    if (event["type"] === "message_start") {
      // Also after the client tried again: what the earlier attempt wrote is void.
      this.text = "";
      this.report({ phase: "begonnen", text: "" });
    } else if (event["type"] === "content_block_delta" && delta["type"] === "text_delta" && typeof delta["text"] === "string") {
      this.text += delta["text"];
      this.report({ phase: "antwort", text: this.text });
    } else this.report(null);
  }
}

/** The client's JSON envelope. A failed call carries its message in "result". */
export function readEnvelope(stdout: string): ClientRun {
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(stdout) as Record<string, unknown>;
  } catch {
    throw new Error(S().client.unreadable);
  }
  const text = typeof raw["result"] === "string" ? raw["result"].trim() : "";
  if (raw["is_error"] === true || text === "") {
    throw new Error(S().calls.failed(text.slice(0, 300)));
  }
  if (raw["stop_reason"] === "max_tokens") throw new Error(S().client.outputLimit);
  const usage = (raw["usage"] ?? {}) as Record<string, unknown>;
  const count = (key: string) => (typeof usage[key] === "number" ? usage[key] : 0);
  return {
    text,
    model: Object.keys((raw["modelUsage"] ?? {}) as object).join(", "),
    inputTokens: count("input_tokens") + count("cache_creation_input_tokens") + count("cache_read_input_tokens"),
    outputTokens: count("output_tokens"),
    seconds: Math.round((typeof raw["duration_ms"] === "number" ? raw["duration_ms"] : 0) / 1000),
  };
}
