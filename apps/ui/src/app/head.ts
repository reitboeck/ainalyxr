import type { Summary } from "./api.js";

/** ainalyxr's version, the same as in package.json (a test holds them together). */
export const VERSION = "0.1.0-alpha.1";

/**
 * The name an open project goes by in the top bar and the window title: the last folder of its
 * root, on Windows paths too. The whole path stands in the title of that name.
 */
export function projectLeaf(root: string): string {
  const trimmed = root.replace(/[\\/]+$/, "");
  const leaf = trimmed.slice(Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\")) + 1);
  return leaf || root;
}

/** The window title: the project first, so that several windows or tabs stay apart. */
export const windowTitle = (root: string | null): string => (root ? `${projectLeaf(root)} – ainalyxr` : "ainalyxr");

/** The report is offered from the overview on; before it there is little more in it than what was read (decision 76). */
export const reportReady = (s: Pick<Summary, "overview">): boolean => s.overview.present;
