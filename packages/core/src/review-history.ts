import type { CycleEvent } from "./cycle-data.js";
import { basisOf, evaluateReview, groupKey, type ReviewInput, type StoredReview, type StoredFinding, type StoredPointAnswer, type StoredGroupAnswer } from "./review.js";
import type { EnvChoice } from "./frame.js";
import type { Scope, Relation, Effect } from "./types.js";

/** Only the working review contains the text of external evidence (92). Its revision survives removal. */
export type EvidenceVersions = Record<string, { present: boolean; revision: number }>;
export type HistoricalReview = Omit<StoredReview, "outside" | "tests"> & { evidenceVersions: EvidenceVersions };

export function historicalReview(review: StoredReview, evidenceVersions: EvidenceVersions): HistoricalReview {
  const { outside: _private, tests: _tests, ...kept } = review;
  return { ...kept, evidenceVersions };
}

/** A missing evaluation means there was no confirmed plan. Never compute yesterday's validity from today's files. */
export function reviewAssessment(review: StoredReview, input: ReviewInput | null) {
  if (!input?.classification.fixed) return null;
  const { view, decisionReasons, verdictReasons, standard } = evaluateReview(review, input);
  const c = input.classification;
  return {
    standard, decisionReasons, need: c.need, hostile: c.hostile, answersHash: c.answersHash ?? null,
    environment: c.environment ? { key: c.environment.key, hash: c.environment.hash } : null,
    rule: { holds: view.rule.holds, blocking: view.rule.blocking, stale: view.rule.stale },
    points: view.points.map((p) => ({
      id: p.id, must: p.must, verdict: p.verdict, reasons: verdictReasons[p.id]!,
      basis: basisOf(p.id, input, review), answered: p.answered, newDeviation: p.newDeviation,
      ...(p.tests ? { tests: p.tests } : {}),
      openGroups: p.groups?.open ?? [],
    })),
    findings: view.findings.map(({ id, stale, earlier, fixed }) => ({ id, stale, earlier, ...(fixed !== undefined ? { fixed } : {}) })),
  };
}

export interface ReviewState {
  id: string;
  project: string;
  revision: number;
  at: string;
  name: string | null;
  trigger: "manual" | "darf" | "darfnicht";
  rules: number;
  lang: string;
  manifest: {
    readAt: string;
    git: string | null;
    files: { path: string; sha256: string; readable: boolean; kind: string; selected: boolean }[];
    gaps: { path: string; reason: string }[];
    scope: Scope;
    guidance: string[];
    docs: string[];
  };
  /** Missing on states written before the first viewer. Never infer older facts from current files. */
  details?: {
    relations: Relation[];
    effects: Effect[];
    unresolved: number;
    blind: string[];
    packages: { path: string; why: string }[];
    tests: string[];
    classification: { id: string; valueHash: string; status: string }[] | null;
    fixedAt: string | null;
    coverage: number | null;
  };
  frame: { threat: string | null; environment: EnvChoice | null; catalogueHash: string | null };
  overviewAt: string | null;
  pending: { challenge?: number; cycleId?: string; id: string; kind: string; points: string[]; group: string | null }[];
  assessment: ReturnType<typeof reviewAssessment>;
  result: HistoricalReview;
}

export function stateSummary(s: ReviewState) {
  const { id, revision, at, name, trigger } = s;
  return { id, revision, at, name, trigger, files: s.manifest.files.length, gaps: s.manifest.gaps.length,
    overview: s.overviewAt !== null, classified: s.assessment !== null, pending: s.pending.length,
    pendingChecks: s.pending.filter((j) => j.points.length).map(({ points, group, challenge }) => ({ points, group, ...(challenge ? { challenge } : {}) })),
    findings: s.result.findings.length, blocking: s.assessment?.rule.blocking.length ?? null,
    unjudged: s.assessment?.points.filter((p) => p.verdict === "offen" || p.verdict === "auto").length ?? null,
    stale: s.assessment?.points.filter((p) => p.reasons.length > 0).length ?? null,
  };
}

export interface ReviewEntry {
  questionEffects?: import("./review-support.js").QuestionEffect[];
  revision: number;
  at: string;
  cycleId?: string;
  event?: CycleEvent;
  challenge?: import("./challenge.js").ChallengeRecord;
  kind: "support" | "challenge" | "cycle" | "legacy" | "manual" | "verdict" | "bulk" | "finding" | "takeOver" | "withdraw" | "outside" | "docs" | "decide" | "answer" | "group" | "late" | "cancelled" | "stopped" | "failed";
  observations: StoredFinding[];
  removed: string[];
  answers: { point: string; answer: StoredPointAnswer | StoredGroupAnswer }[];
  verdicts: Record<string, StoredReview["verdicts"][string] | null>;
  decision?: StoredReview["decision"];
  evidence: EvidenceVersions;
  docs?: StoredReview["docsOut"];
  state?: ReviewState;
  job?: string;
  incomplete?: { points: string[]; group: string | null };
  lateReason?: "superseded" | "unverified" | "changed";
}

const keys = (a: object, b: object) => [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();

/** Record changes before the active lists lose their predecessors. Never infer an identity by title. */
export function reviewEntry(before: StoredReview, after: StoredReview, kind: ReviewEntry["kind"], revision: number, at: string): ReviewEntry {
  const old = new Map(before.findings.map((f) => [f.id, f]));
  const active = new Set(after.findings.map((f) => f.id));
  const answers: ReviewEntry["answers"] = [];
  for (const [point, answer] of Object.entries(after.answers)) if (before.answers[point] !== answer) answers.push({ point, answer });
  for (const [point, list] of Object.entries(after.groupAnswers ?? {})) {
    const earlier = new Map((before.groupAnswers?.[point] ?? []).map((a) => [groupKey(a.code), a]));
    for (const answer of list) if (earlier.get(groupKey(answer.code)) !== answer) answers.push({ point, answer });
  }
  return {
    kind, at, revision, answers,
    ...(before.tracking?.active ? { cycleId: before.tracking.active.id } : {}),
    observations: after.findings.filter((f) => {
      const was = old.get(f.id);
      return !was || was.v !== f.v || was.reason !== f.reason || was.at !== f.at || was.cited !== f.cited;
    }),
    removed: [...old.keys()].filter((id) => !active.has(id)),
    verdicts: Object.fromEntries(keys(before.verdicts, after.verdicts)
      .filter((id) => before.verdicts[id] !== after.verdicts[id]).map((id) => [id, after.verdicts[id] ?? null])),
    evidence: Object.fromEntries(keys(before.outside, after.outside)
      .filter((id) => before.outside[id] !== after.outside[id]).map((id) => [id, { present: !!after.outside[id], revision }])),
    ...(before.decision !== after.decision ? { decision: after.decision } : {}),
    ...(before.docsOut !== after.docsOut ? { docs: after.docsOut ?? {} } : {}),
  };
}

/** A timeline includes withdrawals, replaced open observations and changes of judgement. */
export function findingHistory(entries: readonly ReviewEntry[], revision: number) {
  const findings = new Map<string, StoredFinding>();
  return entries.filter((entry) => entry.revision <= revision).flatMap(({ revision, at, kind, observations, removed, challenge }) => {
    const actions: { revision: number; at: string; kind: ReviewEntry["kind"]; finding: StoredFinding; removed: boolean;
      challenge?: import("./challenge.js").ChallengeView }[] = observations.map((finding) => {
      findings.set(finding.id, finding);
      return { revision, at, kind, finding, removed: false };
    });
    if (challenge) {
      const finding = findings.get(challenge.finding);
      if (finding) actions.push({ revision, at, kind, finding, removed: false, challenge: {
        revision, at, status: challenge.status, stale: challenge.status === "late",
        ...("answer" in challenge ? { answer: challenge.answer } : {}),
      } });
    }
    for (const id of removed) {
      const finding = findings.get(id);
      if (finding) actions.push({ revision, at, kind, finding, removed: true });
    }
    return actions;
  });
}

/** Deterministic for JSON data. Ordering of arrays with semantic order is significant. */
export function reviewKey(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) => v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : v);
}
