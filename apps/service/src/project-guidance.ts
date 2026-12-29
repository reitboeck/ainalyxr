import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  changedSplit, emptySplit, estimateSort, estimateSplit, fits, guidanceBasis, guidanceNote,
  isRootMarkdown, linesOf, parseAnswer, readSortAnswer, readSplit, readSplitAnswer,
  readSplitChange, scopedFiles, sortPrompt, splitPrompt, splitView, withProposal,
  type FileEntry, type Limits, type Need, type PromptFile, type Scope, type StoredRun, type StoredSplit,
} from "@ainalyxr/core";
import { publish, withProjectLock } from "./project-storage.js";
import { S } from "./texts/index.js";

const GUIDANCE_BYTES = 60_000;
const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

interface Sources {
  files: FileEntry[];
  texts: ReadonlyMap<string, string>;
  scope: Scope;
  state: string;
}

/** Cuts at a line end, so line numbers of what remains stay those of the file. */
export function capped(text: string, maxBytes: number): string {
  if (Buffer.byteLength(text, "utf8") <= maxBytes) return text;
  const kept: string[] = [];
  let size = 0;
  for (const line of linesOf(text)) {
    size += Buffer.byteLength(line, "utf8") + 1;
    if (size > maxBytes) break;
    kept.push(line);
  }
  return kept.join("\n") + S().project.capped;
}

/** One GD0 reading for the selection, prompt material, quotes and acceptance (decisions 83, 86). */
export class ProjectGuidance {
  private readonly path: string;
  private reading: StoredSplit | Error = emptySplit();

  constructor(
    private readonly dir: string,
    private readonly sources: () => Sources,
    private readonly need: () => Promise<Need>,
    private readonly changed: () => void,
  ) {
    this.path = join(dir, "vorgabe.json");
  }

  get current() {
    return this.reading instanceof Error ? null : this.reading;
  }

  /** Only a missing file is an empty split. A damaged one is kept and blocks writes. */
  async read(): Promise<StoredSplit> {
    let text: string;
    try {
      text = await readFile(this.path, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptySplit();
      throw new Error(S().project.splitUnreadable);
    }
    let raw: unknown;
    try { raw = JSON.parse(text); }
    catch { throw new Error(S().project.splitMalformed); }
    if (raw === null) throw new Error(S().project.splitMalformed);
    return readSplit(raw);
  }

  private use(next: StoredSplit | Error) {
    const before = this.reading;
    if (before instanceof Error && next instanceof Error ? before.message === next.message :
      JSON.stringify(before) === JSON.stringify(next)) return;
    const paths = this.basis();
    this.reading = next;
    // A completed selection can also remove text files from the code scope.
    if (JSON.stringify(paths) !== JSON.stringify(this.basis())) this.changed();
  }

  async refresh() {
    const before = this.reading;
    const next = await this.read().catch((e: Error) => e);
    // A concurrent write or newer reading wins over an earlier outstanding read.
    if (before === this.reading) this.use(next);
    return this.current;
  }

  private candidates() {
    const { files, texts } = this.sources();
    return files.filter((f) => f.kind !== "binary" && isRootMarkdown(f.path) && texts.has(f.path))
      .map((f) => ({ entry: f, path: f.path, hash: f.sha256, text: texts.get(f.path)!, lines: f.lines }));
  }

  basis(decisions = this.current) {
    const { files, scope } = this.sources();
    const byName = scopedFiles(files, scope).filter((f) => f.kind === "guidance").map((f) => f.path);
    return guidanceBasis(this.candidates().map((f) => f.path), byName, decisions);
  }

  note() {
    return guidanceNote(this.basis());
  }

  paths() {
    return new Set(this.basis().files);
  }

  files(paths = this.paths()): PromptFile[] {
    const { files, texts } = this.sources();
    return files.filter((f) => paths.has(f.path) && texts.has(f.path))
      .map((entry) => ({ entry, text: capped(texts.get(entry.path)!, GUIDANCE_BYTES) }));
  }

  async latest() {
    const basis = this.basis(await this.read());
    return { guidance: this.files(new Set(basis.files)), guidanceNote: guidanceNote(basis) };
  }

  /** Refuse a prompt prepared with another selection, including its note. */
  async verifySelection() {
    const shown = this.basis();
    const latest = this.basis(await this.read().catch(() => null));
    if (JSON.stringify(shown) !== JSON.stringify(latest)) throw new Error(S().project.splitConflict);
  }

  view(need: Need) {
    return this.current && splitView(this.current, this.candidates(), need);
  }

  private decisionToken(stored: StoredSplit, path: string, hash: string) {
    return digest([this.dir, path, hash, stored.kept?.[path], stored.excluded[path], stored.accepted?.at,
      stored.sort?.items.find((item) => item.file === path), stored.sort?.files[path]]);
  }

  private token(stored: StoredSplit | null, need: Need) {
    return digest([this.dir, stored, need, this.candidates().map((f) => [f.path, f.hash])]);
  }

  /** Serialize only the read-modify-publish step across windows, never the model call. */
  private async update(make: (stored: StoredSplit) => StoredSplit | Promise<StoredSplit>) {
    await withProjectLock(this.dir, async () => {
      const stored = await this.read();
      this.use(stored);
      const next = await make(stored);
      await publish(this.path, JSON.stringify(next, null, 1));
      this.use(next);
    });
  }

  async change(body: unknown, token?: string, isOpen?: () => boolean) {
    const change = readSplitChange(body);
    if (!change) throw new Error(S().project.unknownSplitChange);
    await this.update(async (stored) => {
      const need = await this.need();
      const view = splitView(stored, this.candidates(), need);
      const path = "keep" in change ? change.keep.path : "exclude" in change ? change.exclude.path : null;
      const file = path && view.files.find((f) => f.path === path);
      this.check(token, file ? this.decisionToken(stored, file.path, file.hash) : this.token(stored, need), isOpen);
      return changedSplit(stored, change, view, new Date().toISOString());
    });
  }

  private check(token: string | undefined, current: string, isOpen?: () => boolean) {
    if ((token !== undefined && token !== current) || (isOpen && !isOpen())) throw new Error(S().project.splitConflict);
  }

  /** A replacement concerns only the selected files. Corrections elsewhere survive a concurrent split. */
  private splitMaterial(file: string | null, stored: StoredSplit, candidates = this.candidates()) {
    const sent = candidates.filter((f) => stored.kept?.[f.path] && !stored.excluded[f.path] && (file === null || file === f.path));
    const paths = new Set(sent.map((f) => f.path));
    const prompt = splitPrompt({ state: this.sources().state, guidance: sent });
    const estimate = estimateSplit(Buffer.byteLength(prompt), sent.reduce((n, f) => n + f.lines, 0));
    const token = digest([this.dir, file, prompt, sent.map((f) => [f.hash, stored.kept?.[f.path]]),
      stored.statements.filter((s) => !s.replaced && paths.has(s.file)),
      stored.runs.filter((r) => Object.keys(r.files).some((path) => paths.has(path))).map((r) => r.at)]);
    return { sent, prompt, estimate, token };
  }

  private sortMaterial(stored: StoredSplit) {
    const candidates = this.candidates();
    const { prompt, sent } = sortPrompt({ state: this.sources().state, files: candidates });
    const files = Object.fromEntries(candidates.map((f) => [f.path, f.hash]));
    const token = digest([this.dir, prompt, files, stored.sort]);
    return { sent, prompt, files, token, estimate: estimateSort(Buffer.byteLength(prompt), sent.length) };
  }

  preview(need: Need, limits: Limits) {
    const stored = this.current ?? emptySplit();
    const candidates = this.candidates();
    const decisions = Object.fromEntries(candidates.map((f) => [f.path, this.decisionToken(stored, f.path, f.hash)]));
    const whole = this.splitMaterial(null, stored, candidates);
    const files = Object.fromEntries(whole.sent.map((f) => {
      const { token, estimate } = this.splitMaterial(f.path, stored, [f]);
      return [f.path, { token, estimate, lines: f.lines }];
    }));
    // A split always sends whole files. Only the classification may cut at a line.
    const ask = { token: whole.token, estimate: whole.estimate, fit: fits(whole.estimate, limits), cut: [] as string[], files };
    const sort = this.sortMaterial(stored);
    const sortAsk = { token: sort.token, estimate: sort.estimate, fit: fits(sort.estimate, limits),
      files: sort.sent.map((s) => s.path), cut: sort.sent.filter((s) => s.sentLines < s.lines).map((s) => s.path) };
    const error = this.reading instanceof Error ? S().project.splitNotShown(this.reading.message, this.path) : null;
    return { split: { decisions, token: this.token(this.current, need), view: this.view(need), error, ask, sortAsk }, sorted: stored.sort ?? null };
  }

  async prepareSplit(file: unknown, token?: string, isOpen?: () => boolean) {
    if (file !== null && typeof file !== "string") throw new Error(S().project.unknownSplitChange);
    const stored = await this.read();
    if (stored.accepted) throw new Error(S().project.splitAccepted);
    if (file !== null && file in stored.excluded) throw new Error(S().project.splitExcluded(file));
    if (file !== null && !stored.kept?.[file]) throw new Error(S().project.splitUndecided(file));
    const m = this.splitMaterial(file, stored);
    if (!m.sent.length) throw new Error(S().project.noGuidanceFile(file ?? ""));
    this.check(token, m.token, isOpen);
    const save = async (answer: string, run: StoredRun) => {
      const read = readSplitAnswer(parseAnswer(answer), new Map(m.sent.map((f) => [f.path, f.text])));
      await this.update((now) => {
        this.check(m.token, this.splitMaterial(file, now).token);
        return withProposal(now, read.statements, { at: run.at, by: "ki", files: m.sent, unseen: read.unseen, run });
      });
    };
    return { ...m, file, save };
  }

  async prepareSort(token?: string, isOpen?: () => boolean) {
    const stored = await this.read();
    if (stored.accepted) throw new Error(S().project.splitAccepted);
    const m = this.sortMaterial(stored);
    if (!m.sent.length) throw new Error(S().project.noGuidanceFile(""));
    this.check(token, m.token, isOpen);
    const save = async (answer: string, run: StoredRun) => {
      const read = readSortAnswer(parseAnswer(answer), m.sent.map((s) => s.path));
      const sent = Object.fromEntries(m.sent.map((s): [string, [number, number]] => [s.path, [s.sentLines, s.lines]]));
      await this.update((now) => {
        if (now.accepted) throw new Error(S().project.splitAccepted);
        this.check(m.token, this.sortMaterial(now).token);
        return { ...now, sort: { at: run.at, files: m.files, sent, items: read.items, unseen: read.unseen, run } };
      });
    };
    return { ...m, save };
  }
}
