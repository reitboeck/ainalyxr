import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { language, readHeldRuns, readRunLimit, runChanges, RUN_KINDS, RUN_LIMIT_MAX, type Choice, type HeldRun, type HeldRunView, type Lang, type RunKind } from "@ainalyxr/core";
import { publish, withProjectLock } from "./project-storage.js";
import { promptVersion } from "./prompt-version.js";
import { checkKey, confirmDispatch, dispatchKey } from "./project-dispatch.js";
import { prepareChecks, type CheckMaterial, type QuestionContext } from "./review-questions.js";
import { Run } from "./runs.js";
import { S } from "./texts/index.js";

interface RunContext {
  allowed(value: unknown): Choice;
  selection(kind: RunKind): Promise<RunSelection>;
  basis(): string;
}

export interface RunSelection {
  names: string[] | null;
  preview: string;
  material: (targets: readonly string[], points: readonly string[]) => string;
}

/** Use the same questions as dispatch. Independent answers and journal revisions are not inputs. */
export function checkSelection(preview: string, ctx: QuestionContext, material: () => CheckMaterial): RunSelection {
  return {
    preview, names: ctx.input?.division?.map((g) => g.name) ?? null,
    material: (targets, points) => dispatchKey(prepareChecks([...points], ctx, material(), targets).questions.map(checkKey)),
  };
}

function changesSince(held: HeldRun, now: Parameters<typeof runChanges>[1], selection: () => RunSelection) {
  const changes = runChanges(held, now);
  if (held.kind === "synthesis" || changes.length) return changes;
  if (!held.material) return ["unbelegt" as const];
  try {
    if (selection().material(held.targets, held.points ?? []) !== held.material) changes.push("material");
  } catch {
    // Removed groups, withdrawn classifications or unavailable points cannot be resumed.
    changes.push("material");
  }
  return changes;
}

function versionFor(kind: RunKind, parts: number, lang: Lang): string {
  return promptVersion(kind === "part" && parts <= 1 ? "overview" : kind, lang);
}

/** Confirmations are local to the open project. Held runs are shared by all its windows. */
export class ProjectRuns {
  private readonly path: string;
  private readonly openRuns = new Map<string, Run>();
  private readonly published = new WeakSet<Run>();

  constructor(private readonly dataDir: string) {
    this.path = join(dataDir, "laeufe.json");
  }

  /**
   * Opens a run for one confirmation (decision 89): the kind, its targets (part names; a summary
   * learns its groups as it goes), the limit or none, and the model. `resume` names a run the
   * limit stopped; it is taken up only for the same state, model and prompt, and only the
   * descriptions of parts and questions about check points in groups are taken up, the latter with
   * the same points (decision 90). A new run of a kind replaces what was held of that kind.
   */
  async open(input: unknown, context: RunContext, token?: string): Promise<{ id: string }> {
    // Read the selection and consume the held run under the same lock, never during a client call.
    return withProjectLock(this.dataDir, () => this.openLocked(input, context, token));
  }

  private async openLocked(input: unknown, context: RunContext, token?: string) {
    const r = (input !== null && typeof input === "object" ? input : {}) as Record<string, unknown>;
    const kind = r["kind"];
    if (!RUN_KINDS.includes(kind as RunKind)) throw new Error(S().project.unknownRun);
    const limit = readRunLimit(r["limit"]);
    if (limit === undefined) throw new Error(S().project.runLimit(RUN_LIMIT_MAX));
    const choice = context.allowed(r["choice"]);
    const targets = r["targets"] === undefined ? [] : r["targets"];
    if (!Array.isArray(targets) || !targets.every((t): t is string => typeof t === "string")) throw new Error(S().project.unknownRun);
    const selection = await context.selection(kind as RunKind);
    confirmDispatch(token, selection.preview);
    const parts = kind === "part" ? selection.names ?? [] : [];
    if (kind === "part") {
      const names = new Set(parts);
      const unknown = targets.find((t) => !names.has(t));
      if (unknown !== undefined) throw new Error(S().project.unknownPart(unknown));
    }
    let points: string[] | null = null;
    if (kind === "check") {
      const raw = r["points"];
      if (!Array.isArray(raw) || raw.length === 0 || !raw.every((t): t is string => typeof t === "string")) throw new Error(S().project.unknownPoints);
      points = [...new Set(raw)];
      const division = selection.names;
      if (division === null) throw new Error(S().project.notGrouped);
      const unknown = targets.find((t) => !division.includes(t));
      if (unknown !== undefined) throw new Error(S().project.unknownGroup(unknown));
    }
    const lang = language();
    const version = versionFor(kind as RunKind, parts.length, lang);
    const basis = context.basis();
    const material = selection.material(targets, points ?? []);
    await this.changeLocked((list) => {
      if (r["resume"] !== undefined) {
        const held = list.find((h) => h.id === r["resume"]);
        if (!held) throw new Error(S().project.noHeldRun);
        if (held.kind === "synthesis" || held.kind !== kind) throw new Error(S().project.runNotResumable);
        if (kind === "check" && [...(held.points ?? [])].sort().join("\n") !== [...(points ?? [])].sort().join("\n")) throw new Error(S().project.runNotResumable);
        const changes = changesSince(held, { basis, choice, lang, promptVersion: version }, () => selection);
        if (changes.length > 0) throw new Error(S().project.runChanged(changes));
        if (!targets.every((t) => held.targets.includes(t))) throw new Error(S().project.runNotResumable);
      }
      return list.filter((h) => h.kind !== kind);
    });
    const id = randomUUID();
    // A run that is over is no longer needed; one under way keeps its place.
    for (const [key, open] of this.openRuns) if (open.kind === kind && !open.busy) this.openRuns.delete(key);
    this.openRuns.set(id, new Run(id, kind as RunKind, limit, [...targets], basis, choice, lang, version, points, selection.preview, material));
    return { id };
  }

  async dismiss(id: unknown): Promise<void> {
    await withProjectLock(this.dataDir, () => this.changeLocked((list) => {
      if (!list.some((h) => h.id === id)) throw new Error(S().project.noHeldRun);
      return list.filter((h) => h.id !== id);
    }));
  }

  /** The run a call names: it must be open, of this kind, hold the target and use the same model. */
  runFor(id: unknown, kind: RunKind, target: string | null, choice: Choice, preview: string): Run | null {
    if (id === null || id === undefined) return null;
    const run = typeof id === "string" ? this.openRuns.get(id) : undefined;
    if (!run || run.kind !== kind || (target !== null && !run.has(target))) throw new Error(S().project.unknownRun);
    if (run.choice.provider !== choice.provider || run.choice.model !== choice.model || run.choice.effort !== choice.effort) throw new Error(S().project.runChanged(["modell"]));
    confirmDispatch(run.preview, preview);
    if (run.heldAt !== null) throw new Error(S().project.runStopped(run.limit ?? 0));
    return run;
  }

  /**
   * The stopped runs as the page shows them. What is left of a run of parts is what has no
   * current description now; a summary is started anew, never taken up. `changes` says what
   * differs from what the run was confirmed for, the model aside: that one is fixed in the question.
   */
  async view(results: readonly { part: { name: string }; status: string }[], basis: () => string, selection: (kind: RunKind) => RunSelection) {
    const list = await this.read();
    const lang = language();
    const held: HeldRunView[] = (list ?? []).map((h) => {
      // Of a run in groups, what is left is every group whose answer was not stored (decision 90).
      const rest = h.kind === "part" ? h.targets.filter((t) => results.find((r) => r.part.name === t)?.status !== "aktuell")
        : h.kind === "check" ? h.targets.filter((t) => !h.done.includes(t)) : [];
      const changes = changesSince(h, { basis: basis(), choice: h.choice, lang, promptVersion: versionFor(h.kind, results.length, lang) }, () => selection(h.kind));
      return {
        id: h.id, kind: h.kind, at: h.at, limit: h.limit, targets: h.targets.length, done: h.done, stopped: h.stopped, spent: h.spent, choice: h.choice,
        rest, changes, resumable: h.kind !== "synthesis" && changes.length === 0 && rest.length > 0, points: h.points ?? [],
      };
    });
    return { unreadable: list === null, held };
  }

  /** `laeufe.json`: none is an empty list; one that cannot be read is null, never taken as empty. */
  private async read(): Promise<HeldRun[] | null> {
    const text = await readFile(this.path, "utf8").catch((error: NodeJS.ErrnoException) => (error.code === "ENOENT" ? null : undefined));
    if (text === null) return [];
    if (text === undefined) return null;
    try {
      return readHeldRuns(JSON.parse(text));
    } catch {
      return null;
    }
  }

  /** Only a new confirmation replaces an unreadable file (decision 89). */
  private async changeLocked(change: (list: HeldRun[]) => HeldRun[]): Promise<void> {
    const before = await this.read();
    const next = change(before ?? []);
    if (before && next.length === before.length && next.every((h, i) => h === before[i])) return;
    await this.write(next);
  }

  private write(list: HeldRun[]) {
    return publish(this.path, JSON.stringify({ angehalten: list }, null, 1));
  }

  /** A late completion updates a held run only while that same run is still on the list. */
  async keep(run: Run): Promise<void> {
    if (run.heldAt === null) return;
    await withProjectLock(this.dataDir, async () => {
      const list = await this.read();
      if (!list || (this.published.has(run) && !list.some((h) => h.id === run.id))) return;
      const held = run.held();
      if (!held) return;
      await this.write([...list.filter((h) => h.kind !== held.kind), held]);
      this.published.add(run);
    }).catch(() => undefined);
  }
}
