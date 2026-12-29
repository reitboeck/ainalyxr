import { challengeViews, type ChallengeView } from "./challenge.js";
import type { Cycle, Proof } from "./cycle-data.js";
import type { cycleView } from "./cycles.js";
import type { FindingVerdict, ReviewInput, ReviewView } from "./review.js";
import type { ReviewEntry, ReviewState } from "./review-history.js";

type Live = NonNullable<ReturnType<typeof cycleView>>;
type Observation = Live["findings"][number];

export type Outcome = "fixed" | "stale" | "continued" | "confirmed" | "possible" | "checked" | "fresh"
  | "unclear" | "retired" | "unknown" | "inactive" | "none" | "partial" | "pending" | "unjudged";
export interface Observed {
  challenge?: ChallengeView;
  reason?: string; detail?: import("./finding.js").FindingDetail;
  n: number; v: FindingVerdict; text: string; at: string; comment: boolean; group: string | null;
  places: { path: string; lines: [number, number] | null; found?: [number, number]; status: string }[];
  active: boolean; blocked: boolean; omitted: string[];
  repair?: { revision: number; at: string; reason: string; proof: Proof; valid: boolean };
  check?: { area: string; limits: string; valid: boolean };
}
export interface FindingResult {
  n: number; point: string; kind: "previous" | "fresh" | "pending"; outcome: Outcome;
  candidates: number[]; observations: Observed[];
}

export interface CycleResult {
  tests?: { id: string; status: import("./test-evidence.js").TestStatus }[];
  version: 1;
  findings: FindingResult[];
  counts: { previous: number; fresh: number; pending: number; observations: number };
  coverage: Live["coverage"];
  running: { challenge?: number; points: string[]; group: string | null }[];
  rule: { holds: boolean; must: number; blocking: readonly string[]; stale: readonly string[] } | null;
  guidanceChanged: boolean | null;
  retired: string[];
}
export interface CycleReport {
  cycle: Cycle;
  revision: number;
  end: "end" | "darf" | "darfnicht" | null;
  at: string | null;
  reason: string | null;
  result: CycleResult | null;
  outstanding: string[];
}

/** A positive observation, human decision, manual check and AI coverage are independent.
 * A completed question, even with no findings, cannot by itself establish an absence. */
function outcome(rows: Observation[], kind: FindingResult["kind"], point: string,
  plan: Set<string> | null, task: NonNullable<Live["coverage"]>[number] | undefined): Outcome {
  if (!plan) return "unknown";
  if (!plan.has(point)) return "retired";
  if (!rows[0]!.applicable) return "unknown";
  if (rows.some((r) => r.recurrence === "confirmed")) return "confirmed";
  if (rows.some((r) => r.recurrence === "possible")) return "possible";
  if (rows.some((r) => r.continued)) return "continued";
  if (rows.some((r) => r.fixed === false && r.finding.v === "stimmt")) return "stale";
  if (rows.some((r) => r.fixed)) return "fixed";
  if (rows.some((r) => r.checked)) return "checked";
  if (rows.some((r) => r.checkStale)) return "unclear";
  if (kind === "pending") return "pending";
  if (rows.every((r) => !r.live)) return "inactive";
  if (kind === "fresh") return "fresh";
  if (rows.some((r) => r.notRepeated.length)) return "none";
  if (!task || task.status === "none") return "none";
  return task.status === "partial" ? "partial" : "unjudged";
}

/** Freeze the evaluation at the end of the cycle, without external text, source, runs or prompts.
 * Only explicit associations pool observations. Each original B number is listed once. */
export function cycleResult(live: Live, view: ReviewView | null, input: ReviewInput | null,
  entries: readonly ReviewEntry[], pending: ReviewState["pending"] = []): CycleResult {
  const { active, coverage } = live;
  const reference = entries.find((e) => e.state?.id === active.reference)!.state!;
  const plan = view && new Set(view.points.map((p) => p.id));
  const challenges = challengeViews(entries, view, input, active.id);
  const current = new Map(view?.findings.map((f) => [f.id, f]));
  const checks = new Map<string, { area: string; limits: string }>();
  for (const e of entries) {
    const a = e.event?.action;
    if (e.cycleId === active.id && a?.kind === "check") checks.set(a.finding, { area: a.area, limits: a.limits });
  }
  const byId = new Map(live.findings.map((r) => [r.finding.id, r]));
  const groups = new Map<string, Observation[]>();
  for (const row of live.findings) {
    const other = row.link?.target && byId.get(row.link.target);
    const id = other && other.finding.point === row.finding.point ? other.finding.id : row.finding.id;
    const group = groups.get(id) ?? [];
    group.push(row);
    groups.set(id, group);
  }
  const counts = { previous: 0, fresh: 0, pending: 0, observations: live.findings.length };
  const findings: FindingResult[] = [];
  for (const [id, rows] of groups) {
    const root = byId.get(id)!;
    const { point, n } = root.finding;
    const kind = root.candidates.length ? "pending" : root.previous ? "previous" : "fresh";
    counts[kind]++;
    rows.sort((a, b) => a.finding.n - b.finding.n);
    const observations = rows.map((r): Observed => {
      const f = r.finding, today = current.get(f.id), check = checks.get(f.id);
      const challenge = challenges.get(f.id)?.at(-1);
      return {
        ...(challenge ? { challenge } : {}),
        ...(f.reason ? { reason: f.reason } : {}), ...(f.detail ? { detail: f.detail } : {}),
        n: f.n, v: f.v, text: f.text, at: f.answerAt, comment: !!f.from, group: f.group ?? null,
        places: f.places.map(({ path, lines, status, found }) => ({ path, lines, status, ...(found ? { found } : {}) })),
        active: r.live, blocked: !!plan?.has(point) && r.live && f.v === "stimmt" && !r.fixed,
        omitted: r.notRepeated,
        ...(today?.repair ? { repair: { ...today.repair, valid: !!today.fixed } } : {}),
        ...(check ? { check: { ...check, valid: r.checked } } : {}),
      };
    });
    findings.push({ point, n, kind, observations, candidates: root.candidates.map((c) => byId.get(c)!.finding.n),
      outcome: outcome(rows, kind, point, plan, coverage?.find((p) => p.point === point)) });
  }
  const guidance = new Set(reference.manifest.guidance);
  const guidanceChanged = input ? guidance.size !== input.guidance.length || input.guidance.some((p) => !guidance.has(p)) ||
    reference.manifest.files.some((f) => guidance.has(f.path) && input.now.get(f.path) !== f.sha256) : null;
  const rule = view?.rule;
  const tests = view?.points.flatMap(p => p.tests ? [{ id: p.id, status: p.tests }] : []);
  return { version: 1, ...(tests?.length ? { tests } : {}), findings: findings.sort((a, b) => a.n - b.n), counts, coverage, guidanceChanged,
    running: pending.filter((j) => j.cycleId === active.id).map(({ points, group, challenge }) => ({ points, group, ...(challenge ? { challenge } : {}) })),
    rule: rule ? { holds: rule.holds, must: rule.must, blocking: rule.blocking, stale: rule.stale } : null,
    retired: plan ? reference.assessment?.points.flatMap((p) => plan.has(p.id) ? [] : [p.id]) ?? [] : [] };
}

/** A pre-report closure records an outstanding list only. Never fill gaps from today's review. */
export function closedReport(entry: ReviewEntry): CycleReport | null {
  const e = entry.event, a = e?.action;
  if (!e || !a || (a.kind !== "end" && a.kind !== "darf" && a.kind !== "darfnicht")) return null;
  return { cycle: e.cycle, revision: entry.revision, end: a.kind, at: entry.at, result: e.result ?? null,
    reason: a.kind === "end" ? a.reason : entry.decision?.reason ?? null, outstanding: e.outstanding ?? [] };
}
