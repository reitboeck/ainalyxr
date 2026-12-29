import { afterEach, describe, expect, it } from "vitest";
import type { Classification, NoteView, ReportData, ReviewPoint, ReviewView, Summary } from "../src/app/api.js";
import { setLanguage } from "../src/app/i18n/index.js";
import { linesText, noteGroups, nowText, placeText } from "../src/app/notes.js";
import { dateText, filesText, locationsText, notExamined } from "../src/app/report.js";
import { decisionLabel, groupTitle, reviewShort, ruleLines, sheetOf, verdictLabel } from "../src/app/review.js";

const point = (id: string, over: Partial<ReviewPoint> = {}): ReviewPoint => ({
  id, group: id.slice(0, 2), question: `Question ${id}`, met: "", text: "", must: false, why: "", applies: true, source: "AK", notAsked: null,
  verdict: "offen", stored: null, because: "", stale: [], facts: [], claims: [], answer: null, findings: [], outside: null, unremarkable: false, missing: "", ...over,
});
const view = (points: ReviewPoint[], over: Partial<ReviewView> = {}): ReviewView => ({
  points, former: [], rule: { holds: false, must: 1, counts: { offen: 1, auto: 0, erfuellt: 0, nicht: 0, na: 0, risiko: 1 }, blocking: ["GD0"], stale: [], roles: "eine Person" },
  decision: null, findings: [], need: "hoch", hostile: false, state: "abc", ...over,
});

describe("the check points, the sheet, the report and the notes in English", () => {
  afterEach(() => setLanguage("de"));

  it("show verdicts, groups, the rule and the status line in English, while the stored values stay German", () => {
    setLanguage("en");
    expect(verdictLabel("risiko")).toBe("residual risk accepted");
    expect(groupTitle("DF")).toBe("Trace data flows");
    expect(decisionLabel("darfnicht")).toBe("Use declined");
    const v = view([point("GD0", { must: true, verdict: "risiko" }), point("MI1")], { decision: { v: "darf", stale: [] } as unknown as ReviewView["decision"] });
    expect(reviewShort(v)).toBe("Judged: 1 of 2 · rule open · use allowed");
    expect(ruleLines(v).counts).toBe("0 met · 1 residual risk · 0 not met · 1 open");
  });

  it("lay out the check sheet in English and name the protection need by its label", () => {
    setLanguage("en");
    const cls = { points: [{ id: "SE1", applies: false }], fixed: null, need: "hoch" } as unknown as Classification;
    const summary = { threat: "ki-fehler", state: "abc", frame: { label: null } } as unknown as Summary;
    const sheet = sheetOf(view([point("GD0", { must: true })]), summary, cls);
    expect(sheet.map((p) => p.title)).toEqual(["Review plan, assumptions and state", "Findings that hold or are open", "Check points that are not met or open, with what is missing", "Judged points (0)", "What was not checked", "Target environment: catalogue, picture and comparison"]);
    expect(sheet[0]?.lines[0]).toBe("Protection need high, threat assumption AI errors only, state: abc, review plan not confirmed.");
    expect(sheet[2]?.lines).toEqual(["Review and adopt project requirements (GD0) (mandatory) open: Your verdict."]);
  });

  it("write the report's sentences and dates in English", () => {
    setLanguage("en");
    const data = {
      made: "", summary: { totals: { files: 3, scoped: 2 }, gaps: [], classification: null, plan: null, files: [] }, overview: null, calls: [], formerParts: 0, comments: [], left: [], prompts: [],
    } as unknown as ReportData;
    const said = notExamined(data);
    expect(said[0]).toBe("Nothing from the project was executed, no tests either. ainalyxr only reads.");
    expect(said).toContain("1 of 3 files lies outside the scope and went to no model.");
    expect(filesText({ files: [{ path: "a", sha256: "", now: "geändert" }] })).toBe("1 file, 1 changed since");
    expect(locationsText({ ok: 1, quote_not_found: 1 })).toMatch(/^1 of 2 cited places .* 1 does not stand there/);
    expect(dateText("2026-12-04T10:00:00Z")).toMatch(/December 2026/);
    expect(dateText("2026-12-04T10:00:00Z")).not.toMatch(/Uhr/);
  });

  it("say where a note stands in English", () => {
    setLanguage("en");
    expect(placeText({ kind: "overview", key: "L5" })).toBe("Overview, Components and their task");
    expect(linesText([3, 5])).toBe("lines 3–5");
    const note: NoteView = { id: "n", at: "2026-12-04T10:00:00Z", changed: null, anchor: { kind: "file", path: "a.py", sha256: "a".repeat(64), lines: null }, text: "x", version: "v1", now: "fehlt" };
    expect(nowText(note)).toBe("The file no longer exists in the project.");
    expect(noteGroups([note]).map((g) => g.title)).toEqual(["On files"]);
  });
});
