import type { FileEntry, FileKind, Scope } from "./types.js";

const languages: Readonly<Record<string, string>> = {
  ".py": "python", ".ts": "typescript", ".tsx": "typescript", ".js": "javascript", ".mjs": "javascript",
  ".cjs": "javascript", ".jsx": "javascript", ".java": "java", ".kt": "kotlin", ".go": "go", ".rs": "rust",
  ".c": "c", ".h": "c", ".cpp": "cpp", ".hpp": "cpp", ".cs": "csharp", ".rb": "ruby", ".php": "php",
  ".sql": "sql", ".sh": "shell", ".ps1": "powershell", ".html": "html", ".css": "css", ".json": "json",
  ".yml": "yaml", ".yaml": "yaml", ".xml": "xml", ".md": "markdown", ".toml": "ini",
  ".asm": "plaintext", ".s": "plaintext", ".prg": "plaintext", ".ch": "plaintext", ".bat": "bat",
};

/** Extensions that count as source by default. Anything else the user has to switch on. */
const defaultCode = new Set([
  ".py", ".ts", ".tsx", ".js", ".mjs", ".cjs", ".jsx", ".java", ".kt", ".go", ".rs", ".c", ".h", ".cpp",
  ".hpp", ".cs", ".rb", ".php", ".sql", ".sh", ".ps1",
]);

const defaultExcludedNames = new Set([
  "node_modules", ".git", "dist", "build", "out", "target", ".venv", "venv", "__pycache__", ".idea",
  ".vscode", "vendor",
]);

/** Files in the root that steer an AI agent or describe the project. They go along as guidance. */
const guidanceNames = new Set([
  "README.md", "AGENTS.md", "CLAUDE.md", "SPEC.md", "STATUS.md",
]);

/**
 * The extension a scope ticks, lower case with its dot. A name without a dot (`Makefile`,
 * `Dockerfile`, a script without ending) has "", which the scope can tick like any other. A name
 * that starts with its only dot (`.env`, `.npmrc`) is its own extension: such files often hold
 * settings or secrets, so ticking "without extension" for a `Makefile` never takes them along.
 */
export function extensionOf(path: string): string {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : dot === 0 ? name.toLowerCase() : name.slice(dot).toLowerCase();
}

export function languageOf(path: string): string | null {
  return languages[extensionOf(path)] ?? null;
}

export function isGuidance(path: string): boolean {
  return !path.includes("/") && guidanceNames.has(path);
}

export function kindOf(path: string, isText: boolean): FileKind {
  if (!isText) return "binary";
  if (isGuidance(path)) return "guidance";
  return languageOf(path) !== null && !["markdown", "json", "yaml", "xml", "ini", "css", "html"].includes(languageOf(path) ?? "")
    ? "code"
    : "text";
}

export function topLevelDirs(files: readonly FileEntry[]): string[] {
  return [...new Set(files.filter((f) => f.path.includes("/")).map((f) => f.path.slice(0, f.path.indexOf("/"))))].sort();
}

export function defaultScope(files: readonly FileEntry[]): Scope {
  const excludedDirs = topLevelDirs(files).filter((dir) => defaultExcludedNames.has(dir));
  const present = new Set(files.filter((f) => f.kind === "code").map((f) => f.ext));
  return { excludedDirs, extensions: [...present].filter((ext) => defaultCode.has(ext)).sort() };
}

/**
 * The name ainalyxr gives the root in the list of folders it shows a model. As a path it
 * stands for the files that lie directly in the root, not for the folders below it: a model
 * that answers with a name from that list has to be understood, and "the whole project"
 * is not what a line next to `md2word` and `tests` means.
 */
export const ROOT_DIR = "(Wurzel)";

/**
 * Whether a file belongs to a folder named in a scope or a plan. A real folder that happens
 * to be called like the root marker still matches by its path, so nothing falls through.
 */
export function inDir(path: string, dir: string): boolean {
  return path === dir || path.startsWith(dir + "/") || (dir === ROOT_DIR && !path.includes("/"));
}

/** How deep a folder named in a scope lies; the root marker is the shallowest of all. */
const depth = (dir: string): number => (dir === ROOT_DIR ? 0 : dir.split("/").length);

/**
 * Whether a path lies out of scope by its folders (decision 54). Of all folders the
 * scope names, excluded or taken back in, that hold the path, the deepest decides: "backend" out
 * and "backend/src/main/java" in keeps the build file in "backend" out and the code in. A path
 * no named folder holds is not out by its folders.
 */
export function dirExcluded(path: string, scope: Scope): boolean {
  let deepest = -1;
  let out = false;
  for (const [dirs, value] of [[scope.excludedDirs, true], [scope.includedDirs ?? [], false]] as const) {
    for (const dir of dirs) {
      if (!inDir(path, dir)) continue;
      // At the same depth "out" was seen first and stays: a folder named both ways is out.
      if (depth(dir) > deepest) { deepest = depth(dir); out = value; }
    }
  }
  return out;
}

function excluded(file: FileEntry, scope: Scope): boolean {
  // Guidance lies in the root and goes along whatever is said about the root's own files:
  // the analysis reads it as the project's claims about itself.
  if (file.kind === "guidance" && !file.path.includes("/")) return false;
  return dirExcluded(file.path, scope);
}

/**
 * A file goes to a model only if this says so. Binary files never do, whatever the scope
 * says. Guidance files in the root go along because the analysis reads them as claims of
 * the project about itself.
 */
export function inScope(file: FileEntry, scope: Scope): boolean {
  if (file.kind === "binary" || excluded(file, scope)) return false;
  return file.kind === "guidance" || scope.extensions.includes(file.ext);
}

export function scopedFiles(files: readonly FileEntry[], scope: Scope): FileEntry[] {
  return files.filter((file) => inScope(file, scope));
}
