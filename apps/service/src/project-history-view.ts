import { basename, join } from "node:path";
import {
  challengeViews, closedReport, cycleLog, cycleResult, cycleView, reviewOf,
  type CycleReport, type ReviewEntry, type ReviewInput, type ReviewSection, type ReviewState, type ReviewView,
} from "@ainalyxr/core";
import { evidenceAt, journalSummary, type Journal } from "./review-store.js";
import type { FollowUps } from "./model-results.js";
import type { checkCosts } from "./review-questions.js";
import { S } from "./texts/index.js";

/** Only one journal read per summary. Keep a failed read visible throughout, even if another host repairs it. */
export function reviewState(dir: string, journal: Journal | Error, input: ReviewInput,
  costs: ReturnType<typeof checkCosts>, questions: FollowUps) {
  const fixed = input.classification.fixed !== null;
  const docs = input.docs ?? { files: [], out: [] };
  const followUps = fixed ? questions.items.filter((x) => x.anchor.kind === "befund") : [];
  const followUpsError = fixed ? questions.error : null;
  let view: ReviewView | null = null;
  let error: string | null = null;
  if (fixed) {
    try {
      if (journal instanceof Error) throw journal;
      view = reviewOf(journal.current, input);
      const checks = challengeViews(journal.entries, view, input);
      for (const f of view.findings) {
        const list = checks.get(f.id);
        if (list) f.challenges = list;
      }
    } catch (e) {
      view = null;
      error = S().project.reviewNotShown((e as Error).message, join(dir, "review.json"));
    }
  }
  return { view, error, ...costs, docs, followUps, followUpsError };
}

/** A closed cycle always uses the recorded result. Only the live cycle considers today's pending jobs. */
export async function historySection(
  dir: string, journal: Journal | Error, basis: string, input: ReviewInput | null, view: ReviewView | null,
  selected: string | undefined, pending: (entries: readonly ReviewEntry[]) => Promise<ReviewState["pending"]>,
): Promise<ReviewSection> {
  if (journal instanceof Error) {
    if (selected) throw new Error(S().project.historyConflict);
    return {
      history: { project: basename(dir), revision: 0, states: [], basis: "", error: journal.message, legacy: false },
      cycle: null, cycles: [], cycleReport: null,
    };
  }
  const { current, entries } = journal;
  const cycle = cycleView(current, { input, entries, evidence: evidenceAt(entries) }, view);
  let cycleReport: CycleReport | null = null;
  if (cycle && (!selected || cycle.active.id === selected)) {
    const result = cycleResult(cycle, view, input, entries, await pending(entries));
    cycleReport = { cycle: cycle.active, result, revision: entries.length, at: null, reason: null, end: null, outstanding: [] };
  } else {
    const last = entries.findLast((e) => (!selected || e.cycleId === selected) && !!closedReport(e));
    if (last) cycleReport = closedReport(last);
  }
  if (selected && !cycleReport) throw new Error(S().project.historyConflict);
  return { ...(journal.support.revision ? { support: journal.support.summary() } : {}),
    cycle, cycles: cycleLog(entries), cycleReport, history: journalSummary(dir, journal, basis) };
}
