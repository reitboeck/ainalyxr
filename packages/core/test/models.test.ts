import { describe, expect, it } from "vitest";
import { CLAUDE_MODELS, isMeasured, limitsOf, readChoice, shapeOfChoice, UNKNOWN_LIMITS, type Choice, type ModelInfo } from "../src/index.js";

const local: ModelInfo = { provider: "lmstudio", id: "qwen/q", label: "Q", limits: { context: 32_000, output: 32_000 }, efforts: ["off", "on"] };
const models = [...CLAUDE_MODELS, local];
const choice = (provider: Choice["provider"], model: string, effort: string | null = null): Choice => ({ provider, model, effort });

describe("choice of provider, model and effort", () => {
  it("accepts offered values only, because they become program arguments", () => {
    expect(readChoice(choice("claude", "claude-sonnet-5-5", "high"), models)).toEqual(choice("claude", "claude-sonnet-5-5", "high"));
    for (const bad of [null, "x", {}, { model: "--settings" }, { model: "claude-sonnet-5-5", effort: "--tools" }, { model: 7, effort: null }, { provider: "x", model: "qwen/q" }]) {
      expect(readChoice(bad, models)).toBeNull();
    }
  });

  it("takes a model and an effort only from the provider that offers them", () => {
    expect(readChoice(choice("lmstudio", "qwen/q", "off"), models)).not.toBeNull();
    expect(readChoice(choice("codex", "qwen/q"), models)).toBeNull();
    expect(readChoice(choice("lmstudio", "claude-opus-5-5"), models)).toBeNull();
    expect(readChoice(choice("lmstudio", "qwen/q", "high"), models)).toBeNull();
  });

  it("reads a choice stored before there were providers as one for claude", () => {
    expect(readChoice({ model: "claude-sonnet-5-5", effort: "low" }, models)).toEqual(choice("claude", "claude-sonnet-5-5", "low"));
  });

  it("keeps the shape of a choice that is not on offer now", () => {
    expect(shapeOfChoice(choice("lmstudio", "weg"))).toEqual(choice("lmstudio", "weg"));
    expect(readChoice(choice("lmstudio", "weg"), models)).toBeNull();
  });

  it("treats a model it does not know as small, not as large", () => {
    expect(limitsOf(choice("claude", "irgendwas"), models)).toEqual(UNKNOWN_LIMITS);
    expect(limitsOf(choice("claude", "claude-opus-5-5"), models).context).toBeGreaterThan(UNKNOWN_LIMITS.context);
    expect(limitsOf(choice("lmstudio", "qwen/q"), models).context).toBe(32_000);
  });

  it("calls the estimate measured for nothing but the model and effort it was fitted to", () => {
    expect(isMeasured(choice("claude", "claude-opus-5-5", "high"))).toBe(true);
    // The client's default is not measured: it differs between client versions.
    expect(isMeasured(choice("claude", "claude-opus-5-5"))).toBe(false);
    expect(isMeasured(choice("claude", "claude-opus-5-5", "max"))).toBe(false);
    expect(isMeasured(choice("claude", "claude-haiku-5-5"))).toBe(false);
    expect(isMeasured(choice("codex", "claude-opus-5-5"))).toBe(false);
  });
});
