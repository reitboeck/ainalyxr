import { describe, expect, it, vi } from "vitest";
import type { FindingView, ReviewPoint, ReviewView, Summary } from "../src/app/api.js";
import { canMeet, publicChange, VerdictDrafts, type Draft } from "../src/app/verdict-help.js";
import { closingCheck } from "../src/app/closing-check.js";

const basis = { project: "one", revision: 3, basis: "here" };
const summary = { history: { ...basis, error: null }, gaps: [], cycle: null } as unknown as Summary;
const point = (id: string, data: Partial<ReviewPoint> = {}) => ({
  id, findings: [], verdict: "offen", stale: [], ...data,
} as ReviewPoint);
const finding = { id: "DF1", point: "DF1", n: 9, v: "offen" } as FindingView;
const view = {
  points: [point("DF1", { findings: [finding] })],
  rule: { holds: false, blocking: ["DF1"], roles: "eine Person" }, decision: null,
} as ReviewView;
const draft: Draft = { basis, subject: { kind: "point", id: "DF1" }, choice: "nicht", notes: "PRIVATE", reason: "  my   reason  " };
const change = { verdict: { id: "DF1", v: "nicht", reason: "my reason" } };

describe("the voluntary verdict editor", () => {
  it("isolates projects, points, findings and choices, sending only the previewed reason", async () => {
    const book = new VerdictDrafts();
    book.save = vi.fn(async () => true);
    book.update(draft, {});
    const current = book.get(basis, draft.subject, "nicht")!;
    expect(book.get({ ...basis, project: "two" }, draft.subject, "nicht")).toBeUndefined();
    expect(book.get(basis, { kind: "finding", id: "DF1", point: "DF1", n: 9 }, "stimmt")).toBeUndefined();
    expect(book.get(basis, draft.subject, "risiko")).toBeUndefined();
    expect(book.save).not.toHaveBeenCalled();
    expect(await book.submit(current, view, summary, false)).toBe(true);
    expect(book.save).toHaveBeenCalledWith(basis, change);
    expect(book.get(basis, draft.subject, "nicht")).toMatchObject({ notes: "PRIVATE", reason: "" });
    expect(await book.submit(current, view, summary, false)).toBe(false);
    expect(book.dirty()).toBe(true);
    book.clear();
    expect(book.dirty()).toBe(false);
  });

  it("retains a rejected draft, requires explicit reassessment and rejects an obsolete preview", async () => {
    const book = new VerdictDrafts();
    book.save = vi.fn(async () => false);
    book.update(draft, {});
    const old = book.get(basis, draft.subject, draft.choice)!;
    expect(await book.submit(old, view, summary, false)).toBe(false);
    for (const diff of [{ revision: 4 }, { basis: "different" }, { error: "conflict" }]) {
      expect(publicChange(old, view, { history: { ...summary.history!, ...diff } }, false)).toBeNull();
    }
    const now = { ...summary, history: { ...summary.history!, revision: 4 } };
    expect(book.get(now.history, draft.subject, draft.choice)).toBe(old);
    book.update(old, {}, now.history);
    const rechecked = book.get(now.history, draft.subject, draft.choice)!;
    expect(rechecked.notes).toBe("PRIVATE");
    expect(publicChange(rechecked, view, now, false)).toEqual(change);
    book.update(rechecked, { reason: "later" });
    expect(await book.submit(rechecked, view, now, false)).toBe(false);
    expect(book.save).toHaveBeenCalledTimes(1);
  });

  it("keeps a completed cycle's reflections separate and warns before leaving or discarding", () => {
    const book = new VerdictDrafts();
    const previous: Draft = { ...draft, subject: { kind: "decision", id: "first" }, choice: "darfnicht" };
    book.update(previous, {});
    expect(book.detached("two", view, "second")).toEqual([]);
    const old = book.detached("one", view, "second")[0]!;
    expect(old.notes).toBe("PRIVATE");
    expect(publicChange(old, view, summary, false)).toBeNull();
    const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(false).mockReturnValueOnce(true);
    vi.stubGlobal("window", { confirm });
    try {
      expect(book.mayLeave()).toBe(false);
      book.discard(old);
      expect(book.dirty()).toBe(true);
      book.discard(old);
      expect(book.dirty()).toBe(false);
      expect(book.mayLeave()).toBe(true);
      expect(confirm).toHaveBeenCalledTimes(3);
    } finally { vi.unstubAllGlobals(); }
  });

  it("does not save open, empty, overlong or detached reasons", () => {
    for (const edit of [{ reason: " " }, { reason: "a".repeat(1001) }, { choice: "offen" as const }]) {
      expect(publicChange({ ...draft, ...edit }, view, summary, false)).toBeNull();
    }
    expect(publicChange({ ...draft, reason: "a".repeat(1000) }, view, summary, false)).not.toBeNull();
    expect(publicChange(draft, { ...view, points: [] }, summary, false)).toBeNull();
    const f: Draft = { ...draft, subject: { kind: "finding", id: "DF1", point: "DF1", n: 9 }, choice: "test" };
    expect(publicChange(f, view, summary, false)).toEqual({ finding: { id: "DF1", v: "test", reason: "my reason" } });
    expect(publicChange(f, { ...view, points: [point("DF1")] }, summary, false)).toBeNull();
  });

  it("shares the direct controls' blocks and never substitutes reasons for test coverage or the rule", () => {
    const tests = { results: [], ready: true, covered: false };
    const met: Draft = { ...draft, choice: "erfuellt" };
    const testView = { ...view, points: [point("DF1", { tests })] };
    expect(publicChange(met, testView, summary, false)).toBeNull();
    expect(publicChange(met, testView, summary, true)).toEqual({ verdict: { id: "DF1", v: "erfuellt", covered: true, reason: "my reason" } });
    expect(canMeet(point("GD0"), summary, true)).toBe(false);
    expect(canMeet(point("DF1", { questionOpen: true }), summary, true)).toBe(false);
    expect(canMeet(point("DF1", { findings: [{ ...finding, v: "stimmt" }] }), summary, true)).toBe(false);
    const close: Draft = { ...draft, subject: { kind: "decision", id: "" }, choice: "darf" };
    expect(publicChange(close, view, summary, false)).toBeNull();
    expect(publicChange({ ...close, choice: "darfnicht" }, view, summary, false)).toEqual({ decide: { v: "darfnicht", reason: "my reason" } });
    expect(publicChange(close, { ...view, rule: { ...view.rule, holds: true } }, summary, false)).not.toBeNull();
  });
});

describe("read-only closing review", () => {
  it("uses the current rule, keeps questions grouped and preserves separate findings without judging text", () => {
    const current = { ...view, rule: { ...view.rule, blocking: ["S5", "TE3"] }, points: [
      point("TE3", { tests: { results: [], ready: false, covered: false } }),
      point("DS3", { verdict: "risiko", questionOpen: true, stored: { reason: "Exception" } as ReviewPoint["stored"] }),
      point("MI1", { findings: [finding, { ...finding, n: 10, id: "other" }] }),
    ] };
    const before = JSON.stringify(current);
    const rows = closingCheck(current, summary, [{ wording: "private wording", targets: [
      { kind: "classification", id: "S5", status: "confirm", decisive: true },
      { kind: "point", id: "DS3", status: "open", decisive: true },
    ] }]);
    expect(rows.map(group => group.kind)).toEqual(["blocking", "exceptions", "attention"]);
    expect(rows[0]?.rows.map(row => row.links.map(link => link.id))).toEqual([["S5", "DS3"], ["TE3"]]);
    expect(rows[1]?.rows[0]?.text).toContain("Exception");
    expect(rows[2]?.rows.map(row => row.text).join(" ")).toMatch(/B9.*B10/);
    expect(JSON.stringify(rows)).not.toContain("private wording");
    expect(JSON.stringify(current)).toBe(before);
  });
});
