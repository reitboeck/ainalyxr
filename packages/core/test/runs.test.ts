import { describe, expect, it } from "vitest";
import { mayGo, readHeldRuns, readRunLimit, runChanges, RUN_LIMIT_MAX, type HeldRun } from "../src/runs.js";

const held: HeldRun = {
  id: "r1", kind: "part", at: "2026-12-07T10:00:00.000Z", limit: 500_000, targets: ["A", "B"], done: ["A"], stopped: ["B"],
  spent: { reported: 120_000, estimated: 0 }, basis: "abc", choice: { provider: "claude", model: "m", effort: null }, lang: "de", promptVersion: "p1",
};

describe("the limit of a run (decision 89)", () => {
  it("takes a whole number from 1 to the maximum, or nothing for none, and nothing else", () => {
    expect(readRunLimit(null)).toBeNull();
    expect(readRunLimit(undefined)).toBeNull();
    expect(readRunLimit(1)).toBe(1);
    expect(readRunLimit(RUN_LIMIT_MAX)).toBe(RUN_LIMIT_MAX);
    for (const bad of [0, -1, 1.5, RUN_LIMIT_MAX + 1, "500", Number.NaN]) expect(readRunLimit(bad)).toBeUndefined();
  });

  it("lets a call go while spent, under way and its own estimate stay within the limit", () => {
    expect(mayGo(null, { reported: 9e9, estimated: 0 }, 9e9, 9e9)).toBe(true);
    expect(mayGo(100, { reported: 40, estimated: 0 }, 30, 30)).toBe(true);
    expect(mayGo(100, { reported: 40, estimated: 0 }, 30, 31)).toBe(false);
    // An estimate counted for a call without a report counts like a reported one.
    expect(mayGo(100, { reported: 40, estimated: 31 }, 0, 30)).toBe(false);
  });
});

describe("stopped runs in laeufe.json", () => {
  it("reads a file whole, and refuses it whole when one entry is malformed", () => {
    expect(readHeldRuns({ angehalten: [] })).toEqual([]);
    expect(readHeldRuns({ angehalten: [held] })).toEqual([held]);
    expect(readHeldRuns({ angehalten: [held, { ...held, limit: 0 }] })).toBeNull();
    expect(readHeldRuns({ angehalten: [{ ...held, kind: "anders" }] })).toBeNull();
    // A run about check points in groups names its points (decision 90).
    const check = { ...held, kind: "check", points: ["MA1", "NA1"] };
    expect(readHeldRuns({ angehalten: [check] })).toEqual([check]);
    expect(readHeldRuns({ angehalten: [{ ...check, points: [1] }] })).toBeNull();
    expect(readHeldRuns({ angehalten: [{ ...held, spent: { reported: -1, estimated: 0 } }] })).toBeNull();
    expect(readHeldRuns([])).toBeNull();
    expect(readHeldRuns(null)).toBeNull();
  });

  it("names what changed since the run: state, model or prompt", () => {
    const now = { basis: "abc", choice: held.choice, lang: "de", promptVersion: "p1" };
    expect(runChanges(held, now)).toEqual([]);
    expect(runChanges(held, { ...now, basis: "x" })).toEqual(["stand"]);
    expect(runChanges(held, { ...now, choice: { ...held.choice, effort: "high" } })).toEqual(["modell"]);
    expect(runChanges(held, { ...now, lang: "en" })).toEqual(["prompt"]);
    expect(runChanges(held, { basis: "x", choice: { ...held.choice, model: "n" }, lang: "de", promptVersion: "p2" })).toEqual(["stand", "modell", "prompt"]);
  });
});
