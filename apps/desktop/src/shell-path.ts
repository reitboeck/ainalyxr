import { execFile } from "node:child_process";
import { realpath } from "node:fs/promises";
import { userInfo } from "node:os";
import { delimiter, join } from "node:path";

/**
 * An app started from the Dock does not get the search path of the user's terminal, so the
 * agents would not be found. The user's own login shell is asked for it, as it would be for a
 * new terminal. Only the path is taken over, no other variable.
 *
 * Folders are resolved to where they really are: version managers hand out folders that live
 * only as long as one terminal session.
 */

const MARK = "__ainalyxr_path__";

export function readMarked(output: string): string[] {
  const parts = output.split(MARK);
  return parts.length < 3 ? [] : (parts[1] ?? "").split(delimiter).filter((dir) => dir.startsWith("/"));
}

/** Asked in one fixed folder: version managers choose by folder, and where the app was started must not decide that. */
export function askShell(shell: string, folder: string, timeoutMs = 5000): Promise<string[]> {
  return new Promise((resolve) => {
    const child = execFile(shell, ["-ilc", `printf '%s%s%s' '${MARK}' "$PATH" '${MARK}'`], { cwd: folder, timeout: timeoutMs, killSignal: "SIGKILL" },
      (_error, stdout) => resolve(readMarked(String(stdout ?? ""))));
    child.stdin?.on("error", () => undefined);
    child.stdin?.end();
  });
}

/** Order: the shell's, then what the process had, then the usual places. */
export async function joinPaths(...groups: readonly (readonly string[])[]): Promise<string> {
  const found = new Set<string>();
  for (const dir of groups.flat()) {
    const real = await realpath(dir).catch(() => null);
    if (real !== null) found.add(real);
  }
  return [...found].join(delimiter);
}

export async function searchPath(env: NodeJS.ProcessEnv, platform: NodeJS.Platform): Promise<string> {
  const own = (env["PATH"] ?? "").split(delimiter).filter(Boolean);
  if (platform === "win32") return own.join(delimiter);
  const home = env["HOME"] ?? userInfo().homedir;
  const shell = env["SHELL"] ?? userInfo().shell ?? "/bin/sh";
  return joinPaths(await askShell(shell, home), own, [join(home, ".local/bin"), "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin"]);
}
