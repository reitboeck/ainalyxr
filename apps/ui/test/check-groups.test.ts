import { describe, expect, it } from "vitest";
import type { CheckGroup, HeldRunView, ReviewPoint } from "../src/app/api.js";
import { heldRunLines } from "../src/app/run-limit.js";
import { answeredNow, groupCalls, groupEndKey, groupEnds, groupsToAsk, perCall, type AskCosts } from "../src/app/review.js";

/** The question about check points in groups of source files, as the app arranges it (decision 90). */

const group = (name: string, input: number, fits = true): CheckGroup => ({ name, files: [`${name}.py`], lines: 10, one: { inputTokens: input, outputTokens: 3700, outputBasis: "" }, fits });
const ask: AskCosts = { one: { inputTokens: 90_000, outputTokens: 3700, outputBasis: "" }, perPointInput: 800, perPointOutput: 2500, groups: [group("A", 10_000), group("B", 30_000), group("C", 999_999, false)] };
const point = (id: string, open: string[], answered = false): Pick<ReviewPoint, "id" | "groups" | "answer" | "answered"> => ({
  id, answer: null, answered, groups: { division: [], former: [], older: [], open, wholeBefore: null },
});

describe("the groups a question goes to (decision 90)", () => {
  it("are those that fit and in which a point has no answer for today; asked again, all that fit", () => {
    const view = { points: [point("MA1", ["B", "C"]), point("NA1", ["C"])] as ReviewPoint[] };
    expect(groupsToAsk(view, ask, ["MA1", "NA1"], false)).toEqual(["B"]);
    expect(groupsToAsk(view, ask, ["NA1"], false)).toEqual(["A", "B"]);
    expect(groupsToAsk(view, ask, ["MA1"], true)).toEqual(["A", "B"]);
  });

  it("take as many points per call as the largest group that fits", () => {
    const limits = { context: 50_000, output: 64_000 };
    const big = perCall({ ...ask, groups: [group("B", 30_000)] }, limits, 20);
    expect(perCall(ask, limits, 20)).toBe(big);
    expect(perCall({ ...ask, groups: [group("C", 999_999, false)] }, limits, 20)).toBe(0);
    // Not in groups, the whole project's estimate counts as before.
    expect(perCall({ ...ask, groups: null }, limits, 20)).toBe(0);
  });

  it("add up the calls of the groups asked, one per group", () => {
    const { calls, sum } = groupCalls(ask, ["A", "B", "C"], 2);
    expect(calls).toHaveLength(2);
    expect(sum.inputTokens).toBe(10_000 + 800 + 30_000 + 800);
    expect(sum.outputTokens).toBe(2 * (3700 + 2500));
  });

  it("count a point answered only where it says so", () => {
    expect(answeredNow(point("MA1", ["A"]))).toBe(false);
    expect(answeredNow(point("MA1", [], true))).toBe(true);
  });

  it("remember how the latest call about a point in a group ended", () => {
    const ends = groupEnds([
      { kind: "check", group: "A", points: ["MA1"], status: "failed", error: "abgeschnitten", startedAt: "2026-12-07T10:00:00Z" },
      { kind: "check", group: "A", points: ["MA1"], status: "done", startedAt: "2026-12-07T09:00:00Z" },
      { kind: "check", group: "B", points: ["MA1"], status: "running", startedAt: "2026-12-07T11:00:00Z" },
      { kind: "part", status: "failed", startedAt: "2026-12-07T11:00:00Z" },
    ]);
    expect(ends.get(groupEndKey("MA1", "A"))).toEqual({ status: "failed", error: "abgeschnitten", at: "2026-12-07T10:00:00Z" });
    expect(ends.has(groupEndKey("MA1", "B"))).toBe(false);
  });
});

describe("a stopped run of check points in groups (decision 90)", () => {
  it("names its points and the groups without a stored answer", () => {
    const run: HeldRunView = {
      id: "r", kind: "check", at: "2026-12-07T10:00:00Z", limit: 50_000, targets: 3, done: ["A"], stopped: ["B", "C"],
      spent: { reported: 40_000, estimated: 0 }, choice: { provider: "claude", model: "m", effort: null }, rest: ["B", "C"], changes: [], resumable: true, points: ["MA1", "NA1"],
    };
    const lines = heldRunLines(run, "M", (x) => x);
    expect(lines[0]).toMatch(/^Prüfpunkte MA1, NA1 in Gruppen: angehalten/);
    expect(lines.at(-1)).toBe("Noch ohne gespeicherte Antwort: B, C.");
  });
});
