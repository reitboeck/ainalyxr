import { afterEach, describe, expect, it } from "vitest";
import type { ReviewHistory, Summary } from "../src/app/api.js";
import { cycleOptions, endLabel, matchesReportRead, proofLabel, reportQuery, sameReportBasis } from "../src/app/cycle-report.js";
import { setLanguage, T } from "../src/app/i18n/index.js";

const history: ReviewHistory = { project: "ledger", revision: 6, basis: "contents", states: [], legacy: false, error: null };

afterEach(() => setLanguage("de"));

describe("a report of a follow-up review", () => {
  it("rejects a response after closing, changing projects, rereading the code or making a new judgement", () => {
    expect(sameReportBasis(history, history)).toBe(true);
    expect(sameReportBasis(history, undefined)).toBe(false);
    for (const change of [{ project: "other" }, { revision: 7 }, { basis: "other" }]) {
      expect(sameReportBasis(history, { ...history, ...change })).toBe(false);
    }
    const query = reportQuery(history, "old cycle");
    expect(Object.fromEntries(query)).toEqual({ project: "ledger", revision: "6", basis: "contents", cycle: "old cycle" });
  });

  it("accepts a rebuilt report only from the displayed basis in the same project", () => {
    const next = { ...history, basis: "new", revision: history.revision + 1 };
    expect(matchesReportRead(history, next, history)).toBe(true);
    expect(matchesReportRead(history, next)).toBe(false);
    expect(matchesReportRead(history, next, { ...history, revision: 1 })).toBe(false);
    expect(matchesReportRead(history, { ...next, project: "other" }, history)).toBe(false);
    expect(matchesReportRead(history, undefined, history)).toBe(false);
  });

  it("offers the same cycles and evidence versions in both languages and keeps manual closure distinct", () => {
    const cycles = ["one", "two"].map((id) => ({
      cycle: { id, reference: "A", at: "2026-12-25T18:00:00Z" }, action: { kind: "start" },
    }));
    const summary = { history, cycles, cycle: { active: { id: "two" } } } as Summary;
    for (const lang of ["de", "en"] as const) {
      setLanguage(lang);
      expect(cycleOptions(summary).map((c) => c.id)).toEqual(["two", "one"]);
      expect(cycleOptions(summary)[0]?.label).toContain(T().cycles.live);
      expect(endLabel("end")).toBe(T().cycles.ended);
      expect(endLabel("end")).not.toBe(endLabel("darfnicht"));
      expect(proofLabel({ kind: "external", version: 33 })).toContain("33");
      expect(proofLabel({ kind: "place", path: "a.ts", line: 12 })).toContain("a.ts:12");
    }
  });
});
