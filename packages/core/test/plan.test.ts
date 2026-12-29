import { describe, expect, it } from "vitest";
import {
  CLAUDE_MODELS, limitsOf, inScope, partBudget, partFits, ROOT_DIR, UNKNOWN_LIMITS, planParts, PART_INPUT_BUDGET, readTriage, readTriageAnswer, relationsOf, scopeFromTriage, dirExcluded, planGaps, synthesisPrompt, triagePrompt, type FileEntry,
} from "../src/index.js";

describe("plan of approach", () => {
  const sized = (path: string, bytes: number): FileEntry =>
    ({ path, bytes, lines: Math.round(bytes / 40), sha256: "x", ext: ".java", language: "java", kind: "code" });
  const files = [sized("backend/main/a/A.java", 1000), sized("backend/main/b/B.java", 1000), sized("backend/test/T.java", 1000), sized("tools/X.java", 1000)];

  it("puts every file into exactly one part; the deeper path wins; what the plan forgot is shown as a rest", () => {
    const parts = planParts(files, [{ name: "Kern", paths: ["backend"], content: "" }, { name: "Tests", paths: ["backend/test"], content: "" }], 1000, limitsOf({ provider: "claude", model: "claude-opus-5-5", effort: null }, CLAUDE_MODELS));
    expect(parts.map((p) => [p.name, p.files.map((f) => f.path)])).toEqual([
      ["Kern", ["backend/main/a/A.java", "backend/main/b/B.java"]], ["Tests", ["backend/test/T.java"]], ["Übrige Dateien", ["tools/X.java"]]]);
    expect(parts.flatMap((p) => p.files).length).toBe(files.length);
  });

  it("understands the name it gave the root: the files directly in it, not the folders below", () => {
    const files = [sized("make.java", 10), sized("pkg/A.java", 10), sized("tests/T.java", 10), sized("tools/X.java", 10)];
    // The answer of a model that took the root's name from the list of folders it was shown.
    const triage = readTriage({ teile: [{ name: "Alles", pfade: ["pkg", "tests", "(Wurzel)"], inhalt: "" }] });
    const parts = planParts(files, triage.parts, 0, UNKNOWN_LIMITS);
    expect(parts.map((p) => [p.name, p.files.map((f) => f.path), p.note])).toEqual([
      ["Alles", ["make.java", "pkg/A.java", "tests/T.java"], null],
      // A folder no part names is still shown as forgotten; the root's name does not swallow it.
      ["Übrige Dateien", ["tools/X.java"], "vom Plan nicht zugeordnet"]]);
    expect(triagePrompt({ state: "", dirs: [{ path: "", files: 4, bytes: 40, lines: 4, extensions: ".java 4" }], files: [], filesCutOff: false,
      guidance: [], relations: [], partBudgetBytes: 1, dirsCutOff: 0, relationsCutOff: 0 }))
      .toContain(`"${ROOT_DIR}" steht als "pfad" und in "pfade" nur für die Dateien, die direkt im Wurzelverzeichnis liegen`);
  });

  it("keeps the root's own files out when the plan says so, but never the guidance", () => {
    const triage = readTriage({ bereiche: [{ pfad: "(Wurzel)", art: "Konfiguration", senden: false }, { pfad: "pkg", art: "eigener Code", senden: true }], endungen: [".java"] });
    const scope = scopeFromTriage(triage, new Set([".java"]));
    expect(scope).toEqual({ excludedDirs: [ROOT_DIR], extensions: [".java"] });
    const guidance: FileEntry = { path: "README.md", bytes: 10, lines: 1, sha256: "x", ext: ".md", language: "markdown", kind: "guidance" };
    expect([sized("make.java", 10), sized("pkg/A.java", 10), guidance].map((f) => inScope(f, scope))).toEqual([false, true, true]);
    // A real folder of that name is still excluded by its path.
    expect(inScope(sized("(Wurzel)/A.java", 10), scope)).toBe(false);
  });

  it("takes an area to be sent back in below one not to be sent: the deeper area decides (section 54)", () => {
    // The plan of a reference project: "backend" and "frontend" not sent, the code below them sent.
    const triage = readTriage({
      bereiche: [{ pfad: "backend", art: "Build", senden: false }, { pfad: "backend/src/main/java", art: "eigener Code", senden: true },
        { pfad: "backend/src/main/resources", art: "Konfiguration", senden: false }, { pfad: "frontend", art: "Build", senden: false },
        { pfad: "frontend/src", art: "eigener Code", senden: true }, { pfad: "(Wurzel)", art: "Konfiguration", senden: false }],
      endungen: [".java", ".ts"],
    });
    const scope = scopeFromTriage(triage, new Set([".java", ".ts"]));
    expect(scope.includedDirs).toEqual(["backend/src/main/java", "frontend/src"]);
    const ts = (path: string): FileEntry => ({ ...sized(path, 10), ext: ".ts", language: "typescript" });
    expect([sized("backend/src/main/java/a/A.java", 10), sized("backend/Build.java", 10), sized("backend/src/main/resources/R.java", 10),
      ts("frontend/src/app/x.ts"), ts("frontend/vite.config.ts"), sized("Make.java", 10)].map((f) => inScope(f, scope)))
      .toEqual([true, false, false, true, false, false]);
    // Deeper out below a deeper in: out again.
    expect(dirExcluded("a/b/c/X.java", { excludedDirs: ["a", "a/b/c"], includedDirs: ["a/b"], extensions: [] })).toBe(true);
    expect(dirExcluded("a/b/X.java", { excludedDirs: ["a", "a/b/c"], includedDirs: ["a/b"], extensions: [] })).toBe(false);
    // A folder named both ways stays out, and a path no named folder holds is not out by its folders.
    expect(scopeFromTriage(readTriage({ bereiche: [{ pfad: "x", senden: false }, { pfad: "x", senden: true }], endungen: [] }), new Set()))
      .toEqual({ excludedDirs: ["x"], extensions: [] });
    expect(dirExcluded("x/A.java", { excludedDirs: ["x"], includedDirs: ["x"], extensions: [] })).toBe(true);
    expect(dirExcluded("y/A.java", { excludedDirs: ["x"], includedDirs: [], extensions: [] })).toBe(false);
  });

  it("names per planned area what the scope leaves out of what the plan wanted sent (section 54)", () => {
    const triage = readTriage({
      bereiche: [{ pfad: "backend", senden: false }, { pfad: "backend/src/main/java", senden: true }, { pfad: "scripts", senden: true }],
      endungen: [".java"],
    });
    const files = [sized("backend/src/main/java/A.java", 10), sized("backend/src/main/java/b/B.java", 10), sized("backend/Build.java", 10),
      sized("scripts/S.java", 10), { ...sized("backend/src/main/java/logo.png", 10), kind: "binary" as const, ext: ".png" }];
    // The scope as the old rule made it: the whole of "backend" out, nothing taken back.
    const narrowed = { excludedDirs: ["backend"], extensions: [".java"] };
    expect(planGaps(files, triage, narrowed)).toEqual([{ path: "backend/src/main/java", files: 2 }]);
    expect(planGaps(files, triage, scopeFromTriage(triage, new Set([".java"])))).toEqual([]);
    // A planned extension the user switched off counts too; the planned "out" never does.
    expect(planGaps(files, triage, { excludedDirs: ["backend"], includedDirs: ["backend/src/main/java"], extensions: [] }))
      .toEqual([{ path: "backend/src/main/java", files: 2 }, { path: "scripts", files: 1 }]);
  });

  it("keeps parts of one name apart, because results are stored by name", () => {
    const files = [sized("a/X.java", 10), sized("b/X.java", 10), sized("c/X.java", 10), sized("d/X.java", 10)];
    const part = (name: string, path: string) => ({ name, paths: [path], content: "" });
    const parts = planParts(files, [part("Tests", "a"), part("Tests", "b"), part("Tests · 2", "c"), part("Übrige Dateien", "e")], 0, UNKNOWN_LIMITS);
    expect(new Set(parts.map((p) => p.name)).size).toBe(parts.length);
    expect(parts.flatMap((p) => p.files.map((f) => f.path))).toEqual(files.map((f) => f.path));
  });

  it("cuts a part the model made too large, whatever the proposal says", () => {
    const big = Array.from({ length: 6 }, (_, i) => sized(`src/p${i}/Big.java`, 400_000));
    const parts = planParts(big, [{ name: "Alles", paths: ["src"], content: "" }], 1000, limitsOf({ provider: "claude", model: "claude-opus-5-5", effort: null }, CLAUDE_MODELS));
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((p) => p.inputTokens <= PART_INPUT_BUDGET && p.note !== null)).toBe(true);
    expect(parts.flatMap((p) => p.files.map((f) => f.path))).toEqual(big.map((f) => f.path));
  });

  it("cuts smaller for a model with a smaller context, and every part fits into it", () => {
    const big = Array.from({ length: 6 }, (_, i) => sized(`src/p${i}/Big.java`, 200_000));
    const parts = planParts(big, [{ name: "Alles", paths: ["src"], content: "" }], 1000, UNKNOWN_LIMITS);
    expect(partBudget(UNKNOWN_LIMITS)).toBeLessThan(partBudget(limitsOf({ provider: "claude", model: "claude-opus-5-5", effort: null }, CLAUDE_MODELS)));
    expect(parts.every((p) => partFits(p, UNKNOWN_LIMITS))).toBe(true);
    expect(parts.flatMap((p) => p.files).length).toBe(6);
  });

  it("requires a complete new answer and never interprets a malformed send decision as an exclusion", () => {
    const area = { pfad: "src", art: "eigener Code", senden: true, grund: "Quellen" };
    const part = { name: "Kern", pfade: ["src"], inhalt: "Kern" };
    const answer = { projekt: "Test", bereiche: [area], teile: [part], endungen: [".java"], hinweise: [], nicht_gesehen: ["Code"] };
    expect(readTriageAnswer(answer).unseen).toEqual(["Code"]);
    for (const bad of [
      { projekt: "" }, { bereiche: [area, { ...area, senden: "ja" }] }, { bereiche: [{ ...area, art: "andere" }] },
      { teile: [part, { ...part, pfade: [null] }] }, { endungen: [".java", 0] }, { hinweise: {} }, { nicht_gesehen: undefined },
    ]) expect(() => readTriageAnswer({ ...answer, ...bad })).toThrow();
  });

  it("reads a malformed answer without guessing and never lets it widen the scope to unknown files", () => {
    const triage = readTriage({
      bereiche: [{ pfad: "vorlagen/", art: "Fremdmaterial", senden: false }, { art: "x" }, "unsinn"],
      endungen: [".java", ".EXE", "kein-punkt", 7],
      teile: [{ name: "A", pfade: ["./src/"] }, { pfade: ["x"] }],
    });
    expect(triage.areas).toEqual([{ path: "vorlagen", kind: "Fremdmaterial", send: false, reason: "" }]);
    expect(triage.parts).toEqual([{ name: "A", content: "", paths: ["src"] }]);
    expect(scopeFromTriage(triage, new Set([".java", ".ts"]))).toEqual({ excludedDirs: ["vorlagen"], extensions: [".java"] });
  });

  it("shows the model structure and selected text, and tells the summarising call to invent no locations", () => {
    const prompt = triagePrompt({
      state: "Commit abc", dirs: [{ path: "src", files: 2, bytes: 10, lines: 3, extensions: ".java 2" }],
      files: ["src/A.java (3)"], filesCutOff: false, guidance: [{ path: "README.md", text: "Hallo" }],
      relations: ["src -> lib: 4"], partBudgetBytes: 900000, dirsCutOff: 7, relationsCutOff: 0,
    });
    expect(prompt).toContain("Hallo");
    expect(prompt).toContain("7 weitere Ordner nicht aufgeführt");
    expect(prompt).not.toContain("weitere nicht aufgeführt");
    expect(prompt).toContain("- src: 2 Dateien, 10 Bytes, 3 Zeilen; .java 2");
    expect(prompt).toContain("src -> lib: 4");
    // Recognised tools are not listed as part of the project; the prompt says that they exist.
    expect(prompt).not.toContain("Erkannte Analysewerkzeuge");
    const withTool = triagePrompt({
      state: "", dirs: [], files: [], filesCutOff: false, guidance: [], relations: [], partBudgetBytes: 1, dirsCutOff: 0, relationsCutOff: 0,
      tools: ["daten/ghidra_1: Ghidra, installiert, 5304 Dateien"],
    });
    expect(withTool).toContain("# Erkannte Analysewerkzeuge");
    expect(withTool).toContain("- daten/ghidra_1: Ghidra, installiert, 5304 Dateien");
    expect(withTool).toContain("gehen an kein Modell");
    const summary = synthesisPrompt([{ name: "Kern", answer: { L1: {} } }]);
    expect(summary).toContain("Du bildest keine neuen");
    expect(summary).toContain("Jede Datei, die eine Teilbeschreibung einer Komponente zuordnet");
  });

  it("resolves a Java import to the file with that package path", () => {
    const known = new Set(["backend/src/main/java/de/x/Service.java", "backend/src/main/java/de/x/util/Text.java"]);
    const relations = relationsOf("backend/src/main/java/de/x/Service.java", "java",
      "package de.x;\nimport de.x.util.Text;\nimport static de.x.util.Text.trim;\nimport java.util.List;\n", known);
    expect(relations.map((r) => `${r.line}:${r.to}`)).toEqual([
      "2:backend/src/main/java/de/x/util/Text.java", "3:backend/src/main/java/de/x/util/Text.java"]);
  });
});
