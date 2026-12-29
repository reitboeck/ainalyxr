import { request } from "node:http";
import type { Choice, ModelInfo } from "@ainalyxr/core";
import type { ClientRun, Report } from "./client.js";
import { stoppable } from "./programs.js";
import { S } from "./texts/index.js";

/**
 * Connector "LM Studio": the server LM Studio runs on this machine. No token, and only a
 * loopback address: a server on another machine would be a different decision.
 *
 * The call offers no tools ("integrations" stays out) and asks LM Studio not to store the
 * conversation. What LM Studio writes into its own log is not under ainalyxr's control, and
 * its answer does not say whether a model runs on this machine or on a linked one.
 */

export interface LmStudioOptions {
  readonly base: string;
  readonly timeoutMs: number;
  /** Ends the call; nothing of its answer is used. */
  readonly signal?: AbortSignal;
}

export function lmStudioOptions(env: NodeJS.ProcessEnv): LmStudioOptions {
  const base = env["AINALYXR_LMSTUDIO"] ?? "http://127.0.0.1:1234";
  const url = new URL(base);
  if (url.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) {
    throw new Error(S().lmstudio.notLocal);
  }
  // A local model can take hours for one long answer.
  return { base: url.origin, timeoutMs: 3 * 60 * 60 * 1000 };
}

interface Instance { id: string; context: number }
export interface LmModel { readonly info: ModelInfo; readonly loaded: readonly Instance[] }

/** node:http instead of fetch: fetch gives up after five minutes without response headers. */
function ask(options: LmStudioOptions, method: "GET" | "POST", path: string, body: unknown, timeoutMs: number, signal?: AbortSignal): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const req = request(new URL(path, options.base), { method, agent: false, ...(body === undefined ? {} : { headers: { "content-type": "application/json" } }) }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (chunk: Buffer) => chunks.push(chunk));
      res.on("error", reject);
      res.on("end", () => resolve({ status: res.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") }));
    });
    const timer = setTimeout(() => req.destroy(new Error(S().calls.timeout)), timeoutMs);
    const ended = stoppable(() => req.destroy(new Error(S().lmstudio.ended)));
    const cancel = () => {
      reject(signal?.reason as Error);
      req.destroy();
    };
    signal?.addEventListener("abort", cancel, { once: true });
    req.on("close", () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
      ended();
    });
    req.on("error", reject);
    req.end(body === undefined ? undefined : JSON.stringify(body));
  });
}

type Raw = Record<string, unknown>;
const object = (value: unknown): Raw => (typeof value === "object" && value !== null ? (value as Raw) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const positive = (value: unknown): number | null => (typeof value === "number" && value > 0 ? value : null);

function parse(text: string): Raw {
  try {
    return object(JSON.parse(text));
  } catch {
    return {};
  }
}

/** The error's wording is not documented; whatever message there is reaches the user, shortened. */
/** LM Studio answered and refused: a token it asks for, or another refusal. Told apart from a server that does not answer. */
export class LmStudioRefused extends Error {}

function failure(status: number, text: string): Error {
  const error = parse(text)["error"];
  const message = typeof error === "string" ? error : object(error)["message"];
  if (status === 401 || status === 403) return new LmStudioRefused(S().lmstudio.token);
  return new LmStudioRefused(S().lmstudio.refused(status, (typeof message === "string" ? message : text).slice(0, 300)));
}

export function readModels(body: Raw): LmModel[] {
  return list(body["models"]).map(object).flatMap((m) => {
    const key = m["key"];
    const context = positive(m["max_context_length"]);
    if (m["type"] !== "llm" || typeof key !== "string" || context === null) return [];
    const name = typeof m["display_name"] === "string" ? m["display_name"] : key;
    const quantization = object(m["quantization"])["name"];
    const efforts = list(object(object(m["capabilities"])["reasoning"])["allowed_options"]).filter((o): o is string => typeof o === "string");
    const loaded = list(m["loaded_instances"]).map(object).flatMap((i) => {
      const size = positive(object(i["config"])["context_length"]);
      return typeof i["id"] === "string" && size !== null ? [{ id: i["id"], context: size }] : [];
    });
    return [{ info: { provider: "lmstudio" as const, id: key, label: typeof quantization === "string" ? `${name}, ${quantization}` : name, limits: { context, output: context }, efforts }, loaded }];
  });
}

export async function lmStudioModels(options: LmStudioOptions): Promise<LmModel[]> {
  const answer = await ask(options, "GET", "/api/v1/models", undefined, 3000, options.signal);
  if (answer.status !== 200) throw failure(answer.status, answer.text);
  return readModels(parse(answer.text));
}

const STEP = 4096;

/**
 * How much context a call needs. LM Studio's own default (8192 here) is far below a typical
 * prompt, and an overflow is not documented to be an error, so the size is set per call.
 * Bytes per token differ by model; 2.2 is on the safe side for code and German text.
 */
export function neededContext(promptBytes: number, outputTokens: number): number {
  return Math.ceil((promptBytes / 2.2 + outputTokens * 1.5 + 1000) / STEP) * STEP;
}

export async function runLmStudio(prompt: string, choice: Choice, outputTokens: number, options: LmStudioOptions, report: Report = () => undefined, beforePrompt?: () => Promise<void>): Promise<ClientRun> {
  const started = Date.now();
  const bytes = Buffer.byteLength(prompt, "utf8");
  const model = (await lmStudioModels(options)).find((m) => m.info.id === choice.model);
  if (!model) throw new Error(S().lmstudio.gone(choice.model));
  const needed = Math.min(neededContext(bytes, outputTokens), model.info.limits.context);
  if (bytes / 2.2 > needed) throw new Error(S().lmstudio.inputTooLarge);

  let instance = model.loaded.find((i) => i.context >= needed) ?? null;
  let own = false;
  if (!instance) {
    options.signal?.throwIfAborted();
    // Not ended when the user cancels: LM Studio may go on loading, and only its answer says
    // what to give back. So cancelling waits here, and the model is unloaded again.
    const answer = await ask(options, "POST", "/api/v1/models/load", { model: choice.model, context_length: needed, echo_load_config: true }, 15 * 60 * 1000);
    const body = parse(answer.text);
    if (answer.status !== 200 || typeof body["instance_id"] !== "string") throw failure(answer.status, answer.text);
    instance = { id: body["instance_id"], context: positive(object(body["load_config"])["context_length"]) ?? needed };
    own = true;
  }
  try {
    if (instance.context < needed) throw new Error(S().lmstudio.smallContext);
    options.signal?.throwIfAborted();
    // Loading an instance can itself take minutes after the service queue.
    await beforePrompt?.();
    options.signal?.throwIfAborted();
    report({ phase: "uebergeben" });
    const answer = await ask(options, "POST", "/api/v1/chat", {
      model: instance.id, input: prompt, stream: false, store: false,
      ...(choice.effort === null ? {} : { reasoning: choice.effort }),
    }, options.timeoutMs, options.signal);
    if (answer.status !== 200) throw failure(answer.status, answer.text);
    return readChat(parse(answer.text), bytes, instance.context, Math.round((Date.now() - started) / 1000));
  } finally {
    // Memory goes back only for what this call loaded; the user's own instances stay.
    if (own) await ask(options, "POST", "/api/v1/models/unload", { instance_id: instance.id }, 60_000).catch(() => undefined);
  }
}

/** An answer whose prompt or text was cut must not pass as a result. */
export function readChat(body: Raw, promptBytes: number, context: number, seconds: number): ClientRun {
  const items = list(body["output"]).map(object);
  const other = items.find((i) => i["type"] !== "message" && i["type"] !== "reasoning");
  if (other) throw new Error(S().lmstudio.tool(String(other["type"])));
  const text = items.filter((i) => i["type"] === "message").map((i) => (typeof i["content"] === "string" ? i["content"] : "")).join("").trim();
  const stats = object(body["stats"]);
  const input = positive(stats["input_tokens"]);
  const output = positive(stats["total_output_tokens"]);
  if (input === null || output === null) throw new Error(S().lmstudio.noUsage);
  if (input + output >= context - 1) throw new Error(S().lmstudio.contextFull);
  if (input < promptBytes / 12) throw new Error(S().lmstudio.readLess);
  if (text === "") throw new Error(S().lmstudio.noAnswer);
  return { text, model: typeof body["model_instance_id"] === "string" ? body["model_instance_id"] : "", inputTokens: input, outputTokens: output, seconds };
}
