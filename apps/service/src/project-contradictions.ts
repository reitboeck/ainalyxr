import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  byTool, changedMarks, contradictionsOf, contradictionText, emptyMarks, filesOf, isMarkable,
  markProblem, markState, placesOf, readMarkChange, readMarks, type StoredMarks,
} from "@ainalyxr/core";
import { readOverview, type OverviewFiles } from "./project-overview.js";
import { publish, withProjectLock } from "./project-storage.js";
import { S } from "./texts/index.js";

const digest = (data: unknown) => createHash("sha256").update(JSON.stringify(data)).digest("hex");

export type ContradictionSet = Awaited<ReturnType<ProjectContradictions["read"]>>;

/** One evaluation of the overview and the reviewer's marks for display, prompts and reports. */
export class ProjectContradictions {
  constructor(
    private readonly dir: string,
    private readonly files: OverviewFiles,
    private readonly hashes: ReadonlyMap<string, string>,
  ) {}

  private get path() { return join(this.dir, "widersprueche.json"); }

  private async marks(): Promise<StoredMarks> {
    try {
      return readMarks(JSON.parse(await readFile(this.path, "utf8")));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyMarks();
      throw new Error(S().project.marksUnreadable);
    }
  }

  private evaluate(stored: ReturnType<OverviewFiles["examined"]>, marks: StoredMarks) {
    const all = contradictionsOf(stored.answer, stored.layers?.breaks ?? [], stored.checks, stored.placeDetails);
    const version = digest([stored.run.at, stored.files, stored.answer]);
    const entries = all.map((c) => {
      const m = markState(c, marks, this.hashes, stored.run.at, version);
      // A concurrent edit of a different contradiction does not invalidate this one.
      const blocked = markProblem(c, this.hashes);
      const token = digest([this.dir, version, c.key, filesOf(c).map((p) => [p, this.hashes.get(p)]), m.mark]);
      return {
        key: c.key, token, kind: c.kind, byTool: byTool(c), text: contradictionText(c), places: placesOf(c), markable: isMarkable(c) && !blocked, blocked,
        ...(c.kind === "vorgabe" ? { claim: c.claim, ...(c.index !== undefined ? { index: c.index } : {}) } : {}),
        mark: m.mark ? { reason: m.mark.reason, at: m.mark.at } : null, holds: m.holds, reopened: m.reopened,
      };
    });
    const marked = new Map(entries.flatMap((e) => e.holds && e.mark ? [[e.key, e.mark] as const] : []));
    return { stored, version, all, entries, marked };
  }

  async read() {
    const stored = await readOverview(this.dir);
    return stored ? this.evaluate(this.files.examined(stored), await this.marks()) : null;
  }

  /** Reuse the overview already checked for the report. An unreadable verdict file stops the report. */
  async report(overview: ReturnType<OverviewFiles["view"]>) {
    if (!overview) return null;
    return this.evaluate(overview, await this.marks());
  }

  /** The project lock also protects overview publication. Never wait for a model under it. */
  async change(body: unknown, token?: string, isOpen?: () => boolean) {
    const change = readMarkChange(body);
    if (!change) throw new Error(S().project.unknownMarkChange);
    return withProjectLock(this.dir, async () => {
      const stored = await readOverview(this.dir);
      if (!stored) throw new Error(S().project.noOverview);
      const marks = await this.marks();
      const seen = this.files.examined(stored);
      const { entries, all, version } = this.evaluate(seen, marks);
      const entry = entries.find((item) => item.key === change.key);
      if ((token !== undefined && token !== entry?.token) || isOpen?.() === false) throw new Error(S().project.markChanged);
      const next = changedMarks(marks, change, all, this.hashes, stored.run.at, new Date().toISOString(), version);
      await publish(this.path, JSON.stringify(next));
      return { items: this.evaluate(seen, next).entries };
    });
  }
}
