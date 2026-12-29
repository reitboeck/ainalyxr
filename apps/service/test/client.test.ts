import { describe, expect, it } from "vitest";
import { ClientStream, readEnvelope, type Report } from "../src/client.js";

describe("client envelope", () => {
  it("turns a failed call into an error that carries the client's message", () => {
    const failed = JSON.stringify({ is_error: true, result: "Failed to authenticate: OAuth session expired" });
    expect(() => readEnvelope(failed)).toThrow(/OAuth session expired/);
  });
  it("rejects empty output and output that is not JSON", () => {
    expect(() => readEnvelope("")).toThrow(/keine lesbare Antwort/);
    expect(() => readEnvelope(JSON.stringify({ result: "  " }))).toThrow(/gescheitert/);
  });
  it("discards an answer that was cut at the output limit, even if it looks whole", () => {
    expect(() => readEnvelope(JSON.stringify({ is_error: false, result: "{}", stop_reason: "max_tokens" }))).toThrow(/nicht vollständig/);
  });
  it("adds cached input to the input tokens", () => {
    const ok = JSON.stringify({ result: "{}", duration_ms: 2400, modelUsage: { "m-1": {} },
      usage: { input_tokens: 2, cache_creation_input_tokens: 100, cache_read_input_tokens: 10, output_tokens: 7 } });
    expect(readEnvelope(ok)).toEqual({ text: "{}", model: "m-1", inputTokens: 112, outputTokens: 7, seconds: 2 });
  });
});

describe("client event lines", () => {
  const event = (value: object) => JSON.stringify({ type: "stream_event", event: value });
  const text = (value: string) => event({ type: "content_block_delta", delta: { type: "text_delta", text: value } });
  const run = (lines: string[], size = 1_000_000) => {
    const news: Parameters<Report>[0][] = [];
    const stream = new ClientStream((n) => news.push(n));
    const bytes = Buffer.from(lines.join("\n"), "utf8");
    for (let i = 0; i < bytes.length; i += size) stream.add(bytes.subarray(i, i + size));
    return { result: stream.end(), news };
  };
  const result = JSON.stringify({ type: "result", result: "{}" });

  it("takes the answer from the result line alone", () => {
    expect(run([event({ type: "message_start" }), text("ganz anderer Text"), result]).result).toBe(result);
  });
  it("has no answer when the result line is missing, however much text came", () => {
    const { result: none } = run([event({ type: "message_start" }), text('{"L1": {}}')]);
    expect(() => readEnvelope(none)).toThrow(/keine lesbare Antwort/);
  });
  it("does not take a result line that was cut", () => {
    expect(() => readEnvelope(run([text("x"), result.slice(0, -3)]).result)).toThrow(/keine lesbare Antwort/);
  });
  it("puts pieces together across chunks and characters", () => {
    const { news, result: whole } = run([event({ type: "message_start" }), text("Grü"), text("ße"), result], 3);
    expect(news.filter((n) => n !== null).at(-1)).toEqual({ phase: "antwort", text: "Grüße" });
    expect(whole).toBe(result);
  });
  it("forgets what an earlier attempt wrote", () => {
    const { news } = run([event({ type: "message_start" }), text("alt"), event({ type: "message_start" }), text("neu"), result]);
    expect(news.filter((n) => n !== null).map((n) => n.text)).toEqual(["", "alt", "", "neu"]);
  });
  it("treats every other line as a sign of life and no more", () => {
    const { news } = run([JSON.stringify({ type: "system" }), "kein JSON", event({ type: "content_block_start" }), result]);
    expect(news).toEqual([null, null, null]);
  });
});
