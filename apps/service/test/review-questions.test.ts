import { describe, expect, it } from "vitest";
import { emptyReview, pointsFor, type PromptFile, type ReviewInput } from "@ainalyxr/core";
import { checkCosts, checkDivision, prepareChecks, sharedBytes, type CheckMaterial } from "../src/review-questions.js";

const limits = { context: 200_000, output: 64_000 };
const file = (path: string, text: string): PromptFile => ({
  entry: { path, kind: path === "README.md" ? "guidance" : "code", language: null,
    ext: path.slice(path.lastIndexOf(".")), bytes: Buffer.byteLength(text), lines: 1, sha256: path + "-hash" },
  text,
});
const material: CheckMaterial = {
  code: [file("one.py", "first_code = 1"), file("two.py", "second_code = 2")],
  guidance: [file("README.md", "Vorgabe zum Abgleich")], guidanceNote: "Hinweis zur Auswahl",
  docs: [file("docs/manual.md", "Anleitung zum Abgleich")],
};
const files = [...material.code, ...material.guidance, ...material.docs].map((f) => f.entry);
const input: ReviewInput = {
  classification: {
    rows: [], total: 0, confirmed: 0, need: "normal", hostile: false, reopened: [], wasFixed: null, environment: null,
    fixed: { at: "t", state: "A", overviewAt: "a" },
    points: pointsFor({ S2: false, S3: true, S4: true, S5: true, S7: false, S8: true,
      tests: true, trennung: true, ausschluss: false }, false, false),
  },
  readings: { effects: [], links: [], signals: [], guidance: [], packages: [], packageFiles: [], unreadablePackageFiles: [],
    notReadPackageFiles: [], tests: [], known: new Set(files.map((f) => f.path)) },
  relations: [], importsRead: true, overview: null, state: "A", now: new Map(files.map((f) => [f.path, f.sha256])),
  scoped: ["one.py", "two.py", "README.md"], guidance: ["README.md"], docs: { files: ["docs/manual.md"], out: [] },
};
const context = { current: emptyReview(), entries: [], input, basis: "working" };

describe("preparing review questions without a project or a client", () => {
  it("accounts for excerpts inside previous claims even when checking only documentation", () => {
    const overview = { L1: { aussage: "An earlier excerpt" } };
    const plan = prepareChecks(["DO1"], { ...context, input: { ...input, overview } }, material, undefined);
    expect(plan.questions[0]!.prompt).toContain("An earlier excerpt");
    expect(plan.questions[0]!.materials).toEqual(expect.arrayContaining(["claims", "docs", "source"]));
    const direct = prepareChecks(["MA1"], context, material, undefined);
    expect(direct.questions[0]!.materials).not.toContain("claims");
  });

  it("classifies exactly the selected environment text for each group and the whole check", () => {
    const requirement = { ...input.classification.points[0]!, id: "EN4", source: "zielumgebung" as const, text: "Operator-only wording", applies: true };
    const classification = { ...input.classification, points: [...input.classification.points, requirement,
      { ...requirement, id: "EN5", text: "Omitted wording" }] };
    const one = checkCosts(input, material, limits).ask.one;
    const division = material.code.map(({ entry }) => ({ name: entry.path, files: [entry.path], fits: true, lines: 1, one }));
    for (const groups of [null, division]) {
      const ctx = { ...context, input: { ...input, classification, division: groups } };
      const checks = prepareChecks(["MA1", "EN4"], ctx, material, undefined);
      expect(checks.questions).toHaveLength(groups ? 2 : 1);
      expect(checks.environment).toEqual([{ path: "EN4", text: requirement.text }]);
      for (const question of checks.questions) {
        expect(question.materials).toContain("environment");
        expect(question.prompt).toContain(requirement.text);
        expect(question.prompt).not.toContain("Omitted wording");
      }
      const ordinary = prepareChecks(["MA1"], ctx, material, undefined);
      expect(ordinary.environment).toEqual([]);
      for (const question of ordinary.questions) expect(question.materials).not.toContain("environment");
    }
  });

  it("uses the preview estimates for the corresponding whole and documentation calls", async () => {
    const { ask, docsAsk } = checkCosts(input, material, limits);
    const code = prepareChecks(["MA1"], context, material, undefined);
    const docs = prepareChecks(["DO1"], context, material, undefined);
    expect(code.estimate).toEqual(ask.one);
    expect(docs.estimate).toEqual(docsAsk.one);
    expect(code.sent).toEqual([...material.guidance, ...material.code]);
    expect(code.questions[0]!.prompt).not.toContain("Anleitung zum Abgleich");
    expect(docs.sent).toEqual(material.docs);
    expect(docs.questions[0]!.prompt).toContain("Anleitung zum Abgleich");
    expect(docs.questions[0]!.prompt).not.toMatch(/first_code|second_code|Vorgabe zum Abgleich|Hinweis zur Auswahl/);
    const division = await checkDivision(material.code.map((f) => f.entry), sharedBytes(material.guidance, material.guidanceNote),
      0, "claude", limits, async () => { throw new Error("a fitting question needs no triage plan"); });
    expect(division).toBeNull();
  });

  it("keeps other groups out of the prompt and refuses a missing member before any call", () => {
    const one = checkCosts(input, material, limits).ask.one;
    const division = material.code.map(({ entry }) => ({ name: entry.path, files: [entry.path], fits: true, lines: 1, one }));
    const grouped = { ...context, input: { ...input, division } };
    const plan = prepareChecks(["MA1"], grouped, material, ["one.py", "one.py"]);
    expect(plan.questions).toHaveLength(1);
    expect(plan.sent).toEqual([material.guidance[0], material.code[0]]);
    expect(plan.questions[0]!.prompt).toContain("two.py");
    expect(plan.questions[0]!.prompt).not.toContain("second_code");
    expect(() => prepareChecks(["MA1"], grouped, { ...material, code: material.code.slice(0, 1) }, undefined)).toThrow();
  });
});
