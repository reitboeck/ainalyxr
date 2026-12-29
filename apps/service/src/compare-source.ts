import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { lstat, open, realpath } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, sep } from "node:path";
import { languageOf, type ReviewState, type ComparisonPage as Page, type TextComparison } from "@ainalyxr/core";
import { safeRelative, savedBlob, trackedSource } from "./git.js";
import { MAX_TEXT_BYTES, skippedWithoutGit } from "./project-files.js";

type Manifest = ReviewState["manifest"];
type Problem = NonNullable<Page["problem"]>;
export type { ComparisonPage as Page } from "@ainalyxr/core";

/** Apply the opening rules to exactly one path. Never open the reference folder as a project. */
async function folderBytes(folder: string, path: string): Promise<Buffer | Problem> {
  if (!isAbsolute(folder) || !safeRelative(path)) return "excluded";
  try {
    if (!(await lstat(folder)).isDirectory()) return "excluded";
    const root = await realpath(folder);
    let repo = false;
    for (let at = root; ; at = dirname(at)) {
      try { await lstat(join(at, ".git")); repo = true; break; }
      catch (e) { if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e; }
      if (dirname(at) === at) break;
    }
    const parts = path.split("/");
    if (repo ? !await trackedSource(root, path) : parts.slice(0, -1).some((part) => skippedWithoutGit.has(part))) return "excluded";
    let at = root;
    for (const part of parts) {
      at = join(at, part);
      const info = await lstat(at);
      if (info.isSymbolicLink() || (!info.isFile() && !info.isDirectory())) return "excluded";
      if (info.isDirectory()) {
        try { await lstat(join(at, ".git")); return "excluded"; }
        catch (e) { if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e; }
      }
    }
    if (relative(root, await realpath(at)) !== parts.join(sep)) return "excluded";
    const file = await open(at, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
    try {
      const info = await file.stat();
      if (!info.isFile()) return "excluded";
      if (info.size > MAX_TEXT_BYTES) return "large";
      const bytes = Buffer.alloc(info.size + 1);
      const { bytesRead } = await file.read(bytes);
      return bytesRead === info.size ? bytes.subarray(0, bytesRead) : "unreadable";
    } finally { await file.close(); }
  } catch { return "missing"; }
}

export interface TextSide { git: string | null; hash: string | null; readable: boolean; latin1: boolean; working: boolean }
export function textIndex(manifest: Manifest, working: boolean) {
  const latin1 = new Set(manifest.gaps.filter((g) => g.reason === "latin1").map((g) => g.path));
  return new Map(manifest.files.map((f) => [f.path, {
    git: manifest.git, hash: f.sha256, readable: f.readable, latin1: latin1.has(f.path), working,
  }]));
}

async function page(root: string, path: string, side: TextSide | undefined, folder: string, current: string | undefined): Promise<Page> {
  const source = side?.working ? "working" : folder ? "folder" : "git";
  const fail = (problem: Problem): Page => ({ source, problem, text: null, encoding: "", endings: "" });
  if (!side) return fail("absent");
  if (!side.readable) return fail("unreadable");
  let text: string;
  let encoding = side.latin1 ? "Latin-1" : "UTF-8";
  if (side.working) {
    // The immutable map was decoded from the bytes used to produce this working manifest.
    if (current === undefined) return fail("missing");
    text = current;
    if (!side.latin1 && createHash("sha256").update(current).digest("hex") !== side.hash) encoding += " BOM";
  } else {
    const bytes = folder ? await folderBytes(folder, path)
      : side.git ? await savedBlob(root, side.git, path, MAX_TEXT_BYTES) : "noGit";
    if (typeof bytes === "string") return fail(bytes);
    if (createHash("sha256").update(bytes).digest("hex") !== side.hash) return fail("mismatch");
    if (bytes.includes(0)) return fail("unreadable");
    try {
      text = side.latin1 ? bytes.toString("latin1") : new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      if (!side.latin1 && bytes.subarray(0, 3).toString("hex") === "efbbbf") encoding += " BOM";
    } catch { return fail("unreadable"); }
  }
  const endings = [/\r\n/.test(text) && "CRLF", /(?<!\r)\n/.test(text) && "LF", /\r(?!\n)/.test(text) && "CR"].filter(Boolean).join(" + ");
  return { source, problem: null, text, encoding, endings };
}

export async function compareText(root: string, path: string, left: TextSide | undefined, right: TextSide | undefined,
  folders: [string, string], current: string | undefined): Promise<TextComparison> {
  const [a, b] = await Promise.all([page(root, path, left, folders[0], current), page(root, path, right, folders[1], current)]);
  if (a.problem || b.problem) a.text = b.text = null;
  const normal = (s: string) => s.replace(/\r\n?/g, "\n");
  const formatOnly = a.text !== null && b.text !== null && left?.hash !== right?.hash && normal(a.text) === normal(b.text);
  return { path, language: languageOf(path) ?? "plaintext", left: a, right: b, formatOnly };
}
