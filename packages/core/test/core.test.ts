import { describe, expect, it } from "vitest";
import {
  anchorSections, checkLocation, componentCoverage, defaultScope, effectsOf, estimateExplain, estimateOverview, explainPrompt, fits,
  inScope, isEmptyOverview, kindOf, isExplanation, missingOverviewKeys, overviewPrompt, OVERVIEW_QUESTIONS, parseAnswer, reachedLimits, relationsOf, scopedFiles, secretsIn, textsOf, unexplainedRanges,
  type FileEntry, CLAUDE_MODELS, limitsOf,
} from "../src/index.js";

const file = (path: string, kind: FileEntry["kind"] = "code", ext = ".py"): FileEntry =>
  ({ path, bytes: 100, lines: 10, sha256: "x", ext, language: "python", kind });

describe("scope", () => {
  const files = [file("pkg/a.py"), file("vorlagen/x.c", "code", ".c"), file("data/t.dbf", "binary", ".dbf"),
    file("README.md", "guidance", ".md"), file("ref/p.prg", "code", ".prg"), file("node_modules/m/i.js", "code", ".js")];

  it("never lets a binary file through, whatever the scope says", () => {
    expect(inScope(files[2]!, { excludedDirs: [], extensions: [".dbf"] })).toBe(false);
  });
  it("keeps an excluded directory out, including its guidance-like and code files", () => {
    const scope = { excludedDirs: ["vorlagen"], extensions: [".c", ".py"] };
    expect(scopedFiles(files, scope).map((f) => f.path)).toEqual(["pkg/a.py", "README.md"]);
  });
  it("counts only the Markdown files in the root that steer an agent as guidance, no package files (decision 78)", () => {
    expect(["README.md", "AGENTS.md", "CLAUDE.md", "SPEC.md", "STATUS.md"].map((p) => kindOf(p, true))).toEqual(Array(5).fill("guidance"));
    expect([kindOf("pyproject.toml", true), kindOf("package.json", true), kindOf("docs/AGENTS.md", true)]).toEqual(["text", "text", "text"]);
  });
  it("leaves unknown source extensions off by default and excludes dependency folders", () => {
    const scope = defaultScope(files);
    expect(scope.extensions).not.toContain(".prg");
    expect(scope.excludedDirs).toContain("node_modules");
  });
});

describe("estimate", () => {
  const opus = limitsOf({ provider: "claude", model: "claude-opus-5-5", effort: null }, CLAUDE_MODELS);
  it("reproduces the measured overview call within ten percent", () => {
    // 2026-11-27: 762.619 bytes of numbered code, 107.841 bytes of other text, 370.398 tokens.
    const estimate = estimateOverview(762619 - 6 * 16376, 16376, 107841);
    expect(Math.abs(estimate.inputTokens - 370398) / 370398).toBeLessThan(0.1);
  });
  it("refuses a file whose explanation would exceed the output limit", () => {
    expect(fits(estimateExplain(72927, 1630, 4700), opus)).toBe("output_too_large");
    expect(fits(estimateExplain(9865, 249, 4700), opus)).toBe("fits");
  });
  it("refuses an overview that cannot fit into one call", () => {
    expect(fits(estimateOverview(3_000_000, 60_000, 100_000), opus)).toBe("input_too_large");
  });
});

describe("facts", () => {
  const known = new Set(["pkg/a.py", "pkg/b.py", "pkg/sub/__init__.py", "ui/x.ts", "ui/y.ts"]);
  it("resolves relative and absolute Python imports to project files only", () => {
    const text = "import os\nfrom .b import thing\nfrom pkg import sub\nimport json, pkg.b\n";
    expect(relationsOf("pkg/a.py", "python", text, known).map((r) => `${r.line}:${r.to}`))
      .toEqual(["2:pkg/b.py", "3:pkg/sub/__init__.py", "4:pkg/b.py"]);
  });
  it("maps an ESM import of ./y.js to the file y.ts", () => {
    expect(relationsOf("ui/x.ts", "typescript", 'import { a } from "./y.js";\nimport z from "zlib";', known)[0]?.to).toBe("ui/y.ts");
  });
  it("distinguishes unresolved script imports from relative files and explicit Node built-ins", () => {
    const missing: number[] = [];
    const text = 'import "./y.js";\nimport "node:fs";\nimport "./absent.js";\nconst a = require ("@/a");\nimport "pkg";';
    const edges = relationsOf("ui/x.ts", "typescript", text, known, (line) => missing.push(line));
    expect(edges.map((r) => r.to)).toEqual(["ui/y.ts"]);
    expect(missing).toEqual([3, 4, 5]);
  });
  it("marks effect sites by kind and skips comment lines", () => {
    const hits = effectsOf("a.py", "# open('x')\nwith open(p) as f:\n    subprocess.run(cmd)\nvalue.reopen()\n");
    expect(hits.map((h) => `${h.line}:${h.kind}`)).toEqual(["2:Dateien", "3:Programme"]);
  });
  it("reports a secret by pattern name and place, without the secret", () => {
    const hits = secretsIn("c.py", 'x = 1\npassword = "hunter2hunter2"\n');
    expect(hits).toEqual([{ file: "c.py", line: 2, pattern: "assigned secret" }]);
  });

  it("finds a secret a model's answer quotes, at any depth", () => {
    const answer = { L1: { aussage: "x" }, L2: [{ fundstellen: [{ zitat: 'password = "hunter2hunter2"' }] }], L8: null };
    expect(secretsIn("answer", textsOf(answer)).map((h) => h.pattern)).toEqual(["assigned secret"]);
    expect(secretsIn("answer", textsOf({ L1: "nichts", n: 3 }))).toEqual([]);
  });
});

describe("prompts", () => {
  const entry = file("pkg/a.py");
  it("asks all eight questions and shows only the files given", () => {
    const prompt = overviewPrompt({ state: "Commit abc", allFiles: [entry, file("vorlagen/x.c")], guidance: [],
      code: [{ entry, text: "x = 1\n" }], relations: [], effects: [] });
    for (const [, question] of OVERVIEW_QUESTIONS) expect(prompt).toContain(question);
    expect(prompt).toContain("=== pkg/a.py ===\n   1| x = 1");
    expect(prompt).not.toContain("=== vorlagen/x.c ===");
  });
  it("numbers the file so that cited lines can be checked", () => {
    const prompt = explainPrompt({ state: "Commit abc", file: { entry, text: "a\nb\n" }, uses: [], usedBy: ["pkg/b.py"], effects: [], claims: [] });
    expect(prompt).toContain("   2| b");
    expect(prompt.indexOf("# Datei pkg/a.py")).toBeLessThan(prompt.indexOf("# Antwortform"));
  });
});

describe("answers", () => {
  const texts = new Map([["a.py", "def f():\n    return 1\n\n\n\n\n\n\nx = 2\n"]]);
  it("tells an exact quote from a shifted, a misplaced and an invented one", () => {
    expect(checkLocation(texts, { datei: "a.py", zeilen: "1", zitat: "def f():" })).toBe("ok");
    expect(checkLocation(texts, { datei: "a.py", zeilen: "4", zitat: "return 1" })).toBe("quote_within_5_lines");
    expect(checkLocation(texts, { datei: "a.py", zeilen: "9", zitat: "def f():" })).toBe("quote_elsewhere_in_file");
    expect(checkLocation(texts, { datei: "a.py", zeilen: "1", zitat: "import os" })).toBe("quote_not_found");
  });
  it("rejects a file that was not in the prompt and lines beyond the end", () => {
    expect(checkLocation(texts, { datei: "../secret", zeilen: "1", zitat: "x" })).toBe("bad_file");
    expect(checkLocation(texts, { datei: "a.py", zeilen: "40", zitat: "x" })).toBe("bad_lines");
  });
  it("drops an explanation without anchor and moves one that is slightly off", () => {
    const result = anchorSections(texts.get("a.py")!, [
      { zeilen: "1-2", zitat: "def f():", ebene: 1, art: "erklaerung", titel: "f", erklaerung: "…" },
      { zeilen: "8", zitat: "x = 2", ebene: 2, art: "hinsehen", titel: "x", erklaerung: "…" },
      { zeilen: "2", zitat: "does not exist", titel: "ghost", erklaerung: "…" },
      { zeilen: "nonsense", zitat: "x = 2" },
    ]);
    expect(result.sections.map((s) => [s.first, s.title, s.look])).toEqual([[1, "f", false], [9, "x", true]]);
    expect([result.moved, result.dropped]).toEqual([1, 2]);
  });
  it("names what is missing in an overview and strips a code fence", () => {
    expect(missingOverviewKeys({ L1: {}, L2: [] })).toContain("L8");
    expect(parseAnswer('```json\n{"a": 1}\n```')).toEqual({ a: 1 });
  });
});

describe("an answer is held to what it should contain", () => {
  const whole = {
    L1: { aussage: "x" }, L2: [], L3: [], L4: { aussage: "x" }, L5: [{ komponente: "K", dateien: ["a.py", "a.py", "x.py"] }], L6: [],
    L7: { beziehungen: [], wege: [] }, L8: [], sicherheit: { stufe: "hoch" }, nicht_gesehen: [],
  };

  it("does not take a key without content for an answer", () => {
    expect(missingOverviewKeys(whole)).toEqual([]);
    expect(missingOverviewKeys({ ...whole, L1: null, L4: { aussage: " " }, L7: [], L8: "viel" })).toEqual(["L1", "L4", "L7", "L8"]);
  });

  it("recognises an answer that says nothing", () => {
    expect([{}, null, [], "Text", { L1: null, L2: [], L5: [] }].map(isEmptyOverview)).toEqual([true, true, true, true, true]);
    expect(isEmptyOverview({ L1: { aussage: "x" } })).toBe(false);
  });

  it("refuses a cut answer instead of completing it", () => {
    expect(() => parseAnswer(JSON.stringify(whole).slice(0, -5))).toThrow(/wird verworfen/);
  });

  it("finds files without component, in several and never shown", () => {
    expect(componentCoverage(whole, ["a.py", "b.py"])).toEqual({ unassigned: ["b.py"], twice: ["a.py"], unknown: ["x.py"] });
    expect(componentCoverage({ L5: "unsinn" }, ["b.py"]).unassigned).toEqual(["b.py"]);
  });

  it("says when a list is as long as the form allows", () => {
    expect(reachedLimits(whole)).toEqual([]);
    expect(reachedLimits({ ...whole, L8: Array(40).fill({}), L7: { beziehungen: Array(99).fill({}), wege: Array(12).fill({}) } })).toEqual(["L7", "L8"]);
  });

  it("names the lines no explanation covers, and no blank ones", () => {
    const at = (first: number, last: number) => ({ first, last, level: 1 as const, look: false, title: "", text: "" });
    const text = "a\n\nb\nc\nd\n\ne\n";
    expect(unexplainedRanges(text, [])).toEqual([[1, 7]]);
    expect(unexplainedRanges(text, [at(3, 4)])).toEqual([[1, 1], [5, 7]]);
    expect(unexplainedRanges(text, [at(1, 7)])).toEqual([]);
  });

  it("does not count an explanation that cannot be anchored", () => {
    const answer = (zitat: string, text = "x") => ({ datei: { zweck: "z" }, abschnitte: [{ zeilen: "1", zitat, erklaerung: text }] });
    expect(isExplanation("class A", answer("class"))).toBe(true);
    expect([answer("fehlt"), answer("class", " "), { datei: {} }, {}, null].map((a) => isExplanation("class A", a))).toEqual([false, false, false, false, false]);
  });
});

describe("the prompts ask for what is there, not for a number", () => {
  const overview = overviewPrompt({ state: "s", allFiles: [], guidance: [], code: [], relations: [], effects: [] });
  const explain = explainPrompt({ state: "s", file: { entry: file("a.py"), text: "x" }, uses: [], usedBy: [], effects: [], claims: [] });

  it("demands no minimum of entries, locations or marks", () => {
    for (const prompt of [overview, explain]) {
      expect(prompt).not.toMatch(/(mindestens|eine bis drei|drei bis sechs) (?:\w+ )?(Einträge|Fundstellen|Dinge|Befunde)|sparsam/);
    }
  });

  it("wants to be told what a limit cut off", () => {
    expect(overview).toContain("Lässt du wegen einer Höchstzahl etwas weg");
  });
});
