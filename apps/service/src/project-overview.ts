import { join } from "node:path";
import {
  componentCoverage, countLocations, isEmptyOverview, isGuidance, isRootMarkdown, layerCheck,
  locationChecks, locationDetails, locationsNotFromParts, missingOverviewKeys, offPathLocations, reachedLimits,
  relationsOf, type FileEntry, type Part, type PromptFile,
} from "@ainalyxr/core";
import { partFile, type StoredOverview, type StoredRun } from "./model-results.js";
import { publish, storedResult, withProjectLock } from "./project-storage.js";
import { S } from "./texts/index.js";

export function readOverview(dir: string) {
  return storedResult<StoredOverview>(dir, "overview.json");
}

/** Publish complete results only. Serialize with classification and review writes using the same basis. */
export function saveOverview(dir: string, stored: StoredOverview) {
  return withProjectLock(dir, () => publish(join(dir, "overview.json"), JSON.stringify(stored)));
}

export function savePart(dir: string, name: string, stored: StoredOverview, onlyPart: boolean) {
  return withProjectLock(dir, async () => {
    const text = JSON.stringify(stored);
    await publish(join(dir, partFile(name)), text);
    if (onlyPart) await publish(join(dir, "overview.json"), text);
  });
}

export function checkedOverview(state: string, answer: unknown, files: readonly PromptFile[], runInfo: StoredRun, from?: { names: string[]; answers: readonly unknown[] }): StoredOverview {
  if (isEmptyOverview(answer)) throw new Error(S().project.noQuestionAnswered);
  const texts = new Map(files.map((f) => [f.entry.path, f.text]));
  return {
    answer, locations: countLocations(texts, answer), missing: missingOverviewKeys(answer), run: runInfo, state,
    files: Object.fromEntries(files.map((f) => [f.entry.path, f.entry.sha256])),
    ...(from ? { from: from.names, notFromParts: locationsNotFromParts(answer, from.answers) } : {}),
  };
}

type PartStatus = "offen" | "aktuell" | "veraltet" | "unvollständig";

/** The opened files and effective selection for one read. Reuse the hash index across all parts. */
export class OverviewFiles {
  private readonly hashes: ReadonlyMap<string, string>;
  private readonly code: ReadonlySet<string>;

  constructor(
    private readonly files: readonly FileEntry[],
    private readonly texts: ReadonlyMap<string, string>,
    readonly guidance: ReadonlySet<string>,
    code: readonly FileEntry[],
  ) {
    this.hashes = new Map(files.map((f) => [f.path, f.sha256]));
    this.code = new Set(code.map((f) => f.path));
  }

  /** Whether a path of a stored result went along as guidance then: guidance now, or a root Markdown file that is not code now. */
  private guidanceLike(path: string, code: ReadonlySet<string>): boolean {
    return this.guidance.has(path) || ((isRootMarkdown(path) || isGuidance(path)) && !code.has(path));
  }

  /** Only a complete description of unchanged files is "aktuell"; a summary builds on nothing else. */
  private current(stored: StoredOverview | null, files: readonly FileEntry[]): PartStatus {
    if (!stored) return "offen";
    // A different selection is allowed, but the original material must still be unchanged.
    if (this.staleFiles(stored).length) return "veraltet";
    const now = new Map(files.map((f) => [f.path, f.sha256]));
    // Guidance is not what an overview describes; which guidance it was made with is said at UB1 to UB3 (decision 86).
    const code = new Set(now.keys());
    const then = Object.entries(stored.files).filter(([path]) => !this.guidanceLike(path, code));
    if (then.length !== now.size || !then.every(([path, hash]) => now.get(path) === hash)) return "veraltet";
    return missingOverviewKeys(stored.answer).length === 0 ? "aktuell" : "unvollständig";
  }

  async partResults(dir: string, parts: readonly Part[]) {
    return Promise.all(parts.map(async (part) => {
      const stored = await storedResult<StoredOverview>(dir, partFile(part.name));
      return { part, stored, status: this.current(stored, part.files) };
    }));
  }

  async part(dir: string, parts: readonly Part[], name: string) {
    const part = parts.find((p) => p.name === name);
    const stored = await storedResult<StoredOverview>(dir, partFile(name));
    return stored && part ? { ...this.examined(stored), uncovered: [], staleFiles: this.current(stored, part.files) === "veraltet" ? [S().project.partChanged] : [] } : null;
  }

  /** What an answer leaves out, found on every read so that earlier results are held to it too. */
  examined(stored: StoredOverview) {
    const described = Object.keys(stored.files).filter((path) => !this.guidanceLike(path, this.code));
    const inside = new Set(described);
    // Held against the imports as they are now; where a file has changed, the overview says that it is stale.
    // The current selection may differ from the described files.
    const files = this.files.filter((f) => inside.has(f.path));
    const layers = layerCheck(stored.answer, files, files.flatMap((f) => relationsOf(f.path, f.language, this.texts.get(f.path) ?? "", inside)));
    // Each single location checked again against the files as they are now; a file that has
    // changed since is left out, the overview says that it is stale.
    const now = this.hashes;
    const cited = Object.keys(stored.files);
    const changed = new Set(cited.filter((path) => now.get(path) !== stored.files[path] || !this.texts.has(path)));
    const texts = new Map(cited.filter((path) => !changed.has(path)).map((path) => [path, this.texts.get(path) ?? ""]));
    return {
      ...stored, missing: missingOverviewKeys(stored.answer), coverage: componentCoverage(stored.answer, described), limits: reachedLimits(stored.answer), layers,
      checks: locationChecks(texts, stored.answer, changed), placeDetails: locationDetails(texts, stored.answer, changed), offPath: offPathLocations(stored.answer), notFromParts: stored.notFromParts ?? null,
    };
  }

  /** Files in scope the overview was made without. */
  private uncovered(overview: StoredOverview): string[] {
    return [...this.code].filter((path) => !Object.hasOwn(overview.files, path));
  }

  private staleFiles(overview: StoredOverview): string[] {
    const now = this.hashes;
    return Object.entries(overview.files).filter(([path, hash]) => now.get(path) !== hash).map(([path]) => path);
  }

  /** A changed input and a newly selected file are independent gaps (decision 54). */
  counts(stored: StoredOverview | null) {
    return stored ? { stale: this.staleFiles(stored).length, uncovered: this.uncovered(stored).length } : { stale: 0, uncovered: 0 };
  }

  view(stored: StoredOverview | null) {
    return stored ? { ...this.examined(stored), uncovered: this.uncovered(stored), staleFiles: this.staleFiles(stored) } : null;
  }
}
