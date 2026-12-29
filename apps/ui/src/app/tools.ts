import { dirLabel, type Summary } from "./api.js";
import { T } from "./i18n/index.js";

/** A recognised analysis tool as the service names it. */
export type ToolRow = Summary["tools"][number];

/** Where a tool stands now. What the user reads next to the tick. */
export function toolNote(tool: ToolRow): string {
  const t = T().progress;
  if (tool.out) return t.toolOut;
  if (tool.by !== null) return t.toolOutBy(dirLabel(tool.by));
  return tool.scoped === 0 ? t.toolNoneScoped : t.toolScoped(tool.scoped, tool.files);
}

const listed = (names: readonly string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${T().progress.and} ${names[names.length - 1]}`);

/** What the list is and what it is not: the limit of the search belongs next to its result. */
export function toolsHint(known: readonly string[], found: number): string {
  const t = T().progress;
  const limit = t.toolsLimit(listed(known));
  if (found === 0) return t.toolsNone(limit);
  return t.toolsFound(limit);
}

/** The line in the file list: what was kept out must not be missing unsaid. */
export function toolsLine(tools: readonly ToolRow[]): string | null {
  const total = tools.length;
  if (total === 0) return null;
  const out = tools.filter((tool) => tool.out || tool.by !== null).length;
  const t = T().progress;
  const state = out === total ? t.toolsAllOut(total)
    : out === 0 ? t.toolsNoneOut
    : t.toolsSomeOut(out, total - out);
  return t.toolsLine(total, state);
}

/** The excluded folders after a tool was taken in or out. */
export function withTool(excluded: readonly string[], tool: ToolRow, included: boolean): string[] {
  const rest = excluded.filter((dir) => !tool.paths.includes(dir));
  return included ? rest : [...rest, ...tool.paths];
}

/**
 * The folders after a probably foreign project was excluded with one click (decision 74): the
 * folder is excluded, and folders taken back in at or below it no longer are.
 */
export function foreignOut(scope: { excludedDirs: readonly string[]; includedDirs?: readonly string[] }, path: string): { excludedDirs: string[]; includedDirs: string[] } {
  return {
    excludedDirs: [...new Set([...scope.excludedDirs, path])],
    includedDirs: (scope.includedDirs ?? []).filter((dir) => dir !== path && !dir.startsWith(`${path}/`)),
  };
}
