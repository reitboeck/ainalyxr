import { randomUUID } from "node:crypto";
import {
  parseAnswer, readChallenge, readCheckAnswer, reviewEntry, reviewKey, withAnswers, withGroupAnswers,
  type ReviewEntry, type StoredReview,
} from "@ainalyxr/core";
import type { ChallengeQuestion } from "./challenge.js";
import type { CheckQuestion, QuestionContext } from "./review-questions.js";
import { updateJournal } from "./review-store.js";

export type ReviewQuestion = CheckQuestion | ChallengeQuestion;
export type QuestionJournal = Pick<QuestionContext, "current" | "entries">;

interface ReviewReader {
  verifyFiles(): Promise<void>;
  workingReview(current: StoredReview): Promise<Pick<QuestionContext, "input" | "basis">>;
  challenge(finding: string, journal: QuestionJournal): Promise<ChallengeQuestion>;
}

/** An attempt belongs to its original cycle even when it finishes after that cycle ended. */
function identify(entry: ReviewEntry, id: string, cycleId: string | undefined) {
  entry.job = id;
  if (cycleId) entry.cycleId = cycleId;
  else delete entry.cycleId;
}

/** Never store discarded content. A failed countercheck is not a gap in point coverage. */
export async function recordIncomplete(dir: string,
  job: { id: string; cycleId?: string; points?: string[]; group?: string; challenge?: ChallengeQuestion["target"] },
  outcome: "cancelled" | "failed" | "stopped"): Promise<void> {
  await updateJournal(dir, undefined, null, async ({ current }, at, revision) => {
    const entry = reviewEntry(current, current, outcome, revision, at);
    identify(entry, job.id, job.cycleId);
    if (job.challenge) {
      entry.kind = "challenge";
      entry.challenge = { ...job.challenge, status: outcome === "cancelled" ? "cancelled" : "failed" };
    } else entry.incomplete = { points: job.points ?? [], group: job.group ?? null };
    return { current, entry };
  });
}

/** An answer for another group does not replace this group's answer. An intervening whole
 * answer supersedes all of them. The initial legacy entry only describes earlier work. */
function superseded(later: readonly ReviewEntry[], entry: ReviewEntry): boolean {
  return later.some((e) => (e.kind === "answer" || e.kind === "group") && e.answers.some(({ point, answer }) =>
    entry.answers.some((a) => point === a.point && (!("code" in answer && "code" in a.answer) ||
      reviewKey(answer.code) === reviewKey(a.answer.code)))));
}

/** Parse against the exact text sent, outside the write lock. Apply against the latest
 * review inside it, so an unrelated verdict or saved state is preserved. */
export async function recordAnswer(dir: string, id: string, question: ReviewQuestion, text: string,
  run: { at: string }, reader: ReviewReader): Promise<boolean> {
  const texts = new Map(question.sent.map(({ entry, text }) => [entry.path, text]));
  const raw = parseAnswer(text);
  const result = question.kind === "challenge"
    ? { kind: "challenge" as const, question, answer: readChallenge(raw, texts) }
    : { kind: "check" as const, question, answer: readCheckAnswer(raw, question.asked, texts) };
  const { origin } = question;
  let historyOnly = false;
  await updateJournal(dir, undefined, null, async (journal, at, revision) => {
    const { current } = journal;
    const later = journal.entries.slice(origin.revision);
    // Comparing ids alone misses a complete cycle that started and ended during the call.
    const switched = origin.cycleId !== current.tracking?.active?.id || later.some((e) => e.event?.action.kind === "start");

    if (result.kind === "challenge") {
      const { target, key, files, context } = result.question;
      historyOnly = switched || later.some((e) => e.challenge?.finding === target.finding && e.challenge.status === "done");
      if (!historyOnly) {
        try {
          await reader.verifyFiles();
          historyOnly = (await reader.challenge(target.finding, journal)).key !== key;
        } catch {
          historyOnly = true;
        }
      }
      const entry = reviewEntry(current, current, "challenge", revision, at);
      identify(entry, id, origin.cycleId);
      entry.challenge = { ...target, status: historyOnly ? "late" : "done", answer: result.answer, files, context, run };
      return { current, entry };
    }

    const { group, state, criteria, sent, docs } = result.question;
    const { basis, input } = await reader.workingReview(current);
    const files = Object.fromEntries(sent.map(({ entry }) => [entry.path, entry.sha256]));
    const ctx = { at: run.at, files, state, run, newId: randomUUID, criteria };
    const next = group
      ? withGroupAnswers(current, result.answer, { ...ctx, group: group.name, code: group.files })
      : withAnswers(current, result.answer, ctx);
    const entry = reviewEntry(current, next, group ? "group" : "answer", revision, at);
    identify(entry, id, origin.cycleId);
    const replaced = superseded(later, entry);
    const verified = await reader.verifyFiles().then(() => true, () => false);
    if (!switched && !replaced && verified && input?.classification.fixed && basis === result.question.basis &&
        (docs === null || reviewKey(input.docs?.files) === docs) &&
        entry.answers.every(({ point, answer }) => input.criteria?.[point] === answer.criterion)) {
      return { current: next, entry };
    }

    // A historical answer reserves its new B numbers but cannot retire live observations.
    historyOnly = true;
    entry.kind = "late";
    entry.lateReason = replaced ? "superseded" : !verified ? "unverified" : "changed";
    for (const { answer } of entry.answers) {
      if (origin.cycleId) answer.cycleId = origin.cycleId;
      else delete answer.cycleId;
    }
    entry.removed = [];
    entry.observations = entry.observations.filter((f) => f.n >= current.nextFinding);
    return { current: { ...current, nextFinding: next.nextFinding }, entry };
  });
  return historyOnly;
}
