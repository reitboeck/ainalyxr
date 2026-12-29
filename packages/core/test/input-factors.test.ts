import { describe, expect, it } from "vitest";
import { forProvider, inputFactor, INPUT_FACTORS, inputTokens, OVERVIEW_OUTPUT, synthesisPlan } from "../src/index.js";

const estimate = { inputTokens: 100_000, outputTokens: OVERVIEW_OUTPUT, outputBasis: "geschätzt" };

describe("the input estimate per provider (section 64)", () => {
  it("scales the input for Codex by what the prompt mostly carries, and leaves the output as it was", () => {
    expect(forProvider(estimate, "codex", "code")).toEqual({ ...estimate, inputTokens: 75_000 });
    expect(forProvider(estimate, "codex", "text").inputTokens).toBe(60_000);
    expect(forProvider(estimate, "codex", "json").inputTokens).toBe(60_000);
  });

  it("keeps Claude and LM Studio as measured before", () => {
    expect(forProvider(estimate, "claude", "json")).toBe(estimate);
    expect(inputFactor("lmstudio", "code")).toBe(1);
    expect(Object.keys(INPUT_FACTORS)).toEqual(["codex"]);
  });

  it("stays above the highest ratio measured, so that the estimate errs on the high side", () => {
    const highest = { code: 0.73, text: 0.55, json: 0.52 };
    for (const [material, ratio] of Object.entries(highest)) expect(inputFactor("codex", material as "code")).toBeGreaterThan(ratio);
  });

  it("lets a summary that needed stages at Claude's rate go in one call at Codex's", () => {
    const sizes = Array.from({ length: 15 }, () => 46_000);
    const limits = { context: 300_000, output: 128_000 };
    expect(synthesisPlan(sizes, 10_000, limits).kind).toBe("stages");
    const codex = synthesisPlan(sizes, 10_000, limits, inputFactor("codex", "json"));
    expect(codex).toEqual({ kind: "one", calls: 1, inputTokens: Math.round(inputTokens(0, 0, 10_000 + 15 * 46_000) * 0.6), outputTokens: OVERVIEW_OUTPUT });
  });
});
