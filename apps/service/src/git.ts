import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { S } from "./texts/index.js";

/**
 * Reads what git knows about a project of unknown origin. Git itself starts programs that a
 * repository's own configuration names (file system monitor, content filters, hooks), so a
 * plain "git status" would execute code of the reviewed project. Everything of that kind is
 * switched off here; where that is not possible, the question is not asked.
 */

const run = promisify(execFile);

/**
 * The environment git runs with: the user's, without any GIT_* variable. Such a variable can
 * point git at another repository (GIT_DIR, GIT_WORK_TREE), another index or object store, or
 * add configuration (GIT_CONFIG_*), so a question about the reviewed project would be answered
 * from somewhere else. Only the two settings that switch off transport and prompts are set.
 */
export function gitEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const out: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(env)) if (!/^GIT_/i.test(key)) out[key] = value;
  return { ...out, GIT_ALLOW_PROTOCOL: "none", GIT_TERMINAL_PROMPT: "0" };
}

const OFF = ["--no-pager", "--no-optional-locks", "-c", "core.fsmonitor=false", "-c", "core.hooksPath=/dev/null"];

async function git(root: string, args: readonly string[], more: readonly string[] = [], signal?: AbortSignal): Promise<string> {
  const { stdout } = await run("git", [...OFF, ...more, "-C", root, ...args], {
    maxBuffer: 64 * 1024 * 1024, windowsHide: true, ...(signal ? { signal } : {}),
    // No transport: a partial clone would otherwise fetch missing objects while being read.
    env: gitEnv(process.env),
  });
  return stdout;
}

const names = (stdout: string) => stdout.split("\0").filter(Boolean);

/** Options that empty every configured content filter; null if one cannot be named safely. */
async function withoutFilters(root: string): Promise<string[] | null> {
  let keys: string[];
  try {
    keys = names(await git(root, ["config", "-z", "--name-only", "--get-regexp", "^filter\\."]));
  } catch (error) {
    if ((error as { code?: unknown }).code === 1) return []; // none configured
    return null;
  }
  const filters = [...new Set(keys.map((key) => key.slice("filter.".length, key.lastIndexOf("."))))];
  // "-c" splits at the first "=", so such a name would leave its filter switched on.
  if (filters.some((name) => name === "" || /[=\n]/.test(name))) return null;
  return filters.flatMap((name) => ["clean=", "smudge=", "process=", "required=false"].flatMap((end) => ["-c", `filter.${name}.${end}`]));
}

/**
 * What git says about the state of a working copy. Kept as values, not as a sentence: the
 * sentence is said in the language shown when it is asked for (see `gitState`).
 */
export interface GitState { readonly head: string; readonly object?: string; readonly copy: "unchecked" | "changed" | "clean" }

export interface GitView extends GitState { readonly tracked: readonly string[]; readonly untracked: readonly string[] }

/** The state as text; without a readable working copy it says so. */
export function gitState(git: GitState | null): string {
  const say = S().git;
  return git === null ? say.noState : say.state(git.head, say[git.copy]);
}

/** Null when this is not a readable git working copy. */
export async function readGit(root: string, signal?: AbortSignal): Promise<GitView | null> {
  try {
    const head = (await git(root, ["rev-parse", "--short", "HEAD"], [], signal)).trim();
    const object = (await git(root, ["rev-parse", "HEAD"], [], signal)).trim();
    const tracked = names(await git(root, ["ls-files", "-z"], [], signal));
    const untracked = names(await git(root, ["ls-files", "-z", "--others", "--exclude-standard"], [], signal));
    const off = await withoutFilters(root);
    const copy = off === null ? "unchecked"
      : (await git(root, ["status", "--porcelain", "--ignore-submodules=all"], off, signal)).trim() !== "" ? "changed" : "clean";
    return { head, object, copy, tracked, untracked };
  } catch {
    return null;
  }
}

/** Only immutable, local, regular blobs. No revision syntax, path patterns, filters or checkout. */
export async function savedBlob(root: string, commit: string, path: string, limit: number): Promise<Buffer | "missing" | "large"> {
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(commit) || !safeRelative(path)) return "missing";
  const flags = ["--literal-pathspecs", "--no-replace-objects"];
  try {
    const row = await git(root, ["ls-tree", "-z", commit, "--", path], flags);
    const match = /^100(?:644|755) blob ([a-f0-9]{40}|[a-f0-9]{64})\t/.exec(row);
    if (!match || row.slice(match[0].length) !== path + "\0") return "missing";
    const oid = match[1]!;
    const size = Number(await git(root, ["cat-file", "-s", oid], flags));
    if (!Number.isSafeInteger(size) || size < 0 || size > limit) return "large";
    const { stdout } = await run("git", [...OFF, ...flags, "-C", root, "cat-file", "blob", oid], {
      env: gitEnv(process.env), encoding: "buffer", windowsHide: true, maxBuffer: limit,
    });
    return stdout.length === size ? stdout : "missing";
  } catch { return "missing"; }
}

export function safeRelative(path: string): boolean {
  return !/[\\:\0]/.test(path) && path.split("/").every((s) => !!s && s !== "." && s !== ".." && s.toLowerCase() !== ".git");
}

/** A second work tree can contribute only a tracked regular file, even in an unborn repository. */
export async function trackedSource(root: string, path: string): Promise<boolean> {
  if (!safeRelative(path)) return false;
  try {
    const row = await git(root, ["ls-files", "-z", "--stage", "--", path], ["--literal-pathspecs"]);
    const header = /^100(?:644|755) [a-f0-9]+ 0\t/.exec(row);
    return !!header && row.slice(header[0].length) === path + "\0";
  } catch { return false; }
}
