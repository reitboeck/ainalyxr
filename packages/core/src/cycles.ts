import { usableResult, testRef } from "./test-evidence.js";
import { cycleResult } from "./cycle-report.js";
import { T } from "./i18n.js";
import { basisOf, DOC_POINTS, missingWithoutGap, reviewOf, type ReviewInput, type StoredReview, type StoredFinding,
  type ReviewPoint, type ReviewView, type Basis } from "./review.js";
import { reviewKey, type ReviewEntry, type EvidenceVersions } from "./review-history.js";
import type { Cycle, CycleAction, CycleEvent, Repair, Tracking } from "./cycle-data.js";

type Context = {
  pending?: import("./review-history.js").ReviewState["pending"];
  entries: readonly ReviewEntry[];
  evidence: EvidenceVersions;
  input: ReviewInput | null;
};

const reject = (): never => { throw new Error(T().review.refused.cycle); };
const noProof = (): never => { throw new Error(T().review.refused.proof); };
const material = (id: string, input: ReviewInput) => DOC_POINTS.includes(id) ? input.docs?.files ?? [] : input.scoped;
const hashes = (paths: Iterable<string>, input: ReviewInput): Basis =>
  Object.fromEntries([...new Set(paths)].sort().flatMap((p) => input.now.has(p) ? [[p, input.now.get(p)!]] : []));

function coverage(p: ReviewPoint, entries: readonly ReviewEntry[], cycle: Cycle, input: ReviewInput) {
  // Identity comes from an accepted entry in this cycle. The view already matched the
  // criterion and the files of today's groups, including a change in group numbering.
  // A valid whole answer covers today's scope even when a smaller model would split it.
  const groups = p.answer && !p.answer.stale.length ? [] : p.groups?.division ?? [];
  const outdated: { unit: string; files: string[]; criterion: boolean }[] = [];
  if (groups.length && p.answer?.change) outdated.push({ unit: p.id, ...p.answer.change });
  const tasks = groups.length ? groups.map((g) => ({ group: g.name, answer: g.answer }))
    : [{ group: null, answer: p.answer }];
  const gaps: string[] = [], carried: string[] = [], repeated: string[] = [], unseen: string[] = [];
  for (const { group, answer } of tasks) {
    const unit = group ?? p.id;
    if (!answer || answer.stale.length) {
      if (answer?.change) outdated.push({ unit, ...answer.change });
      gaps.push(unit);
      continue;
    }
    (answer.cycleId === cycle.id ? repeated : carried).push(unit);
    unseen.push(...answer.unseen);
    if (!DOC_POINTS.includes(p.id)) unseen.push(...input.guidanceCut ?? []);
    if (answer.deviation === "unklar") gaps.push(unit);
  }
  const interrupted: { kind: "cancelled" | "stopped" | "failed" | "late"; group: string | null; lateReason?: ReviewEntry["lateReason"] }[] = [];
  for (const e of entries) {
    if (e.kind === "late") {
      const answer = e.answers.find((a) => a.point === p.id)?.answer;
      if (answer) interrupted.push({ kind: "late", lateReason: e.lateReason, group: "group" in answer ? answer.group : null });
    } else if ((e.kind === "cancelled" || e.kind === "failed" || e.kind === "stopped") && e.incomplete?.points.includes(p.id)) {
      interrupted.push({ kind: e.kind, group: e.incomplete.group });
    }
  }
  const status: "none" | "partial" | "complete" = !repeated.length ? "none" : gaps.length || carried.length || unseen.length ? "partial" : "complete";
  return { point: p.id, status, gaps, outdated, carried, repeated, unseen: [...new Set(unseen)], interrupted };
}

/** A carried finding is not another hit. New observations stay distinct, even at identical places. */
export function cycleView(stored: StoredReview, ctx: Context, view: ReviewView | null) {
  const { entries, input, evidence } = ctx;
  const active = stored.tracking?.active;
  if (!active) return null;
  const reference = entries.find((e) => e.state?.id === active.reference)?.state ?? reject();
  const during = entries.filter((e) => e.cycleId === active.id);
  const links = new Map(stored.tracking!.links.map((l) => [l.observation, l]));
  const archived = new Map<string, StoredFinding>();
  for (const entry of entries) {
    if (entry.kind === "late") continue;
    for (const f of entry.observations) {
      archived.set(f.id, f);
    }
  }
  const plan = new Map(view?.points.map((p) => [p.id, p]));
  const former = new Map(reference.result.findings.map((f) => [f.id, f]));
  const all = new Map(former);
  for (const f of stored.findings) all.set(f.id, f);
  // Keep the original target visible after its open observation has been replaced.
  for (const link of links.values()) {
    const target = link.target && archived.get(link.target);
    if (target && all.has(link.observation) && !all.has(target.id)) all.set(target.id, target);
  }
  const current = new Map(view?.findings.map((f) => [f.id, f]));
  const criteria = new Map(reference.assessment?.points.map((p) => [p.id, p.basis.criterion]));
  const matches = (f: StoredFinding) => {
    if (!plan.has(f.point) || !input) return false;
    const criterion = input.criteria?.[f.point];
    if (former.has(f.id)) {
      if (!criteria.has(f.point) || criteria.get(f.point) !== criterion) return false;
    }
    return f.criterion === criterion || (f.criterion === undefined && former.has(f.id) &&
      reference.result.answers[f.point]?.criterion === criterion && reference.result.answers[f.point]?.at === f.answerAt);
  };
  const tasks = view && input ? view.points.filter((p) => !p.notAsked).map((p) => coverage(p, during, active, input)) : null;
  const targets = new Map<string, StoredFinding[]>();
  for (const f of all.values()) {
    if ((!former.has(f.id) && f.n >= active.firstNumber) || links.get(f.id)?.target || !matches(f)) continue;
    const list = targets.get(f.point) ?? [];
    list.push(f);
    targets.set(f.point, list);
  }
  const unresolved = new Set<string>();
  const checks = new Map<string, CycleEvent>();
  for (const e of during) if (e.event?.action.kind === "check") checks.set(e.event.action.finding, e.event);
  const rows = [...all.values()].map((f) => {
    const live = current.get(f.id);
    const link = links.get(f.id);
    const applicable = matches(f);
    const previous = former.has(f.id) || f.n < active.firstNumber;
    const candidates = !live || link || !applicable || (!live.recurrence && f.n < reference.result.nextFinding) ? [] :
      (targets.get(f.point) ?? []).filter((old) => old.n < f.n);
    for (const c of candidates) unresolved.add(c.id);
    const target = link?.target ? all.get(link.target) : null;
    const relevant = f.v !== "stimmtnicht" && f.v !== "unerheblich" && !live?.fixed;
    if (link?.target && live && f.n >= active.firstNumber && relevant) unresolved.add(link.target);
    const linked = target && matches(target) && applicable && live && relevant;
    const recurrence = live?.recurrence ?? null;
    const continued = !!linked && !recurrence && f.v === "stimmt" &&
      (f.n >= active.firstNumber || link!.revision > reference.revision);
    const proof = evidence[f.point];
    // Map places to today's file groups, never to an earlier group name. The reviewer
    // still decides whether the relevant context was covered.
    const task = tasks?.find((p) => p.point === f.point);
    const relevantGroups = plan.get(f.point)?.groups?.division.length ? input?.division?.filter((g) =>
      f.places.some((p) => g.files.includes(p.path))).map((g) => g.name) : undefined;
    const notRepeated = task?.repeated.includes(f.point) ? [] : relevantGroups?.filter((g) => !task?.repeated.includes(g)) ?? [];
    return { finding: f, previous, applicable, live: !!live, continued, notRepeated, fixed: live?.fixed ?? null,
      candidates: candidates.map((o) => o.id), link: link ?? null, recurrence,
      tests: plan.get(f.point)?.tests?.results.filter(usableResult).map(testRef) ?? [],
      external: proof?.present ? proof.revision : null };
  });
  const findings = rows.map((r) => {
    const id = r.finding.id;
    const check = checks.get(id);
    const canCheck = r.previous && r.applicable && !unresolved.has(id) && !r.fixed;
    const checked = !!check && canCheck && !!input && check.criterion === input.criteria?.[r.finding.point] &&
      reviewKey(check.files) === reviewKey(hashes(material(r.finding.point, input), input));
    return { ...r, canCheck, checked, checkStale: !!check && !checked };
  });
  return { active, findings, coverage: tasks };
}

/** Expose the journal of the cycle without manifests, prompts, source or external evidence text. */
function step(entry: ReviewEntry, numbers: Map<string, number>, earlierDocs: ReviewEntry["docs"]) {
  const docs = entry.docs;
  const changedDocs = docs ? [...new Set([...Object.keys(earlierDocs ?? {}), ...Object.keys(docs)])]
    .filter((path) => reviewKey(earlierDocs?.[path]) !== reviewKey(docs[path])) : [];
  return {
    challenge: entry.challenge && { n: entry.challenge.n, status: entry.challenge.status },
    kind: "step" as const, step: entry.kind, lateReason: entry.lateReason,
    observations: entry.observations.map(({ n, point, v, reason }) => ({ n, point, v, reason })),
    removed: entry.removed.flatMap((id) => numbers.has(id) ? [numbers.get(id)!] : []),
    points: Object.entries(entry.verdicts).map(([id, verdict]) => ({ id, v: verdict?.v ?? "offen", reason: verdict?.reason ?? "" })),
    answers: entry.answers.map(({ point, answer }) => ({ point, group: "group" in answer ? answer.group : null,
      deviation: answer.deviation, unseen: answer.unseen })),
    incomplete: entry.incomplete, evidence: Object.keys(entry.evidence), state: entry.state?.name,
    docs: changedDocs.map((path) => ({ path, reason: docs?.[path]?.reason ?? null })),
  };
}

export function cycleLog(entries: readonly ReviewEntry[]) {
  const numbers = new Map<string, number>();
  const cycles = new Map<string, Cycle>();
  const rows: { cycle: Cycle; at: string; revision: number; n?: number; target?: number; outstanding?: string[];
    action: CycleEvent["action"] | ReturnType<typeof step>; reason?: string }[] = [];
  let earlierDocs: ReviewEntry["docs"];
  for (const entry of entries) {
    const { at, revision, event, cycleId } = entry;
    for (const f of entry.observations) numbers.set(f.id, f.n);
    if (event) {
      const { action, cycle, outstanding } = event;
      cycles.set(cycle.id, cycle);
      const id = "observation" in action ? action.observation : "finding" in action ? action.finding : "";
      const n = numbers.get(id), target = action.kind === "link" && action.target ? numbers.get(action.target) : undefined;
      rows.push({ at, revision, action, cycle, ...(n ? { n } : {}), ...(target ? { target } : {}),
        ...(entry.decision ? { reason: entry.decision.reason } : {}), ...(outstanding ? { outstanding } : {}) });
    } else if (cycleId && cycles.has(cycleId)) {
      rows.push({ at, revision, cycle: cycles.get(cycleId)!, action: step(entry, numbers, earlierDocs) });
    }
    if (entry.docs) earlierDocs = entry.docs;
  }
  return rows;
}

export function closeCycle(stored: StoredReview, ctx: Context, action: Extract<CycleAction, { kind: "end" }> | { kind: "darf" | "darfnicht" }) {
  const { active, ...tracking } = stored.tracking ?? reject();
  if (!active) return reject();
  const view = ctx.input?.classification.fixed ? reviewOf(stored, ctx.input) : null;
  const summary = cycleView(stored, ctx, view)!;
  const outstanding = [
    ...(summary.coverage?.filter((p) => p.status !== "complete").map((p) => [p.point, ...p.gaps, ...p.carried].filter((v, i, a) => a.indexOf(v) === i).join(" · ")) ?? ["?"]),
    ...summary.findings.filter((r) => r.candidates.length || (r.live && !r.checked && !r.fixed && ["offen", "test"].includes(r.finding.v))).map((r) => "B" + r.finding.n),
  ];
  return { current: { ...stored, tracking }, event: { cycle: active, action, outstanding, result: cycleResult(summary, view, ctx.input, ctx.entries, ctx.pending) } };
}

export function changeCycle(stored: StoredReview, action: CycleAction, ctx: Context & {
  revision: number; at: string; id: string; lineExists: (path: string, line: number) => boolean;
}): { current: StoredReview; event: CycleEvent } {
  const { revision, at, entries, input } = ctx;
  const tracking: Tracking = stored.tracking ?? { links: [], repairs: [] };
  const cycle = tracking.active;
  if (action.kind === "start") {
    if (cycle || !entries.some((e) => e.state?.id === action.reference)) return reject();
    const active: Cycle = { id: ctx.id, reference: action.reference, revision, at, firstNumber: stored.nextFinding };
    return { current: { ...stored, tracking: { ...tracking, active }, decision: null }, event: { cycle: active, action } };
  }
  if (!cycle) return reject();
  if (action.kind === "end") return closeCycle(stored, ctx, action);
  const event: CycleEvent = { cycle, action };
  const result = (changes: Partial<Tracking>) => ({ current: { ...stored, tracking: { ...tracking, ...changes } }, event });
  if (action.kind === "unlink") {
    const link = tracking.links.find((l) => l.observation === action.observation) ?? reject();
    return result({ links: tracking.links.filter((l) => l !== link),
      repairs: tracking.repairs.map((r) => r.links.includes(link.revision) ? { ...r, invalid: true } : r) });
  }
  if (!input?.classification.fixed) return reject();
  const view = reviewOf(stored, input);
  const { findings } = cycleView(stored, ctx, view)!;
  const id = "observation" in action ? action.observation : action.finding;
  const row = findings.find((r) => r.finding.id === id) ?? reject();
  const f = row.finding;
  if (!row.applicable) return reject();
  if (action.kind === "link") {
    if (!row.candidates.length || (action.target !== null && !row.candidates.includes(action.target))) return reject();
    return result({ links: [...tracking.links, { observation: id, target: action.target, revision }] });
  }
  if (action.kind === "check") {
    if (!row.canCheck) return reject();
    event.files = hashes(material(f.point, input), input);
    const criterion = input.criteria?.[f.point];
    if (criterion) event.criterion = criterion;
    return result({});
  }
  if (!row.live || row.fixed || f.v !== "stimmt") return reject();
  const root = row.link?.target ?? id;
  const related = findings.filter((r) => r.live && r.applicable && r.finding.v === "stimmt" &&
    (r.finding.id === root || r.link?.target === root));
  const places = new Set(related.flatMap((r) => r.finding.places.map((p) => p.path)));
  const proof = action.proof;
  if (proof.kind === "test") {
    if (!row.tests.some(r => r.id === proof.id && r.version === proof.version)) return noProof();
  } else if (proof.kind === "external") {
    if (row.external !== proof.version || !stored.outside[f.point]) return noProof();
  } else if (proof.kind === "removed") {
    const cited = related.some(({ finding }) => finding.from?.path === proof.path ||
      (finding.cited && Object.hasOwn(finding.cited, proof.path)));
    if (!cited || !places.has(proof.path) || !missingWithoutGap(proof.path, input)) return noProof();
    // Callers are described in free text. Bind removal to the full code scope, including new callers.
    for (const path of input.scoped) places.add(path);
  } else {
    if (!material(f.point, input).includes(proof.path) || !input.now.has(proof.path) || !ctx.lineExists(proof.path, proof.line)) return noProof();
    places.add(proof.path);
  }
  const basis = basisOf(f.point, input, stored);
  basis.files = { ...basis.files, ...hashes(places, input) };
  const missing = [...places].filter((path) => !input.now.has(path));
  if (missing.some((path) => !missingWithoutGap(path, input))) return noProof();
  const repair: Repair = { firstNumber: stored.nextFinding, revision, at, reason: action.reason, proof, basis, missing,
    ...(proof.kind === "removed" ? { callers: [...input.scoped].sort() } : {}),
    links: related.flatMap((r) => r.link?.target ? [r.link.revision] : []),
    observations: related.map((r) => r.finding.id) };
  event.repair = repair;
  return result({ repairs: [...tracking.repairs, repair] });
}
