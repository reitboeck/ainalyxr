import {
  dirExcluded, effectsOf, guidanceHitsOf, isRootMarkdown, isTestPath, linksOf, PACKAGE_FILES,
  packagesOf, readsImports, relationsOf, signalsOf, testChecksOf,
  type Effect, type FileEntry, type Readings, type TestReading,
} from "@ainalyxr/core";
import type { ProjectScope } from "./project-scope.js";

/** Facts have no lifetime beyond their selection. Rebuild the indexes together on scope changes. */
export function projectFacts(selection: ProjectScope) {
  const { scoped, sources, texts, scope, files, guide, listed } = selection;
  const imports = new Map<string, Set<string>>();
  const importers = new Map<string, Set<string>>();
  const fileEffects = new Map<string, Effect[]>();
  const unresolvedImports: { file: string; line: number }[] = [];
  const known = new Set(scoped.map((f) => f.path));
  const relations = scoped.flatMap((f) => relationsOf(f.path, f.language, texts.get(f.path) ?? "", known,
    (line) => unresolvedImports.push({ file: f.path, line })));
  const effects = sources.flatMap((f) => effectsOf(f.path, texts.get(f.path) ?? ""));
  // A summary compares all comments. Index the neighbours once per change of scope.
  for (const { from, to } of relations) {
    imports.set(from, (imports.get(from) ?? new Set<string>()).add(to));
    importers.set(to, (importers.get(to) ?? new Set<string>()).add(from));
  }
  for (const e of effects) {
    const row = fileEffects.get(e.file) ?? [];
    row.push(e);
    fileEffects.set(e.file, row);
  }
  // Project files name packages whatever the scope says about their extension; an excluded folder stays out.
  const projectFiles = listed
    .filter((f) => texts.has(f.path) && PACKAGE_FILES.includes(f.path.split("/").pop() ?? "") && f.path.split("/").length <= 3 && (!f.path.includes("/") || !dirExcluded(f.path, scope)))
    .map((f) => ({ path: f.path, packages: packagesOf(f.path, texts.get(f.path) ?? "") }));
  // The project files left out above are named, so that "no third-party package" is not read as "none" (decision 74).
  const read = new Set(projectFiles.map((f) => f.path));
  const notReadPackageFiles = listed
    .filter((f) => PACKAGE_FILES.includes(f.path.split("/").pop() ?? "") && !read.has(f.path))
    .flatMap((f): { path: string; why: "scope" | "deep" }[] => f.path.includes("/") && dirExcluded(f.path, scope) ? [{ path: f.path, why: "scope" as const }]
      : f.path.split("/").length > 3 ? [{ path: f.path, why: "deep" as const }] : []);
  const readings: Readings = {
    effects,
    signals: sources.flatMap((f) => signalsOf(f.path, texts.get(f.path) ?? "")),
    links: sources.flatMap((f) => linksOf(f.path, texts.get(f.path) ?? "")),
    guidance: scoped.filter((f) => guide.has(f.path) && isRootMarkdown(f.path)).flatMap((f) => guidanceHitsOf(f.path, texts.get(f.path) ?? "")),
    packages: projectFiles.flatMap((f) => f.packages ?? []),
    packageFiles: projectFiles.filter((f) => f.packages !== null).map((f) => f.path),
    unreadablePackageFiles: projectFiles.filter((f) => f.packages === null).map((f) => f.path),
    notReadPackageFiles,
    // By path alone, so also where tests are not in scope: whether there are any does not depend on what is sent.
    tests: listed.filter((f) => f.kind === "code" && isTestPath(f.path)).map((f) => f.path),
    testReading: testReading(sources),
    known: new Set(files.map((f) => f.path)),
  };
  return { relations, effects, unresolvedImports, readings, imports, importers, fileEffects };

  /**
   * What ainalyxr reads about the tests without running them (decision 87): which test files go
   * along, how many tests and checks each opens by name list, and which source files tests import.
   */
  function testReading(code: readonly FileEntry[]): TestReading {
    const tests = code.filter((f) => isTestPath(f.path));
    const counts = tests.map((f) => ({ file: f.path, ...testChecksOf(texts.get(f.path) ?? "") })).filter((c) => c.tests > 0);
    const sources = code.filter((f) => !isTestPath(f.path));
    const testSet = new Set(tests.map((f) => f.path));
    const reachedSet = new Set(relations.filter((r) => testSet.has(r.from)).map((r) => r.to));
    const read = tests.length > 0 && tests.every((f) => readsImports(f.language));
    return { scoped: tests.map((f) => f.path), counts, reached: read ? { n: sources.filter((f) => reachedSet.has(f.path)).length, of: sources.length } : null };
  }
}
