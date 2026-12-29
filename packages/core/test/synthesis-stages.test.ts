import { describe, expect, it } from "vitest";
import { cutGroups, GROUP_SUMMARY_FACTOR, inputTokens, joiningPrompt, OVERVIEW_OUTPUT, synthesisPlan, synthesisPrompt } from "../src/index.js";

const FIXED = 10_000;
/** A context that takes `bytes` of descriptions in one call and not a byte more. */
const contextFor = (bytes: number) => inputTokens(0, 0, FIXED + bytes) + OVERVIEW_OUTPUT;
const limits = (bytes: number) => ({ context: contextFor(bytes), output: 128_000 });

describe("a summary in stages (section 62)", () => {
  it("is one call when everything fits", () => {
    const plan = synthesisPlan([100, 200, 300], FIXED, limits(600));
    expect(plan).toEqual({ kind: "one", calls: 1, inputTokens: inputTokens(0, 0, FIXED + 600), outputTokens: OVERVIEW_OUTPUT });
  });

  it("cuts in order and only between whole parts, then joins the groups", () => {
    const plan = synthesisPlan([100, 100, 100, 100, 100, 100], FIXED, limits(300));
    expect(plan.kind).toBe("stages");
    if (plan.kind !== "stages") return;
    expect(plan.stages).toEqual([[[0, 1, 2], [3, 4, 5]]]);
    expect(plan.calls).toBe(3);
    expect(plan.outputTokens).toBe(3 * OVERVIEW_OUTPUT);
    // Two groups and the joining of two summaries assumed at one and a half times their largest part.
    const joined = 2 * Math.ceil(GROUP_SUMMARY_FACTOR * 100);
    expect(plan.inputTokens).toBe(2 * inputTokens(0, 0, FIXED + 300) + inputTokens(0, 0, FIXED + joined));
  });

  it("adds a stage when the summaries of the groups do not fit into one call either", () => {
    const plan = synthesisPlan(Array.from({ length: 30 }, () => 100), FIXED, limits(500));
    expect(plan.kind).toBe("stages");
    if (plan.kind !== "stages") return;
    expect(plan.stages.map((s) => s.length)).toEqual([6, 2]);
    expect(plan.calls).toBe(9);
  });

  it("refuses a part too large for a call of its own, and never cuts it", () => {
    expect(synthesisPlan([100, 400, 100], FIXED, limits(300))).toEqual({ kind: "tooLarge", index: 1 });
  });

  it("refuses when no call takes two inputs, and when the model's answer limit is too small", () => {
    expect(synthesisPlan([200, 200, 200], FIXED, limits(300))).toEqual({ kind: "noRoom" });
    expect(synthesisPlan([100, 100], FIXED, { context: 1_000_000, output: OVERVIEW_OUTPUT - 1 })).toEqual({ kind: "noRoom" });
  });

  it("evens the groups out instead of leaving a small rest", () => {
    const fits = (bytes: number) => bytes <= 500;
    expect(cutGroups([100, 100, 100, 100, 100, 100], fits)).toEqual([[0, 1, 2], [3, 4, 5]]);
    expect(cutGroups([400, 50, 50, 400], fits)).toEqual([[0, 1], [2, 3]]);
    expect(cutGroups([300], fits)).toEqual([[0]]);
  });
});

describe("the prompts of the stages", () => {
  it("tell a group which it is and keep each part's number among all parts", () => {
    const prompt = synthesisPrompt([{ name: "C", answer: { L1: {} }, index: 3 }, { name: "D", answer: { L1: {} }, index: 4 }], { group: 2, groups: 3 }, 6);
    expect(prompt).toContain("# Gruppe 2 von 3");
    expect(prompt).toContain("=== Teil 3 von 6: C ===");
    expect(prompt).toContain("=== Teil 4 von 6: D ===");
    expect(prompt).not.toContain("Zusammenführung von Gruppen");
  });

  it("join summaries of groups named with their parts, and ask for contradictions between them", () => {
    const prompt = joiningPrompt([{ parts: ["A", "B"], answer: { L1: {} } }, { parts: ["C"], answer: { L1: {} } }]);
    expect(prompt).toContain("# Zusammenführung von Gruppen");
    expect(prompt).toContain("=== Gruppe 1 von 2, Teile: A, B ===");
    expect(prompt).toContain("Wo sich Gruppen widersprechen");
    expect(prompt).not.toContain("# Gruppe 1 von");
    expect(joiningPrompt([{ parts: ["A"], answer: {} }, { parts: ["B"], answer: {} }, { parts: ["C"], answer: {} }], { group: 1, groups: 2 })).toContain("# Gruppe 1 von 2");
  });

  it("without stages, the summary prompt is the one of before", () => {
    const prompt = synthesisPrompt([{ name: "Kern", answer: { L1: {} } }, { name: "Rand", answer: { L1: {} } }]);
    expect(prompt).not.toContain("# Gruppe");
    expect(prompt).not.toContain("Zusammenführung");
    expect(prompt).toContain("=== Teil 2 von 2: Rand ===");
  });
});
