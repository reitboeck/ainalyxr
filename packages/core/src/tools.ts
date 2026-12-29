import { T } from "./i18n.js";
import { inDir } from "./scope.js";

/**
 * Analysis tools that lie in a reviewed directory: a project that rebuilds existing software
 * often carries the tools it was analysed with, and what they left behind. That is not the
 * product. It is recognised here by fixed marks, without AI, so that it can be kept out of
 * the review and still be named.
 *
 * Only what has a mark that cannot be mistaken is recognised: a list of names, not a
 * judgement. Finding nothing never means that no tool lies there; results of an analysis,
 * decompiled code among the product's files and the original software have no such mark.
 */
export interface ToolFind {
  /** What it is, as shown to the user. */
  readonly what: string;
  /** The files it was recognised by, so that the user can check the claim. */
  readonly mark: string;
  /** Folders, or single files, that belong to it; relative to the root, no trailing slash. */
  readonly paths: readonly string[];
}

/** The tools this list knows; shown where nothing was found, so that the limit is said. */
export const KNOWN_TOOLS = ["Ghidra", "REA"] as const;

const REA_PACKAGE = "rea-agents";

const dirOf = (path: string) => (path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "");
const baseOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

function manifest(text: string | null): { name: string; dependencies: string[] } | null {
  if (text === null) return null;
  try {
    const json = JSON.parse(text) as unknown;
    if (typeof json !== "object" || json === null) return null;
    const j = json as Record<string, unknown>;
    const names = (value: unknown) => (typeof value === "object" && value !== null ? Object.keys(value) : []);
    return { name: typeof j["name"] === "string" ? j["name"] : "", dependencies: [...names(j["dependencies"]), ...names(j["devDependencies"])] };
  } catch {
    return null;
  }
}

/**
 * `paths` are all files ainalyxr lists of the project; `textOf` gives a file's text if it was
 * read. The project's own root is never a find: a directory that is the tool itself is the
 * product under review.
 */
export function toolFinds(paths: readonly string[], textOf: (path: string) => string | null): ToolFind[] {
  const files = new Set(paths);
  const dirs = new Set<string>();
  for (const path of paths) for (let dir = dirOf(path); dir !== "" && !dirs.has(dir); dir = dirOf(dir)) dirs.add(dir);

  const finds: ToolFind[] = [];
  const t = T().misc.tools;
  for (const path of paths) {
    const dir = dirOf(path);
    const name = baseOf(path);
    if (name === "ghidraRun" && dir !== "" && files.has(`${dir}/Ghidra/application.properties`)) {
      finds.push({ what: t.ghidraInstalled, mark: t.ghidraInstalledMark, paths: [dir] });
    } else if (name.endsWith(".gpr") && dirs.has(`${path.slice(0, -4)}.rep`)) {
      finds.push({ what: t.ghidraProject, mark: t.ghidraProjectMark(name, `${name.slice(0, -4)}.rep`), paths: [path, `${path.slice(0, -4)}.rep`] });
    } else if (name === "package.json" && dir !== "") {
      const own = manifest(textOf(path));
      if (own?.name === REA_PACKAGE) {
        const installed = baseOf(dir) === REA_PACKAGE && baseOf(dirOf(dir)) === "node_modules";
        finds.push(installed
          ? { what: t.reaInstalled, mark: `node_modules/${REA_PACKAGE}/package.json`, paths: [dir] }
          : { what: t.reaSource, mark: t.reaSourceMark(REA_PACKAGE), paths: [dir] });
      } else if (own?.dependencies.length === 1 && own.dependencies[0] === REA_PACKAGE) {
        // A folder that installs nothing but REA belongs to it as a whole, with everything REA
        // pulled in. This holds whether or not its node_modules was read.
        finds.push({ what: t.reaInstalled, mark: t.reaOnlyMark(REA_PACKAGE), paths: [dir] });
      }
    }
  }
  // What lies inside another find is part of it and not named a second time.
  const outer = finds.filter((find) => !finds.some((other) => other !== find && find.paths.every((p) => other.paths.some((o) => p !== o && inDir(p, o)))));
  return outer.sort((a, b) => (a.paths[0] ?? "").localeCompare(b.paths[0] ?? ""));
}

/** Whether a file belongs to a find. */
export function inTool(path: string, find: ToolFind): boolean {
  return find.paths.some((p) => inDir(path, p));
}

/**
 * A folder that is probably a foreign project inside the project (decision 74): only a hint.
 * It is never kept out by itself; the user decides with one click. A monorepo's own packages
 * carry the same marks, which is why it is a hint and not a find like a tool.
 */
export interface ForeignFind {
  /** The folder; relative to the root, no trailing slash. */
  readonly path: string;
  /** The files it was recognised by, so that the user can check the claim. */
  readonly mark: string;
}

const LICENCE = /^(licen[cs]e|copying)([.\-_].*)?$/i;

/**
 * Marks, at any depth below the root: a folder named `node_modules`; or a folder holding its
 * own licence file and its own package file side by side. Never the root, never inside a
 * recognised tool, and what lies inside another find is not named a second time.
 * `packageFiles` are the names of package files (PACKAGE_FILES).
 */
export function foreignFinds(paths: readonly string[], tools: readonly ToolFind[], packageFiles: readonly string[]): ForeignFind[] {
  const t = T().misc.tools;
  const byDir = new Map<string, string[]>();
  for (const path of paths) {
    const dir = dirOf(path);
    // Every folder above counts too: a node_modules may hold only folders.
    for (let up = dirOf(dir); up !== "" && !byDir.has(up); up = dirOf(up)) byDir.set(up, []);
    byDir.set(dir, [...(byDir.get(dir) ?? []), baseOf(path)]);
  }
  const finds: ForeignFind[] = [];
  for (const [dir, names] of byDir) {
    if (dir === "" || tools.some((tool) => tool.paths.some((p) => inDir(dir, p)))) continue;
    if (baseOf(dir) === "node_modules") { finds.push({ path: dir, mark: t.foreignModulesMark }); continue; }
    const licence = names.filter((n) => LICENCE.test(n)).sort()[0];
    const pkg = names.filter((n) => packageFiles.includes(n)).sort()[0];
    if (licence !== undefined && pkg !== undefined) finds.push({ path: dir, mark: t.foreignRootMark(licence, pkg) });
  }
  return finds.filter((find) => !finds.some((other) => other !== find && find.path !== other.path && inDir(find.path, other.path)))
    .sort((a, b) => a.path.localeCompare(b.path));
}
