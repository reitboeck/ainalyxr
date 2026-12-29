import { afterEach, describe, expect, it } from "vitest";
import { affected, causeLabel, fileChanged, fileLabel, overview, standardValue, type ComparedFile, type ComparedPoint, type Comparison } from "../src/app/comparison.js";
import { setLanguage } from "../src/app/i18n/index.js";

afterEach(() => setLanguage("de"));

describe("the comparison display", () => {
  it("separates stale mandatory points, new duties, retained verdicts and findings", () => {
    const c = {
      files: ["same", "unknown", "changed", "added", "missing"].map((change) => ({ change })),
      points: [{ must: true, reasons: [{}] }, { must: false, reasons: [{}] }, { newMust: true }, { retained: true }],
      findings: [{ stale: true }, { status: "new" }, { status: "inactive" }],
    } as Comparison;
    expect(overview(c)).toEqual({ changed: 1, added: 1, missing: 1, unknown: 1, stale: 1, mandatory: 1, kept: 1, findings: 1, newFindings: 1 });
  });
  it("keeps an unchanged file visible when its documentation selection changed", () => {
    const row = { change: "same", docs: true, docSelected: false, candidates: null } as ComparedFile;
    expect(fileChanged(row)).toBe(true);
    expect(fileLabel(row)).toContain("Abgewählt");
    setLanguage("en");
    expect(fileLabel(row)).toContain("Deselected");
    expect(causeLabel({ kind: "outside", value: "TE3" })).toContain("External evidence · TE3");
    expect(standardValue("coverage", 95)).toBe("95 %");
  });
  it("keeps a still stale verdict and lost answer coverage in the affected list", () => {
    const row = { change: "same", files: [], reasons: [] } as unknown as ComparedPoint;
    expect(affected(row)).toBe(false);
    expect(affected({ ...row, coverage: true })).toBe(true);
    expect(affected({ ...row, reasons: [{ kind: "criterion" }] })).toBe(true);
  });
});
