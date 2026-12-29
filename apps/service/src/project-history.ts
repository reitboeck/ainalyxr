import { ProjectSupport } from "./project-support.js";
import { randomUUID } from "node:crypto";
import { basename } from "node:path";
import {
  changeCycle, changedReview, closeCycle, findingHistory, readCycleAction, readReviewChange, reviewEntry, reviewKey, withHint,
  type Provider, type SupportCommand, type PublicQuestion, type ReviewBasis, type SupportChange, type LookHint, type ReviewChange, type ReviewEntry, type ReviewState, type StoredReview, type WriteRequest,
} from "@ainalyxr/core";
import { evidenceAt, supportDetails, journalSummary, readJournal, updateJournal, type Journal } from "./review-store.js";
import { reviewSnapshot, type StateFacts, type WorkingReview } from "./project-state.js";
import { S } from "./texts/index.js";

interface HistorySource {
  access(provider: Provider): string;
  workingReview(review: StoredReview): Promise<WorkingReview>;
  verifyFiles(): Promise<void>;
  verifySettings(): Promise<void>;
  facts(review: StoredReview): StateFacts;
  pending(entries: readonly ReviewEntry[], clean: boolean): Promise<ReviewState["pending"]>;
  lookHint(path: string, index: number): Promise<LookHint>;
  lineExists(path: string, line: number): boolean;
}

const conflict = () => new Error(S().project.historyConflict);

/** Project writes share one journal lock, from reading the working basis to publishing the new revision. */
export class ProjectHistory {
  private readonly project: string;

  constructor(private readonly dataDir: string, private readonly source: HistorySource) {
    this.project = basename(dataDir);
  }

  private async working(before: StoredReview, request?: WriteRequest) {
    const working = await this.source.workingReview(before);
    if (request && request.basis !== working.basis) throw conflict();
    return working;
  }

  /** Verify the actual read set and the current frame before freezing a state or accepting a cycle action. */
  private async verify(before: StoredReview, working: WorkingReview) {
    await this.source.verifyFiles();
    const checked = await this.source.workingReview(before);
    if (checked.basis !== working.basis || reviewKey(checked.input?.gaps) !== reviewKey(working.input?.gaps)) throw conflict();
  }

  /** The comparison reads the opened bytes. It neither saves a state nor cleans up other hosts' markers. */
  async comparison({ current, entries, support }: Journal, basis: unknown) {
    const working = await this.source.workingReview(current);
    new ProjectSupport(support, working, this.source.facts(current), current);
    if (working.basis !== basis) throw conflict();
    await this.source.verifySettings();
    const pending = await this.source.pending(entries, false);
    return reviewSnapshot(current, working, this.source.facts(current), entries, {
      project: this.project, id: "working", revision: entries.length, at: new Date().toISOString(), name: null, trigger: "manual", pending,
    });
  }

  details(expected: ReviewBasis) {
    return supportDetails(this.dataDir, expected, async (review, index) => {
      await this.source.verifySettings();
      const working = await this.source.workingReview(review);
      new ProjectSupport(index, working, this.source.facts(review), review);
      return working.basis;
    });
  }

  /** Called by settings and classification inside their existing project lock. */
  async guardLocked(ids: string[], fix = false) {
    const { current, support } = await readJournal(this.dataDir, new Set());
    if (!support.revision) return;
    new ProjectSupport(support, await this.source.workingReview(current), this.source.facts(current), current).guard(ids, fix);
  }

  adopt(command: SupportCommand, request: WriteRequest) {
    return updateJournal(this.dataDir, request, { command }, async ({ current: before, support }, at, revision) => {
      const working = await this.working(before, request);
      const context = new ProjectSupport(support, working, this.source.facts(before), before);
      const { change, current } = context.update(command, this.source.access);
      await this.source.verifySettings();
      await this.verify(before, working);
      return { current, entry: reviewEntry(before, current, "support", revision, at), support: change };
    });
  }

  /** Internal fixture and migration path. Never exposed as an application command. */
  recordSupport(change: SupportChange, request: WriteRequest) {
    return updateJournal(this.dataDir, request, { support: change }, async ({ current }, at, revision) => {
      const working = await this.working(current, request);
      await this.source.verifySettings();
      await this.verify(current, working);
      return { current, entry: reviewEntry(current, current, "support", revision, at), support: change };
    });
  }

  async states() {
    const journal = await readJournal(this.dataDir);
    return journalSummary(this.dataDir, journal, (await this.source.workingReview(journal.current)).basis);
  }

  async reviewHistory(state?: string): Promise<{ project: string; revision: number; state: ReviewState | null; effects?: PublicQuestion[]; findings: ReturnType<typeof findingHistory> }> {
    const { entries, support, current } = await readJournal(this.dataDir);
    const snapshot = state ? entries.find((e) => e.state?.id === state)?.state : null;
    if (state && !snapshot) throw conflict();
    const revision = snapshot?.revision ?? entries.length;
    // The timeline is not a report. It never contains an approved short text.
    if (!snapshot) new ProjectSupport(support, await this.source.workingReview(current), this.source.facts(current), current);
    const frozen = snapshot ? entries[revision - 1]?.questionEffects : support.effects();
    const effects = (frozen ? support.project(frozen) : support.output(revision)).map(({ targets }) => ({ targets, wording: null }));
    return { project: this.project, revision, state: snapshot ?? null, ...(effects.length ? { effects } : {}), findings: findingHistory(entries, revision) };
  }

  async saveState(value: unknown, request?: WriteRequest): Promise<void> {
    const name = typeof value === "string" ? value.trim() : "";
    if (!name || name.length > 120 || /[\x00-\x1f\x7f]/.test(name)) throw new Error(S().project.stateName);
    return this.write({ name }, request);
  }

  async changeReview(body: unknown, request?: WriteRequest): Promise<void> {
    const change = readReviewChange(body);
    if (!change) throw new Error(S().project.unknownReviewChange);
    return this.write(change, request);
  }

  private async apply(before: StoredReview, change: ReviewChange, { input }: WorkingReview, at: string) {
    if (!input) throw new Error(S().project.pointsNeedClassification);
    if ("takeOver" in change) {
      const { path, index, point } = change.takeOver;
      return withHint(before, await this.source.lookHint(path, index), point, input, { newId: randomUUID });
    }
    return changedReview(before, change, input, at);
  }

  private write(change: ReviewChange | { name: string }, request?: WriteRequest) {
    const manual = "name" in change;
    const trigger = manual ? "manual" : "decide" in change ? change.decide.v : null;
    const kind = manual ? "manual" : Object.keys(change)[0] as ReviewEntry["kind"];
    return updateJournal(this.dataDir, request, change, async ({ current: before, entries, support }, at, revision) => {
      const working = await this.working(before, request);
      new ProjectSupport(support, working, this.source.facts(before), before);
      if (request && !trigger) await this.source.verifySettings();
      let next = manual ? before : await this.apply(before, change, working, at);
      if (next === before && !trigger) return null;
      const entry = reviewEntry(before, next, kind, revision, at);
      if (trigger) {
        if (support.revision) entry.questionEffects = support.effects();
        // One observation of pending jobs for both documents in the same revision (decisions 95 and 97).
        const pending = await this.source.pending(entries, true);
        await this.verify(before, working);
        if (trigger !== "manual" && next.tracking?.active) {
          const closed = closeCycle(next, { entries, input: working.input, pending, evidence: evidenceAt(entries) }, { kind: trigger });
          next = closed.current;
          entry.event = closed.event;
        }
        entry.state = reviewSnapshot(next, working, this.source.facts(next), [...entries, entry], {
          project: this.project, id: randomUUID(), at, name: manual ? change.name : null, revision, trigger, pending,
        });
      }
      return { current: next, entry };
    });
  }

  async changeCycle(body: unknown, request?: WriteRequest): Promise<void> {
    const action = readCycleAction(body);
    if (!action) throw new Error(S().project.unknownReviewChange);
    await updateJournal(this.dataDir, request, { cycle: action }, async ({ current: before, entries, support }, at, revision) => {
      const working = await this.working(before, request);
      new ProjectSupport(support, working, this.source.facts(before), before);
      const { current, event } = changeCycle(before, action, {
        entries, input: working.input, revision, at, id: randomUUID(), evidence: evidenceAt(entries),
        pending: action.kind === "end" ? await this.source.pending(entries, false) : [],
        lineExists: this.source.lineExists,
      });
      await this.verify(before, working);
      const entry = reviewEntry(before, current, "cycle", revision, at);
      if (support.revision && action.kind === "end") entry.questionEffects = support.effects();
      entry.cycleId = event.cycle.id;
      entry.event = event;
      return { current, entry };
    });
  }
}
