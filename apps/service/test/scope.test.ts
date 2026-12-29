import { describe, expect, it } from "vitest";
import { extensionOf, kindOf, languageOf, type FileEntry, type Scope } from "@ainalyxr/core";
import { inventoryScope, ProjectScope } from "../src/project-scope.js";
import { projectFacts } from "../src/project-facts.js";
import { ProjectTriage } from "../src/project-triage.js";
import type { StoredPlan } from "../src/model-results.js";

const texts = new Map([
  ["ZIEL.md", "# Ziel"],
  ["README.md", "# Anleitung"],
  ["src/main.ts", 'import { run } from "./nested/work";'],
  ["src/nested/work.ts", "export function run() { fetch(url) }"],
  ["src/package.json", '{"dependencies":{"outside":"1"}}'],
  ["docs/LESE.md", "# Anleitung"],
  ["docs/tool/package.json", '{"name":"rea-agents"}'],
  ["docs/tool/TOOL.md", "# Werkzeug"],
  ["docs/tool/tests/test.ts", "fetch(url)"],
]);
const files: FileEntry[] = [...texts].map(([path, text]) => ({
  path, ext: extensionOf(path), kind: kindOf(path, true), language: languageOf(path),
  bytes: Buffer.byteLength(text), lines: 1, sha256: path,
}));
function select(scope: Scope) {
  const inventory = inventoryScope(files, texts, scope);
  return new ProjectScope(files, texts, inventory.scope, inventory, {
    decided: true, files: ["ZIEL.md"], out: [{ path: "README.md", reason: "Anleitung" }], open: [],
  });
}

describe("the effective project scope", () => {
  it("uses the same selection for imports, code, tests and documentation while preserving their different rules", () => {
    const all = select({ extensions: [".ts", ".md"], excludedDirs: [] });
    expect(all.sources.map((f) => f.path)).toEqual(["src/main.ts", "src/nested/work.ts"]);
    expect(all.code.map((f) => f.path)).toEqual(["src/main.ts", "src/nested/work.ts", "docs/LESE.md"]);
    const facts = projectFacts(all);
    expect(facts.imports.get("src/main.ts")).toEqual(new Set(["src/nested/work.ts"]));
    expect(facts.readings.tests).toEqual([]);
    const narrowed = select({ extensions: [".ts"], excludedDirs: ["src", "docs"], includedDirs: ["src/nested"] });
    const next = projectFacts(narrowed);
    expect(next.importers.size).toBe(0);
    expect(next.readings.notReadPackageFiles).toContainEqual({ path: "src/package.json", why: "scope" });
    expect(narrowed.documentation({}).files).toEqual(["README.md", "docs/LESE.md"]);
    expect(narrowed.scoped.map((f) => f.path)).toEqual(["ZIEL.md", "src/nested/work.ts"]);
    expect(facts.imports.get("src/main.ts")?.size).toBe(1);
  });

  it("separates decisions from gaps even when the scope includes the excluded extension", () => {
    const selection = select({ extensions: [".md", ".ts"], excludedDirs: ["src"] });
    const plan: StoredPlan = {
      answer: { bereiche: ["(Wurzel)", "docs", "src"].map((pfad) => ({ pfad, senden: true })), endungen: [".md", ".ts"] },
      state: "state", run: { model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at: "2026-01-01T00:00:00Z" },
    };
    const summary = new ProjectTriage("root", selection, "state").summary(plan, "current");
    expect(summary.gaps).toEqual([{ path: "src", files: 2 }]);
    expect(summary.exclusions).toEqual([
      { path: "README.md", kind: "gd0", reason: "Anleitung" },
      { path: "docs/tool/TOOL.md", kind: "tool", reason: selection.toolsOut[0]!.what },
      { path: "docs/tool/tests/test.ts", kind: "tool", reason: selection.toolsOut[0]!.what },
    ]);
  });

  it("does not warn of a missing file already included as guidance by GD0", () => {
    const selection = select({ extensions: [".ts"], excludedDirs: [] });
    const plan: StoredPlan = {
      answer: { bereiche: [{ pfad: "(Wurzel)", senden: true }], endungen: [".md"] },
      state: "state", run: { model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at: "2026-01-01T00:00:00Z" },
    };
    expect(new ProjectTriage("root", selection, "state").summary(plan, "current").gaps).toEqual([]);
  });
});
