import {
  defaultScope, dirExcluded, foreignFinds, inDir, inScope, inTool, KNOWN_TOOLS, PACKAGE_FILES,
  ROOT_DIR, scopeFromTriage, toolFinds, topLevelDirs,
  type FileEntry, type GuidanceBasis, type Scope, type ToolFind, type TriageAnswer,
} from "@ainalyxr/core";

/** Present the role assigned by GD0 without changing the inventory used on the next decision. */
export function effectiveKind(file: FileEntry, guide: ReadonlySet<string>): FileEntry["kind"] {
  return guide.has(file.path) ? "guidance" : file.kind === "guidance" ? "text" : file.kind;
}

/** Recognise tools once per inventory. A reviewer can deliberately restore one (decision 29). */
export function inventoryScope(files: FileEntry[], texts: ReadonlyMap<string, string>, saved: Scope | null, handled: string[] = []) {
  const paths = files.map((f) => f.path);
  const tools = toolFinds(paths, (path) => texts.get(path) ?? null);
  const foreign = foreignFinds(paths, tools, PACKAGE_FILES);
  const known = new Set(handled);
  const fresh = tools.flatMap((tool) => tool.paths).filter((path) => !known.has(path));
  const scope = saved ?? defaultScope(files);
  return {
    tools, foreign, handled: [...handled, ...fresh],
    scope: fresh.length ? { ...scope, excludedDirs: [...new Set([...scope.excludedDirs, ...fresh])] } : scope,
  };
}

type Inventory = ReturnType<typeof inventoryScope>;

/** One consistent selection for facts, prompts, coverage, history and file presentation. */
export class ProjectScope {
  readonly guide: Set<string>;
  readonly scoped: FileEntry[];
  readonly selected: Set<FileEntry>;
  readonly code: FileEntry[];
  readonly sources: FileEntry[];
  readonly toolsOut: ToolFind[];
  readonly listed: FileEntry[];

  constructor(
    readonly files: FileEntry[],
    readonly texts: ReadonlyMap<string, string>,
    readonly scope: Scope,
    private readonly inventory: Inventory,
    readonly basis: GuidanceBasis,
  ) {
    this.guide = new Set(basis.files);
    const out = new Set(basis.out.map((f) => f.path));
    this.toolsOut = inventory.tools.filter((tool) => {
      const state = this.toolState(tool);
      return state.out || state.by !== null;
    });
    // Triage needs the project structure before a plan sets the scope. Excluded tools never participate.
    this.listed = this.toolsOut.length ? files.filter((f) => !this.toolsOut.some((tool) => inTool(f.path, tool))) : files;
    this.scoped = this.listed.filter((f) => this.guide.has(f.path) ||
      (f.kind !== "guidance" && !out.has(f.path) && inScope(f, scope)));
    this.selected = new Set(this.scoped);
    this.code = this.scoped.filter((f) => !this.guide.has(f.path));
    this.sources = this.code.filter((f) => f.kind === "code");
  }

  /** Whether a recognised tool is out of scope: by its own line, or by a folder above it. */
  private toolState(tool: ToolFind): { out: boolean; by: string | null } {
    const excluded = this.scope.excludedDirs;
    const out = tool.paths.every((path) => excluded.includes(path));
    // Out by a folder above only if that folder still decides for every path of the tool (section 54).
    const by = out ? null : excluded.find((dir) => tool.paths.every((path) => path !== dir && inDir(path, dir) && dirExcluded(path, this.scope))) ?? null;
    return { out, by };
  }

  /** A pending proposal can narrow the scope even when there are no missing files. */
  wouldChange(scope: Scope): boolean {
    const next = new ProjectScope(this.files, this.texts, scope, this.inventory, this.basis);
    return next.scoped.length !== this.scoped.length || next.scoped.some((file) => !this.selected.has(file));
  }

  /** A deeper inclusion proposed by the model cannot undo the reviewer's tool decision. */
  proposal(read: TriageAnswer): Scope | null {
    const suggested = scopeFromTriage(read, new Set(this.listed.filter((f) => f.kind !== "binary").map((f) => f.ext)));
    if (!suggested.extensions.length) return null;
    const excludedDirs = [...new Set([...suggested.excludedDirs, ...this.toolsOut.flatMap((tool) => tool.paths)])].sort();
    const includedDirs = (suggested.includedDirs ?? []).filter((dir) => !this.toolsOut.some((tool) => inTool(dir, tool)));
    return { extensions: suggested.extensions, excludedDirs, ...(includedDirs.length ? { includedDirs } : {}) };
  }

  /**
   * The documentation (decision 88): Markdown files that do not go along as guidance, in the root
   * folder or below `docs/` or `doc/`, whatever the scope ticks. The ones the user took out are
   * named apart and not sent.
   */
  documentation(out: Readonly<Record<string, { reason: string }>>): { files: string[]; out: { path: string; reason: string }[] } {
    const guide = this.guide;
    const all = this.listed.filter((f) => f.kind !== "binary" && this.texts.has(f.path) && /\.(md|markdown)$/i.test(f.path) && !guide.has(f.path)
      && (!f.path.includes("/") || /^docs?\//i.test(f.path))).map((f) => f.path);
    return { files: all.filter((p) => !(p in out)), out: all.filter((p) => p in out).map((p) => ({ path: p, reason: out[p]!.reason })) };
  }

  summary() {
    const { guide } = this;
    const extensions = new Map<string, { files: number; bytes: number; text: boolean }>();
    for (const f of this.files) {
      const e = extensions.get(f.ext) ?? { files: 0, bytes: 0, text: false };
      extensions.set(f.ext, { files: e.files + 1, bytes: e.bytes + f.bytes, text: e.text || f.kind !== "binary" });
    }
    // The root's own files get a line like a folder, so that what a plan says about them can
    // be seen and changed. Guidance is not counted: it goes along whatever the line says.
    const inRoot = (f: FileEntry) => !f.path.includes("/") && f.kind !== "guidance" && !guide.has(f.path);
    // Recognised tools have a block of their own and are not listed among the folders again.
    const toolPaths = new Set(this.inventory.tools.flatMap((tool) => tool.paths));
    const dirNames = [...new Set([...(this.files.some(inRoot) ? [ROOT_DIR] : []), ...topLevelDirs(this.files), ...this.scope.excludedDirs, ...(this.scope.includedDirs ?? [])])].filter((dir) => !toolPaths.has(dir)).sort();
    return {
      dirs: dirNames.map((dir) => ({ dir, files: this.files.filter((f) => f.path.startsWith(dir + "/") || (dir === ROOT_DIR && inRoot(f))).length })),
      extensions: [...extensions.entries()].map(([ext, e]) => ({ ext, ...e })).sort((a, b) => b.files - a.files),
      tools: this.inventory.tools.map((tool) => {
        const files = this.files.filter((f) => inTool(f.path, tool));
        return { what: tool.what, mark: tool.mark, paths: tool.paths, files: files.length, scoped: files.filter((f) => this.selected.has(f)).length, ...this.toolState(tool) };
      }),
      knownTools: [...KNOWN_TOOLS],
      // A hint only: the user keeps a folder out with a click; nothing here changes the scope (decision 74).
      foreign: this.inventory.foreign.map((find) => {
        const files = this.files.filter((f) => inDir(f.path, find.path));
        return { path: find.path, mark: find.mark, files: files.length, scoped: files.filter((f) => this.selected.has(f)).length };
      }),
    };
  }
}
