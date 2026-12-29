import { estimateCheck } from "./review.js";
import { fits } from "./estimate.js";
import type { Limits } from "./models.js";
import type { Estimate, FileEntry } from "./types.js";

type Scale = (estimate: Estimate) => Estimate;

/**
 * Groups of source files for the questions about check points (decision 90). A project that does
 * not fit one call with the chosen model is asked in groups: each group has its own call, its own
 * answer and its own findings, bound to its files. The groups are the parts of the plan; a part
 * that does not fit a call about one point is cut further in path order, only between whole
 * files. A single file that does not fit on its own stays a group that does not fit, and is never cut.
 */

/** A group as the review shows and asks it. Its identity is its set of files; the name is for reading. */
export interface CheckGroup {
  readonly name: string;
  /** The paths of its source files, in path order. */
  readonly files: readonly string[];
  readonly lines: number;
  /** One question about one point with this group's code, before the provider's factor. */
  readonly one: Estimate;
  /** Whether that question fits a call of the model the groups were cut for. */
  readonly fits: boolean;
}

/** What one question about check points carries besides its code, per point and per file. */
export const CHECK_BYTES_PER_POINT = 1500;
export const CHECK_BYTES_PER_FILE = 250;

/** The estimate of a question about `points` points with these files; `otherBytes` is what every call carries. */
export function groupEstimate(files: readonly Pick<FileEntry, "bytes" | "lines">[], otherBytes: number, points: number): Estimate {
  return estimateCheck(files.reduce((n, f) => n + f.bytes, 0), files.reduce((n, f) => n + f.lines, 0), otherBytes + CHECK_BYTES_PER_FILE * files.length + CHECK_BYTES_PER_POINT * points, points);
}

/**
 * Cuts the parts into groups that each fit a question about one point. `otherBytes` is what every
 * such call carries besides the code (guidance, task and form, the list of files not sent);
 * `scale` turns an estimate into what the chosen provider counts (decision 64).
 */
export function checkGroups(parts: readonly { name: string; files: readonly FileEntry[] }[], otherBytes: number, limits: Limits, scale: Scale = (e) => e): CheckGroup[] {
  const ok = (files: readonly FileEntry[]) => fits(scale(groupEstimate(files, otherBytes, 1)), limits) === "fits";
  const out: CheckGroup[] = [];
  const add = (name: string, files: readonly FileEntry[]) => {
    const sorted = [...files].sort((a, b) => a.path.localeCompare(b.path));
    out.push({ name, files: sorted.map((f) => f.path), lines: sorted.reduce((n, f) => n + f.lines, 0), one: groupEstimate(sorted, otherBytes, 1), fits: ok(sorted) });
  };
  for (const part of parts) {
    if (part.files.length === 0) continue;
    if (ok(part.files)) {
      add(part.name, part.files);
      continue;
    }
    // Too large for one question: cut in path order, so files of one folder stay together.
    const chunks: FileEntry[][] = [[]];
    for (const file of [...part.files].sort((a, b) => a.path.localeCompare(b.path))) {
      const current = chunks[chunks.length - 1]!;
      if (current.length > 0 && !ok([...current, file])) chunks.push([file]);
      else current.push(file);
    }
    chunks.forEach((chunk, i) => add(chunks.length > 1 ? `${part.name} (${i + 1}/${chunks.length})` : part.name, chunk));
  }
  // Two groups of one name could not be told apart on the page; the files tell them apart in the store.
  const taken = new Set<string>();
  return out.map((g) => {
    let name = g.name;
    for (let n = 2; taken.has(name); n++) name = `${g.name} · ${n}`;
    taken.add(name);
    return name === g.name ? g : { ...g, name };
  });
}
