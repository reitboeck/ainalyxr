import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, rm } from "node:fs/promises";
import { basename, join } from "node:path";
import { publish, withProjectLock } from "./project-storage.js";
import {
  SupportIndex, type SupportRecord, type SupportChange, type ReviewBasis,
  emptyReview, readReview, validChallenge, reviewEntry, reviewKey, stateSummary,
  type EvidenceVersions, type WriteRequest, type ReviewEntry, type ReviewState, type StoredReview,
} from "@ainalyxr/core";
import { S } from "./texts/index.js";

export const testDigest = (value: unknown) => digest(reviewKey(value));
const digest = (text: string) => createHash("sha256").update(text).digest("hex");
const code = (error: unknown) => (error as NodeJS.ErrnoException)?.code;
const bad = () => new Error(S().project.invalidHistory);
const exists = async (path: string) => lstat(path).catch((e: unknown) => {
  if (code(e) === "ENOENT") return null;
  throw e;
});

type Pending = ReviewState["pending"][number];

/** Transient markers make calls in the other host visible while it is running.
 * No prompts, file contents, free-form target strings or answers go into a marker. */
export async function registerCall(dir: string, job: Pending): Promise<void> {
  const name = ".laufend-" + process.pid + "-" + job.id;
  await publish(join(dir, name), JSON.stringify(job));
}

export function forgetCall(dir: string, id: string): Promise<void> {
  return rm(join(dir, ".laufend-" + process.pid + "-" + id), { force: true });
}

export async function pendingCalls(dir: string, clean = true): Promise<Pending[]> {
  const pending: Pending[] = [];
  for (const name of await readdir(dir)) {
    const match = /^\.laufend-([1-9]\d*)-([a-f0-9]{12})$/.exec(name);
    if (!match || Number(match[1]) === process.pid) continue;
    const path = join(dir, name);
    try { process.kill(Number(match[1]), 0); }
    catch (error) {
      if (code(error) === "ESRCH") {
        if (clean) await rm(path, { force: true }).catch(() => undefined);
        continue;
      }
    }
    const info = await exists(path);
    if (!info) continue;
    if (!info.isFile()) throw bad();
    const text = await readFile(path, "utf8").catch((error: unknown) => {
      if (code(error) === "ENOENT") return null;
      throw error;
    });
    if (text === null) continue;
    const job = JSON.parse(text) as Pending;
    if (job.id !== match[2] || typeof job.kind !== "string" || !Array.isArray(job.points) ||
        !job.points.every((p) => typeof p === "string") || (job.group !== null && typeof job.group !== "string")) throw bad();
    if (job.cycleId !== undefined && typeof job.cycleId !== "string") throw bad();
    if (job.challenge !== undefined && (!Number.isSafeInteger(job.challenge) || job.challenge < 1)) throw bad();
    pending.push({ ...(job.challenge ? { challenge: job.challenge } : {}), id: job.id, kind: job.kind, points: job.points, group: job.group, ...(job.cycleId ? { cycleId: job.cycleId } : {}) });
  }
  return pending;
}

export const historyFile = (hash: string) => "historie/objekte/" + hash + ".json";
interface RecordRef { hash: string; operation?: string; request?: string }
export interface Journal {
  current: StoredReview;
  support: SupportIndex;
  history: RecordRef[];
  entries: ReviewEntry[];
  legacy: boolean;
}
export type { WriteRequest } from "@ainalyxr/core";

export function readWriteRequest(value: unknown): WriteRequest {
  const v = value as Partial<WriteRequest> | null;
  if (!v || typeof v.operation !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(v.operation) ||
      !Number.isSafeInteger(v.revision) || v.revision! < 0 || typeof v.project !== "string" || typeof v.basis !== "string") {
    throw new Error(S().project.historyConflict);
  }
  return { operation: v.operation, revision: v.revision!, project: v.project, basis: v.basis };
}

export function evidenceAt(entries: readonly ReviewEntry[]): EvidenceVersions {
  const versions: EvidenceVersions = {};
  for (const entry of entries) Object.assign(versions, entry.evidence);
  return versions;
}

/** Never follow a link to a different project, including a linked parent of an object. */
async function objects(dir: string, create: boolean) {
  for (const part of ["historie", "historie/objekte"]) {
    const path = join(dir, part);
    if (create && !await exists(path)) await mkdir(path);
    if (!(await exists(path))?.isDirectory()) throw bad();
  }
}

type StoredEntry = ReviewEntry & { support?: { project: string; change: SupportChange } };

async function entryAt(dir: string, ref: RecordRef, revision: number): Promise<StoredEntry> {
  if (!ref || typeof ref.hash !== "string" || !/^[0-9a-f]{64}$/.test(ref.hash)) throw bad();
  const path = join(dir, historyFile(ref.hash));
  if (!(await exists(path))?.isFile()) throw bad();
  const text = await readFile(path, "utf8");
  if (digest(text) !== ref.hash) throw bad();
  const entry = JSON.parse(text) as StoredEntry;
  if (entry?.revision !== revision || !Array.isArray(entry.observations) || !Array.isArray(entry.removed)
    || !Array.isArray(entry.answers) || typeof entry.at !== "string" || !entry.evidence || !entry.verdicts) throw bad();
  if (entry.kind === "challenge" ? !validChallenge(entry.challenge) : entry.challenge !== undefined) throw bad();
  if (entry.event?.result && (entry.event.result.version !== 1 || !Array.isArray(entry.event.result.findings) ||
      !entry.event.result.counts || !Array.isArray(entry.event.result.running))) throw bad();
  if (entry.state && (entry.state.revision !== revision || entry.state.project !== basename(dir)
    || !entry.state.result || !Array.isArray(entry.state.manifest?.files) || "outside" in entry.state.result || "tests" in entry.state.result)) throw bad();
  if (entry.kind === "support" ? !ref.operation || !entry.support || entry.support.project !== basename(dir) ||
      Object.keys(entry.support).length !== 2 : "support" in entry) throw bad();
  return entry;
}

/** The only publication point is review.json. Unreferenced data left by an interrupted write is inert. */
export async function readJournal(dir: string, keepStates?: ReadonlySet<string>): Promise<Journal> {
  return loadJournal(dir, keepStates);
}

/** A local detail read is the only view that retains the private texts. */
export async function supportDetails(dir: string, expected: ReviewBasis, basis: (review: StoredReview, support: SupportIndex) => Promise<string>) {
  const project = basename(dir);
  if (expected.project !== project) throw new Error(S().project.historyConflict);
  return withProjectLock(dir, async () => {
    const records: SupportRecord[] = [];
    const data = await loadJournal(dir, new Set(), records);
    if (expected.revision !== data.entries.length || expected.basis !== await basis(data.current, data.support)) {
      throw new Error(S().project.historyConflict);
    }
    return { project, revision: data.entries.length, records, extendedGuidance: data.support.extendedGuidance(),
      ...(data.current.tests ? { tests: data.current.tests } : {}), effects: data.support.effects(), detached: data.support.detached() };
  });
}

async function loadJournal(dir: string, keepStates?: ReadonlySet<string>, records?: SupportRecord[]): Promise<Journal> {
  const support = new SupportIndex();
  const path = join(dir, "review.json");
  const file = await exists(path);
  if (!file) return { support, current: emptyReview(), entries: [], history: [], legacy: false };
  if (!file.isFile()) throw new Error(S().project.reviewUnreadable);
  const text = await readFile(path, "utf8").catch(() => { throw new Error(S().project.reviewUnreadable); });
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error(S().project.reviewMalformed); }
  if (!raw || typeof raw !== "object") throw bad();
  if (!("schema" in raw) && !("history" in raw) && !("current" in raw)) {
    if ("tracking" in raw || "support" in raw || "tests" in raw) throw bad();
    return { support, current: readReview(raw), entries: [], history: [], legacy: true };
  }
  const { schema, project, current, history, checksum } = raw;
  const extended = schema === 3;
  const envelope = extended ? { schema, project, current, history, support: raw.support } : { schema, project, current, history };
  if ((!extended && schema !== 2) || project !== basename(dir) || !current || typeof current !== "object"
    || "support" in current || !Array.isArray(history) || history.length === 0
    || (extended ? raw.support?.version !== 1 || Object.keys(raw.support).length !== 2 : "support" in raw)
    || checksum !== digest(JSON.stringify(envelope))) throw bad();
  const review = readReview(current);
  const entries: ReviewEntry[] = [];
  const stateIds = new Set<string>();
  const operations = new Set<string>();
  try {
    await objects(dir, false);
    for (let i = 0; i < history.length; i += 32) {
      const batch = await Promise.all(history.slice(i, i + 32).map(async (ref: RecordRef, k: number) => {
        if (ref.operation !== undefined || ref.request !== undefined) {
          if (typeof ref.operation !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(ref.operation)
            || operations.has(ref.operation) || typeof ref.request !== "string" || !/^[a-f0-9]{64}$/.test(ref.request)) throw bad();
          operations.add(ref.operation);
        }
        const entry = await entryAt(dir, ref, i + k + 1);
        if (entry.state) stateIds.add(entry.state.id);
        // Verify the whole history even for a two-state comparison, but drop unrelated manifests immediately.
        if (keepStates && entry.state && !keepStates.has(entry.state.id)) delete entry.state;
        return entry;
      }));
      // Replay in publication order, never in the order concurrent reads complete.
      for (const { support: privateData, ...entry } of batch) {
        if (privateData) {
          if (!extended || !support.append(entry.revision, privateData.change)) throw bad();
          records?.push({ at: entry.at, revision: entry.revision, change: privateData.change });
        }
        if (entry.questionEffects !== undefined && (!extended || !support.validEffects(entry.questionEffects))) throw bad();
        entries.push(entry);
      }
    }
    if (extended && (!support.revision || raw.support.revision !== support.revision)) throw bad();
  } catch { throw bad(); }
  if (!support.matchesBook(review.tests, testDigest)) throw bad();
  // A working confirmation must have an immutable source. Never trust a detached copy,
  // even when a selected comparison has discarded unrelated manifests.
  if (review.tracking) {
    const { active, links, repairs } = review.tracking;
    const event = active && entries[active.revision - 1]?.event;
    if (active && (!stateIds.has(active.reference) || event?.action.kind !== "start" ||
      reviewKey(event.cycle) !== reviewKey(active) || review.decision)) throw bad();
    for (const link of links) {
      const action = entries[link.revision - 1]?.event?.action;
      if (action?.kind !== "link" || action.observation !== link.observation || action.target !== link.target) throw bad();
    }
    const evidence = evidenceAt(entries);
    for (const { invalid, ...repair } of repairs) {
      const source = entries[repair.revision - 1]?.event;
      if (source?.action.kind !== "repair" || reviewKey(source.repair) !== reviewKey(repair)) throw bad();
      if (!invalid && repair.proof.kind === "external") {
        const f = review.findings.find((f) => f.id === repair.observations[0]);
        if (!f || !evidence[f.point]?.present || evidence[f.point]?.revision !== repair.proof.version) throw bad();
      }
    }
  }
  return { support, current: review, entries, history, legacy: false };
}

export function journalSummary(dir: string, data: Journal, basis: string) {
  return { project: basename(dir), revision: data.entries.length, basis, legacy: data.legacy,
    states: data.entries.flatMap((e) => e.state ? [stateSummary(e.state)] : []).reverse(),
    error: null as string | null };
}

export async function updateJournal(dir: string, request: WriteRequest | undefined, payload: unknown,
  make: (data: Journal, at: string, revision: number) => Promise<{ entry: ReviewEntry; current: StoredReview; support?: SupportChange } | null>,
): Promise<void> {
  return withProjectLock(dir, async () => {
    const data = await readJournal(dir);
    const project = basename(dir);
    const conflict = () => new Error(S().project.historyConflict);
    if (request) readWriteRequest(request);
    const signature = request ? digest(reviewKey([request, payload])) : "";
    if (request) {
      if (request.project !== project) throw conflict();
      const last = data.history.find((ref) => ref.operation === request.operation);
      if (last) {
        if (last.request !== signature) throw conflict();
        return;
      }
      if (request.revision !== data.entries.length) throw conflict();
    }
    const at = new Date().toISOString();
    if (data.legacy) data.entries.push(reviewEntry(emptyReview(), data.current, "legacy", 1, at));
    const next = await make(data, at, data.entries.length + 1);
    if (!next) return;
    if (next.entry.revision !== data.entries.length + 1 || "support" in next.entry || "support" in next.current) throw bad();
    if (next.entry.kind === "support") {
      if (!request || !next.support || !data.support.append(next.entry.revision, next.support)) throw bad();
    } else if (next.support !== undefined) throw bad();
    if (next.entry.questionEffects !== undefined && (!data.support.revision || !data.support.validEffects(next.entry.questionEffects))) throw bad();
    if (!data.support.matchesBook(next.current.tests, testDigest)) throw bad();
    readReview(next.current);
    data.entries.push(next.entry);
    await objects(dir, true);
    for (const entry of data.entries.slice(data.history.length)) {
      const stored: StoredEntry = entry === next.entry && next.support
        ? { ...entry, support: { project, change: next.support } } : entry;
      const contents = JSON.stringify(stored);
      const hash = digest(contents);
      const path = join(dir, historyFile(hash));
      await publish(path, contents);
      const ref = entry === next.entry && request ? { hash, operation: request.operation, request: signature } : { hash };
      await entryAt(dir, ref, entry.revision);
      data.history.push(ref);
    }
    const envelope = data.support.revision
      ? { schema: 3, project, current: next.current, history: data.history, support: { version: 1, revision: data.support.revision } }
      : { schema: 2, project, current: next.current, history: data.history };
    await publish(join(dir, "review.json"), JSON.stringify({ ...envelope, checksum: digest(JSON.stringify(envelope)) }));
  });
}
