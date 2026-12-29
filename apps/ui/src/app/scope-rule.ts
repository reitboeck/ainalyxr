import { ROOT_DIR } from "./api.js";

/**
 * The folder rule of the scope as the page needs it (decision 54), the same as the
 * core's `dirExcluded`: of all folders named as excluded or as taken back in that hold a folder,
 * the deepest decides; at the same depth "excluded" stays. The page does not import the core, so
 * the rule is repeated here and a test keeps both in step.
 */
export interface DirScope { readonly excludedDirs: readonly string[]; readonly includedDirs?: readonly string[] }

const depth = (dir: string): number => (dir === ROOT_DIR ? 0 : dir.split("/").length);
/** Whether a named folder holds the folder `dir`; the root marker holds only itself. */
const holds = (named: string, dir: string): boolean => named === dir || (named !== ROOT_DIR && dir !== ROOT_DIR && dir.startsWith(named + "/"));

/** Whether a folder's own files are out of scope by the folder rule. */
export function dirOut(dir: string, scope: DirScope): boolean {
  let deepest = -1;
  let out = false;
  for (const [dirs, value] of [[scope.excludedDirs, true], [scope.includedDirs ?? [], false]] as const) {
    for (const named of dirs) {
      if (holds(named, dir) && depth(named) > deepest) { deepest = depth(named); out = value; }
    }
  }
  return out;
}

/**
 * A folder's tick changed. The folder's own line is taken away and set again only where the
 * folders above would decide otherwise, so a tick never leaves a line that says nothing. Folders
 * named below keep their own lines: the deeper one decides.
 */
export function withDir(scope: DirScope, dir: string, on: boolean): { excludedDirs: string[]; includedDirs: string[] } {
  const excludedDirs = scope.excludedDirs.filter((d) => d !== dir);
  const includedDirs = (scope.includedDirs ?? []).filter((d) => d !== dir);
  const outByAbove = dirOut(dir, { excludedDirs, includedDirs });
  if (on && outByAbove) includedDirs.push(dir);
  if (!on && !outByAbove) excludedDirs.push(dir);
  return { excludedDirs, includedDirs };
}
