import { createHash } from "node:crypto";
import { lstat, readdir, readFile, realpath } from "node:fs/promises";
import { join, sep } from "node:path";
import { extensionOf, isGuidance, kindOf, languageOf, linesOf, type FileEntry } from "@ainalyxr/core";
import { readGit, safeRelative, type GitState } from "./git.js";
import { S, type ServiceTexts } from "./texts/index.js";

export const MAX_TEXT_BYTES = 2_000_000;
export const skippedWithoutGit = new Set(["node_modules", ".git", "dist", "build", "target", ".venv", "venv", "__pycache__"]);

function decode(buffer: Buffer): string | null {
  if (buffer.length > MAX_TEXT_BYTES || buffer.includes(0)) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return null;
  }
}

/**
 * A source or guidance file that is not UTF-8 is read as Latin-1 (ISO 8859-1), as code of old
 * systems often is in a one-byte code page. Every byte becomes one character, so nothing is lost
 * and the line numbers stay those of the file; letters above 127 may show wrong if the file used
 * another code page (CP437, CP850, Windows-1252). The encoding is an assumption, and the file is
 * named with it among what was not read cleanly. Other files stay unread, as before.
 */
function decodeOneByte(buffer: Buffer): string | null {
  return buffer.length > MAX_TEXT_BYTES || buffer.includes(0) ? null : buffer.toString("latin1");
}

/** Why something is not read, kept as a key so that the reason is said in the language shown. */
type GapReason = keyof ServiceTexts["project"]["gaps"];
export interface Missing { readonly path: string; readonly reason: GapReason }

/** Opening and verifying a saved state must see the same omissions and decoding limits. */
function projectText(path: string, buffer: Buffer, gaps: Missing[]): string | null {
  const utf8 = decode(buffer);
  if (utf8 !== null || (languageOf(path) === null && !isGuidance(path))) return utf8;
  const text = decodeOneByte(buffer);
  gaps.push({ path, reason: buffer.length > MAX_TEXT_BYTES ? "tooLarge" : text !== null ? "latin1" : "notUtf8" });
  return text;
}

export interface Inventory {
  root: string;
  git: GitState | null;
  gaps: Missing[];
  paths: string[];
}

export async function inventory(root: string, signal?: AbortSignal): Promise<Inventory> {
  const git = await readGit(root, signal);
  signal?.throwIfAborted();
  const gaps: Missing[] = (git?.untracked ?? []).map((path) => ({ path, reason: "untracked" }));
  const paths = git ? [...git.tracked] : await walk(root, gaps, "", signal);
  const state = git ? { head: git.head, copy: git.copy, ...(git.object ? { object: git.object } : {}) } : null;
  return { root, git: state, gaps, paths: paths.sort() };
}

async function walk(root: string, gaps: Missing[], dir = "", signal?: AbortSignal): Promise<string[]> {
  signal?.throwIfAborted();
  const out: string[] = [];
  for (const item of await readdir(join(root, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${item.name}` : item.name;
    if (item.isDirectory()) {
      if (!skippedWithoutGit.has(item.name)) out.push(...await walk(root, gaps, rel, signal));
      else if (item.name !== ".git") gaps.push({ path: `${rel}/`, reason: "noGitDir" });
    } else out.push(rel);
  }
  return out;
}

/** An ignored file may still exist. Inspect only path components of a formerly cited
 * file, without reading its contents or following a link. */
export async function absent(root: string, path: string): Promise<boolean> {
  if (!safeRelative(path)) return false;
  let at = root;
  try {
    for (const part of path.split("/")) {
      at = join(at, part);
      if (!(await lstat(at)).isDirectory()) return false;
    }
  } catch (e) { return (e as NodeJS.ErrnoException).code === "ENOENT"; }
  return false;
}

/**
 * A file of the project, or why it is not read. A link could lead anywhere on this machine,
 * and what it leads to would be sent as if it were source of the project.
 */
async function readInside(root: string, path: string): Promise<Buffer | GapReason> {
  const full = join(root, path);
  try {
    const info = await lstat(full);
    if (info.isSymbolicLink()) return "link";
    if (!info.isFile()) return info.isDirectory() ? "submodule" : "notFile";
    if (!(await realpath(full)).startsWith((await realpath(root)).replace(/[\\/]+$/, "") + sep)) return "outside";
    return await readFile(full);
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "ENOENT" ? "missing" : "unreadable";
  }
}

/** A reading aid may only reveal the line in the file the point refers to. */
export async function verifyReadingPlace(root: string, entry: FileEntry | undefined, expected: { root: string; path: string; sha256: string }) {
  const changed = () => new Error(S().project.stateChanged + expected.path);
  if (!entry || root !== expected.root || entry.path !== expected.path || entry.sha256 !== expected.sha256) throw changed();
  const bytes = await readInside(root, entry.path);
  if (typeof bytes === "string" || createHash("sha256").update(bytes).digest("hex") !== entry.sha256) throw changed();
}

/** Walk the same ordered set and collect the same gaps for opening and verification.
 * Verification consumes one file at a time and never replaces an opened text. */
async function scan(source: Inventory,
  visit: (path: string, hash: string, bytes: number, text: string | null) => void, signal?: AbortSignal) {
  const gaps = [...source.gaps];
  for (const path of source.paths) {
    signal?.throwIfAborted();
    const buffer = await readInside(source.root, path);
    if (typeof buffer === "string") {
      gaps.push({ path, reason: buffer });
      continue;
    }
    const hash = createHash("sha256").update(buffer).digest("hex");
    visit(path, hash, buffer.length, projectText(path, buffer, gaps));
  }
  return gaps;
}

export async function readProjectFiles(source: Inventory, signal?: AbortSignal) {
  const files: FileEntry[] = [];
  const texts = new Map<string, string>();
  const gaps = await scan(source, (path, sha256, bytes, text) => {
    if (text !== null) texts.set(path, text);
    files.push({ path, bytes, lines: text === null ? 0 : linesOf(text).length, sha256,
      ext: extensionOf(path), language: languageOf(path), kind: kindOf(path, text !== null) });
  }, signal);
  return { files, texts, gaps };
}

/** A file gained, lost or changed, or a different reason for a gap, invalidates the read set. */
export async function verifyProjectFiles(root: string, git: GitState | null, files: readonly FileEntry[], gaps: readonly Missing[]) {
  const changed = (path: string) => new Error(S().project.stateChanged + path);
  const source = await inventory(root);
  if (!!source.git !== !!git) throw changed("Git");
  const expected = new Map(files.map((f) => [f.path, f.sha256]));
  const now = await scan(source, (path, hash) => {
    if (expected.get(path) !== hash) throw changed(path);
    expected.delete(path);
  });
  if (expected.size) throw changed(expected.keys().next().value!);
  for (let i = 0; i < Math.max(now.length, gaps.length); i++) {
    const a = now[i], b = gaps[i];
    if (a?.path !== b?.path || a?.reason !== b?.reason) throw changed(a?.path ?? b?.path ?? root);
  }
}
