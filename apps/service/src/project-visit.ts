import { join } from "node:path";
import type { FileEntry } from "@ainalyxr/core";
import { publish, storedResult, withProjectLock } from "./project-storage.js";

export interface Visit {
  before: string | null;
  known: boolean;
  changed: string[];
  added: string[];
  removed: string[];
  saveFailed?: boolean;
  listingFailed?: boolean;
}

export const noVisit = (): Visit => ({ before: null, known: false, changed: [], added: [], removed: [] });

/** A damaged baseline cannot tell which files changed (decision 81). */
function compare(kept: { at?: unknown; files?: unknown } | null, now: Map<string, string>): Visit {
  if (!kept || typeof kept.at !== "string" || !Number.isFinite(Date.parse(kept.at)) ||
      !kept.files || typeof kept.files !== "object" || Array.isArray(kept.files)) return noVisit();
  const previous = new Map(Object.entries(kept.files));
  for (const [path, hash] of previous) {
    if (!path || typeof hash !== "string" || !/^[0-9a-f]{64}$/.test(hash)) return noVisit();
  }
  const changed: string[] = [], added: string[] = [];
  for (const [path, hash] of now) {
    if (!previous.has(path)) added.push(path);
    else if (previous.get(path) !== hash) changed.push(path);
  }
  const removed = [...previous.keys()].filter((path) => !now.has(path)).sort();
  return { before: kept.at, known: true, changed, added, removed };
}

/** Keep the read and replacement together across hosts. A failure to remember this
 * opening does not make the project unusable or invalidate the previous comparison. */
export async function recordVisit(dir: string, files: readonly FileEntry[], at?: Date,
  remember?: (time: Date) => Promise<void>): Promise<Visit> {
  const now = new Map(files.map((f) => [f.path, f.sha256]));
  return withProjectLock(dir, async () => {
    const time = at ?? new Date();
    const visit = compare(await storedResult(dir, "besuch.json"), now);
    try {
      await publish(join(dir, "besuch.json"), JSON.stringify({ at: time.toISOString(), files: Object.fromEntries(now) }));
    } catch { visit.saveFailed = true; }
    if (remember) {
      try { await remember(time); } catch { visit.listingFailed = true; }
    }
    return visit;
  }).catch(() => ({ ...noVisit(), saveFailed: true, ...(remember ? { listingFailed: true } : {}) }));
}
