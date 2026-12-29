import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { Connectors } from "../src/connectors.js";
import { lmStudioModels, lmStudioOptions, neededContext, readChat, runLmStudio } from "../src/lmstudio.js";

const model = (over: object = {}) => ({ type: "llm", key: "qwen/q", display_name: "Q", quantization: { name: "4bit" }, max_context_length: 100_000, loaded_instances: [],
  capabilities: { reasoning: { allowed_options: ["off", "on"] } }, ...over });
const chat = (over: object = {}) => ({ model_instance_id: "qwen/q", output: [{ type: "reasoning", content: "hm" }, { type: "message", content: "Antwort" }], stats: { input_tokens: 500, total_output_tokens: 20 }, ...over });

let server: Server | null = null;
afterEach(() => { server?.closeAllConnections(); server?.close(); server = null; });

interface Seen { path: string; body: Record<string, unknown> }

/** LM Studio as far as the connector uses it; `answers` replaces single replies. */
async function lmStudio(models: object[], answers: Record<string, (body: Record<string, unknown>) => [number, unknown] | Promise<[number, unknown]>> = {}) {
  const seen: Seen[] = [];
  server = createServer((request, response) => {
    let text = "";
    request.on("data", (chunk) => (text += String(chunk)));
    request.on("end", async () => {
      const path = request.url ?? "";
      const body = text ? (JSON.parse(text) as Record<string, unknown>) : {};
      seen.push({ path, body });
      const [status, reply] = answers[path] ? await answers[path](body)
        : path === "/api/v1/models" ? [200, { models }]
        : path === "/api/v1/models/load" ? [200, { instance_id: "qwen/q:2", status: "loaded", load_config: { context_length: body["context_length"] } }]
        : path === "/api/v1/chat" ? [200, chat()] : [200, {}];
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(reply));
    });
  });
  await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
  return { seen, options: { base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, timeoutMs: 20000 } };
}

const choice = { provider: "lmstudio" as const, model: "qwen/q", effort: null };
const paths = (seen: Seen[]) => seen.map((s) => s.path.replace("/api/v1/", ""));

describe("calling LM Studio", () => {
  it("offers language models only, with the efforts each one names", async () => {
    const { options } = await lmStudio([model(), { type: "embedding", key: "e", max_context_length: 10 }, model({ key: "m", display_name: "M", quantization: null, capabilities: {} })]);
    expect((await lmStudioModels(options)).map((m) => [m.info.id, m.info.label, m.info.limits.context, m.info.efforts])).toEqual([
      ["qwen/q", "Q, 4bit", 100_000, ["off", "on"]], ["m", "M", 100_000, []]]);
  });

  it("loads the model with enough context, sends without tools or storing, and unloads it", async () => {
    const { seen, options } = await lmStudio([model()]);
    const run = await runLmStudio("x".repeat(3000), { ...choice, effort: "off" }, 2000, options);
    expect(paths(seen)).toEqual(["models", "models/load", "chat", "models/unload"]);
    expect(seen[1]?.body["context_length"]).toBe(neededContext(3000, 2000));
    expect(seen[2]?.body).toEqual({ model: "qwen/q:2", input: "x".repeat(3000), stream: false, store: false, reasoning: "off" });
    expect(seen[3]?.body).toEqual({ instance_id: "qwen/q:2" });
    expect([run.text, run.model, run.inputTokens, run.outputTokens]).toEqual(["Antwort", "qwen/q", 500, 20]);
  });

  it("uses a large enough instance the user has loaded and leaves it loaded", async () => {
    const { seen, options } = await lmStudio([model({ loaded_instances: [{ id: "klein", config: { context_length: 4096 } }, { id: "gross", config: { context_length: 60_000 } }] })]);
    await runLmStudio("x".repeat(3000), choice, 2000, options);
    expect(paths(seen)).toEqual(["models", "chat"]);
    expect([seen[1]?.body["model"], "reasoning" in (seen[1]?.body ?? {})]).toEqual(["gross", false]);
  });

  it("sends nothing when the model cannot be loaded or was loaded too small", async () => {
    const refused = await lmStudio([model()], { "/api/v1/models/load": () => [500, { error: { message: "insufficient memory" } }] });
    await expect(runLmStudio("x".repeat(3000), choice, 2000, refused.options)).rejects.toThrow(/insufficient memory/);
    expect(paths(refused.seen)).not.toContain("chat");
    server?.close();
    const small = await lmStudio([model()], { "/api/v1/models/load": () => [200, { instance_id: "i", load_config: { context_length: 2048 } }] });
    await expect(runLmStudio("x".repeat(3000), choice, 2000, small.options)).rejects.toThrow(/zu kleinem Kontext/);
    expect(paths(small.seen)).toEqual(["models", "models/load", "models/unload"]);
  });

  it("unloads what it loaded when the call fails", async () => {
    const { seen, options } = await lmStudio([model()], { "/api/v1/chat": () => [500, { error: "kaputt" }] });
    await expect(runLmStudio("x".repeat(3000), choice, 2000, options)).rejects.toThrow(/kaputt/);
    expect(paths(seen).at(-1)).toBe("models/unload");
  });

  it("makes calls one after the other", async () => {
    let open = 0;
    let most = 0;
    const { options } = await lmStudio([model()], { "/api/v1/chat": async () => {
      most = Math.max(most, ++open);
      await new Promise((r) => setTimeout(r, 60));
      open--;
      return [200, chat()];
    } });
    const connectors = new Connectors({ client: { command: "x", model: "m", timeoutMs: 1 }, lmstudio: options });
    await Promise.all([1, 2, 3].map(() => connectors.run("x".repeat(3000), choice, 2000)));
    expect(most).toBe(1);
  });

  it("accepts an address on this machine only and says when a token is wanted", async () => {
    expect(() => lmStudioOptions({ AINALYXR_LMSTUDIO: "http://192.168.1.5:1234" })).toThrow(/auf diesem Rechner/);
    expect(() => lmStudioOptions({ AINALYXR_LMSTUDIO: "http://127.0.0.1.example.org" })).toThrow(/auf diesem Rechner/);
    expect(lmStudioOptions({}).base).toBe("http://127.0.0.1:1234");
    const { options } = await lmStudio([], { "/api/v1/models": () => [401, { error: "no" }] });
    await expect(lmStudioModels(options)).rejects.toThrow(/Token/);
  });
});

describe("reading LM Studio's answer", () => {
  it("discards an answer whose prompt or text may be cut", () => {
    expect(() => readChat(chat({ stats: { input_tokens: 4000, total_output_tokens: 96 } }), 10_000, 4096, 1)).toThrow(/Kontext/);
    expect(() => readChat(chat({ stats: { input_tokens: 100, total_output_tokens: 20 } }), 100_000, 60_000, 1)).toThrow(/weniger Eingabe/);
    expect(() => readChat(chat({ stats: {} }), 3000, 60_000, 1)).toThrow(/keinen Verbrauch/);
    expect(() => readChat(chat({ output: [{ type: "reasoning", content: "hm" }] }), 3000, 60_000, 1)).toThrow(/keine Antwort/);
  });
  it("discards an answer that tried to use a tool", () => {
    expect(() => readChat(chat({ output: [{ type: "tool_call", tool: "x" }, { type: "message", content: "a" }] }), 3000, 60_000, 1)).toThrow(/Werkzeug/);
  });
});
