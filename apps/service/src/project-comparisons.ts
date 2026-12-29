import { randomUUID } from "node:crypto";
import { compareStates, type Comparison, type ReviewState, type TextComparison } from "@ainalyxr/core";
import { compareText, textIndex } from "./compare-source.js";
import { readJournal, type Journal } from "./review-store.js";
import { projectId } from "./store.js";
import { S } from "./texts/index.js";

type WorkingState = (journal: Journal, basis: unknown) => Promise<ReviewState>;

/** One instance per open project. Comparing two saved states never reads the working state. */
export class ProjectComparisons {
  constructor(private readonly root: string, private readonly dataDir: string) {}

  // A file request may address only a row of a comparison made in this instance. Never cache source copies.
  private readonly comparisons = new Map<string, {
    paths: string[]; left: ReturnType<typeof textIndex>; right: ReturnType<typeof textIndex>;
  }>();

  async compare(request: Record<string, unknown>, working: WorkingState): Promise<Comparison> {
    const { project, revision, basis, left, right } = request;
    const conflict = () => new Error(S().project.historyConflict);
    if (project !== projectId(this.root) || typeof left !== "string" ||
        (right !== null && typeof right !== "string") || left === right) throw conflict();
    const journal = await readJournal(this.dataDir, new Set(right === null ? [left] : [left, right]));
    if (revision !== journal.entries.length) throw conflict();
    const saved = (id: string) => {
      const state = journal.entries.find((e) => e.state?.id === id)?.state;
      if (!state) throw conflict();
      return state;
    };
    const from = saved(left);
    const to = right === null ? await working(journal, basis) : saved(right);
    const diff = compareStates(from, to);
    if (!diff) throw conflict();
    const gaps: Record<string, string> = S().project.gaps;
    for (const f of diff.files) {
      if (f.gapLeft) f.gapLeft = gaps[f.gapLeft] ?? f.gapLeft;
      if (f.gapRight) f.gapRight = gaps[f.gapRight] ?? f.gapRight;
    }
    const token = randomUUID();
    this.comparisons.set(token, {
      paths: diff.files.map((f) => f.path), left: textIndex(from.manifest, false), right: textIndex(to.manifest, right === null),
    });
    if (this.comparisons.size > 3) this.comparisons.delete(this.comparisons.keys().next().value!);
    return { token, project, revision, ...diff };
  }

  async compareFile(request: Record<string, unknown>, texts: ReadonlyMap<string, string>): Promise<TextComparison> {
    const { token, file, folders = ["", ""] } = request;
    const comparison = typeof token === "string" && this.comparisons.get(token);
    const path = comparison && typeof file === "number" && Number.isSafeInteger(file) && comparison.paths[file];
    if (!comparison || !path || !Array.isArray(folders) || folders.length !== 2 ||
      !folders.every((p) => typeof p === "string" && p.length <= 8192 && !p.includes("\0"))) {
      throw new Error(S().project.historyConflict);
    }
    return compareText(this.root, path, comparison.left.get(path), comparison.right.get(path),
      [folders[0], folders[1]], texts.get(path));
  }
}
