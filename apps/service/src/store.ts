import { activeFolder, origins, projectDirectory, inspectOrigin, OriginPages } from "./project-origin.js";
import { readClassification } from "@ainalyxr/core";
import { createHash } from "node:crypto";
import { lstat, readdir, readFile, rm, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, join, relative, sep } from "node:path";
import { readJournal, historyFile, pendingCalls } from "./review-store.js";
import { publish, withProjectLock } from "./project-storage.js";
import { zip } from "./zip.js";
import { S } from "./texts/index.js";

/**
 * What ainalyxr keeps about the projects it has opened: one folder per project under
 * `<data>/projects/`, named by a hash of the path. This module lists them, packs one into a
 * ZIP archive and deletes one. It never touches a reviewed directory: the path of a project
 * is only looked at to say whether it still exists.
 */

/** ainalyxr's data folder; `AINALYXR_DATA` moves it, for tests and trial runs. */
export const dataRoot = (env: NodeJS.ProcessEnv): string => env["AINALYXR_DATA"] ?? join(homedir(), ".ainalyxr");

const OPENED = "opened.json";
export { projectDirectory, projectId } from "./project-origin.js";
/** The reviewer's notes; written by the opened project, counted here. */
const NOTES = "notes.json";
/** Verdicts, findings, answers to check points and the decision; written by the opened project. */
const REVIEW = "review.json";

export interface StoredProject {
  readonly id: string;
  /** The path of the reviewed directory, or null when ainalyxr stored none for this folder. */
  readonly root: string | null;
  /** Whether that directory is there now. */
  readonly exists: boolean;
  /** When it was last opened; for projects stored before this was recorded, null. */
  readonly openedAt: string | null;
  /** When something in ainalyxr's folder last changed. */
  readonly changedAt: string | null;
  readonly frame: { readonly threat: boolean; readonly environment: boolean };
  readonly triage: boolean;
  readonly parts: number;
  readonly overview: boolean;
  readonly classification: "keine" | "begonnen" | "festgelegt";
  readonly comments: number;
  /** Notes of the reviewer; null when the file of the notes is there but not readable. */
  readonly notes: number | null;
  /** Verdicts the user set and the decision; null when the file of the review is there but not readable in its form. */
  readonly review: { readonly verdicts: number; readonly decision: "darf" | "darfnicht" | null } | null;
  /** Published files before ZIP compression. Deletion also removes unpublished objects. */
  readonly archive: { files: number; bytes: number; states: number; cycles: number; active: boolean } | null;
  readonly files: number;
  readonly bytes: number;
}

type Raw = Record<string, unknown>;
const json = async (path: string): Promise<Raw | null> =>
  readFile(path, "utf8").then((text) => {
    const value = JSON.parse(text) as unknown;
    return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Raw) : null;
  }).catch(() => null);

/** Regular files below a folder, relative with "/"; links and anything else are left out and named. */
async function filesIn(dir: string): Promise<{ files: { path: string; bytes: number; modified: Date }[]; skipped: string[] }> {
  const files: { path: string; bytes: number; modified: Date }[] = [];
  const skipped: string[] = [];
  const walk = async (at: string): Promise<void> => {
    for (const item of (await readdir(at, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = join(at, item.name);
      const rel = relative(dir, full).split(sep).join("/");
      if (rel === ".origin" || rel.startsWith(".laufend-") || rel.endsWith(".neu")) continue;
      const info = await lstat(full);
      if (info.isDirectory()) await walk(full);
      else if (info.isFile()) files.push({ path: rel, bytes: info.size, modified: info.mtime });
      else skipped.push(rel);
    }
  };
  await walk(dir);
  return { files, skipped };
}

function exportFiles<T extends { path: string }>(files: T[], journal: Awaited<ReturnType<typeof readJournal>>) {
  const published = new Set(journal.history.map((ref) => historyFile(ref.hash)));
  return files.filter((f) => !f.path.startsWith("historie/") || published.has(f.path));
}

export class ProjectStore {
  constructor(private readonly data: string) {}

  static in(env: NodeJS.ProcessEnv): ProjectStore {
    return new ProjectStore(dataRoot(env));
  }

  private readonly pages = new OriginPages();
  origin(input: Record<string, unknown>) { return inspectOrigin(this.data, this.pages, input); }

  /** Remembers that a project was opened now, beside what ainalyxr stores about it. */
  async opened(id: string, root: string, at = new Date()): Promise<void> {
    const dir = await projectDirectory(this.data, root);
    if (basename(dir) !== id) throw new Error(S().store.originChanged);
    await publish(join(dir, OPENED), JSON.stringify({ root, at: at.toISOString() }));
  }

  /** Every stored project, the most recently opened first; those never recorded as opened by their last change. */
  async list(): Promise<StoredProject[]> {
    return (await this.listWithEarlier()).projects;
  }

  async listWithEarlier() {
    const { active, pending } = await origins(this.data);
    const found = await Promise.all(active.map((id) => this.describe(id).catch(() => null)));
    const when = (p: StoredProject) => p.openedAt ?? p.changedAt ?? "";
    return { earlier: pending, projects: found.filter((p): p is StoredProject => p !== null).sort((a, b) => when(b).localeCompare(when(a))) };
  }

  async describe(id: string, expected?: string): Promise<StoredProject> {
    const dir = await activeFolder(this.data, id);
    if (expected && dir !== expected) throw new Error(S().store.originChanged);
    if (!(await stat(dir)).isDirectory()) throw new Error(S().store.unknownProject);
    const [opened, settings, classification, plan, overview, notes] = await Promise.all(
      [OPENED, "project.json", "classification.json", "plan.json", "overview.json", NOTES].map((name) => json(join(dir, name))));
    const storedReview = await readJournal(dir).catch(() => null);
    const review = storedReview?.current;
    const root = typeof opened?.["root"] === "string" ? opened["root"] : typeof settings?.["root"] === "string" ? settings["root"] : null;
    const { files } = await filesIn(dir);
    const included = storedReview && exportFiles(files, storedReview);
    const latest = files.reduce<Date | null>((max, f) => (max === null || f.modified > max ? f.modified : max), null);
    const { fixed, answers } = readClassification(classification);
    return {
      id, root,
      exists: root === null ? false : await stat(root).then((s) => s.isDirectory(), () => false),
      openedAt: typeof opened?.["at"] === "string" ? opened["at"] : null,
      changedAt: latest?.toISOString() ?? null,
      frame: { threat: typeof settings?.["threat"] === "string", environment: typeof settings?.["environment"] === "object" && settings["environment"] !== null },
      triage: plan !== null,
      parts: files.filter((f) => f.path.startsWith("parts/")).length,
      overview: overview !== null,
      classification: fixed ? "festgelegt" : Object.keys(answers).length > 0 ? "begonnen" : "keine",
      comments: files.filter((f) => f.path.startsWith("files/")).length,
      notes: !files.some((f) => f.path === NOTES) ? 0 : Array.isArray(notes?.["notes"]) ? notes["notes"].length : null,
      review: !files.some((f) => f.path === REVIEW) ? { verdicts: 0, decision: null }
        : typeof review?.["verdicts"] === "object" && review["verdicts"] !== null ? {
          verdicts: Object.keys(review["verdicts"]).length,
          decision: (review["decision"] as Record<string, unknown> | null)?.["v"] === "darf" ? "darf" : (review["decision"] as Record<string, unknown> | null)?.["v"] === "darfnicht" ? "darfnicht" : null,
        } : null,
      archive: storedReview && included ? {
        files: included.length, bytes: included.reduce((sum, f) => sum + f.bytes, 0),
        states: storedReview.entries.filter((e) => e.state).length,
        cycles: storedReview.entries.filter((e) => e.event?.action.kind === "start").length,
        active: !!review?.tracking?.active,
      } : null,
      files: files.length,
      bytes: files.reduce((sum, f) => sum + f.bytes, 0),
    };
  }

  /**
   * Everything ainalyxr stored about one project, as a ZIP archive with a table of contents. Not
   * the reviewed source: but answers and comments may quote lines of it, and the contents say so.
   */
  async export(id: string, now = new Date()) {
    const dir = await activeFolder(this.data, id);
    return withProjectLock(dir, () => this.pack(id, dir, now));
  }

  async checkExport(id: string, token: string) {
    const dir = await activeFolder(this.data, id);
    return withProjectLock(dir, async () => {
      if ((await this.material(id, dir)).token !== token) throw new Error(S().store.originChanged);
    });
  }

  private async material(id: string, dir: string) {
    const project = await this.describe(id, dir);
    const journal = await readJournal(dir);
    const { files: all, skipped } = await filesIn(dir);
    const files = exportFiles(all, journal);
    const entries = await Promise.all(files.map(async (f) => ({ name: `daten/${f.path}`, data: await readFile(join(dir, f.path)), modified: f.modified })));
    const contents = {
      format: "ainalyxr-Projektexport",
      fassung: 1,
      projekt: project.root,
      kennung: id,
      hinweis: S().store.exportHint,
      dateien: entries.map((e) => ({ pfad: e.name, bytes: e.data.length, sha256: createHash("sha256").update(e.data).digest("hex") })),
      ausgelassen: skipped.map((path) => ({ pfad: `daten/${path}`, grund: S().store.skipped })),
    };
    const token = createHash("sha256").update(JSON.stringify(contents)).digest("hex");
    return { entries, contents, token, project };
  }

  private async pack(id: string, dir: string, now: Date) {
    const { entries, contents, token, project } = await this.material(id, dir);
    const day = now.toISOString().slice(0, 10);
    const label = (project.root === null ? id : basename(project.root)).replace(/[^\p{L}\p{N}._-]+/gu, "_").slice(0, 60) || id;
    const data = zip([{ name: "inhalt.json", data: Buffer.from(JSON.stringify({ ...contents, exportiert: now.toISOString() }, null, 1), "utf8"), modified: now }, ...entries]);
    return { token, name: `ainalyxr-${label}-${day}.zip`, data, files: entries.length };
  }

  /** Deletes ainalyxr's folder of one project. Whether that may happen now is the caller's to check. */
  async delete(id: string): Promise<StoredProject> {
    const dir = await activeFolder(this.data, id);
    return withProjectLock(dir, async () => {
      const project = await this.describe(id, dir);
      if ((await pendingCalls(dir)).length) throw new Error(S().application.deleteRunning);
      await rm(dir, { recursive: true });
      if (basename(dirname(dir)) === "verified") await rm(dir + ".json", { force: true });
      return project;
    });
  }
}
