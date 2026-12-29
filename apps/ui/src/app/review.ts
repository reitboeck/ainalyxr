import { groupName, pointRef } from "./names.js";
import type { CheckGroup, Job, Classification, Environment, Estimate, Fit, FindingView, FindingVerdict, ReviewPoint, ReviewView, Summary, Verdict } from "./api.js";
import { T } from "./i18n/index.js";
import { placeIsOk } from "./places.js";

/**
 * Texts and order of the check points and the closing (stage 1). Everything here only arranges
 * what the service computed: which points apply, their verdicts, the release rule. Nothing is
 * decided here; "darf" is the user's, and ainalyxr only shows whether the rule holds.
 */

// Labels are read at call time from T(): the verdict, finding and group keys are stored values
// and stay German in every language; only what is shown follows the language.
export const verdictLabel = (v: Verdict): string => T().review.verdicts[v];
export const findingLabel = (v: FindingVerdict): string => T().review.findings[v];
/** The order of the buttons for a finding's verdict. */
export const FINDING_ORDER: readonly FindingVerdict[] = ["offen", "stimmt", "stimmtnicht", "test", "unerheblich"];

/** The catalogue's groups in their order; their titles are texts. */
export const GROUP_KEYS = ["GD", "CX", "MA", "MI", "NA", "LY", "DS", "DF", "RE", "SE", "SC", "TE", "UB", "EN"] as const;
export const groupTitle = (key: string): string => groupName(key);

/** A deviation as the answer form gives it ("ja", "nein" …); an unknown value is shown as it is. */
export const deviationText = (d: string): string => (T().review.deviations as Readonly<Record<string, string>>)[d] ?? d;
/** The protection need as stored ("normal", "hoch"); an unknown value is shown as it is. */
export const needText = (need: string): string => (T().review.needs as Readonly<Record<string, string>>)[need] ?? need;

/** Verdicts that count for the rule, as long as they are not stale. */
const COUNTS: readonly Verdict[] = ["erfuellt", "risiko", "na"];
/** Verdicts the user has given; "automatisch belegt" waits for the user's look. */
const JUDGED: readonly Verdict[] = ["erfuellt", "nicht", "na", "risiko"];
export const isJudged = (p: Pick<ReviewPoint, "verdict">) => JUDGED.includes(p.verdict);

export interface PointGroup {
  key: string; title: string;
  /** Mandatory points first, otherwise in the catalogue's order. */
  points: ReviewPoint[];
  /** Points of this group the classification does not make apply. */
  skipped: string[];
  /** Points that may be confirmed together now. */
  quiet: string[];
}

/** The plan by group; a group with no point that applies and none left out is not shown. */
export function pointGroups(view: Pick<ReviewView, "points">, classification: Pick<Classification, "points"> | null): PointGroup[] {
  const out: PointGroup[] = [];
  for (const key of GROUP_KEYS) {
    const title = groupTitle(key);
    const points = view.points.filter((p) => p.group === key);
    points.sort((a, b) => Number(b.must) - Number(a.must));
    const skipped = (classification?.points ?? []).filter((p) => !p.applies && (p.source === "zielumgebung" ? "EN" : p.id.slice(0, 2)) === key).map((p) => p.id);
    if (points.length === 0 && skipped.length === 0) continue;
    out.push({ key, title, points, skipped, quiet: points.filter((p) => p.unremarkable).map((p) => p.id) });
  }
  return out;
}

export function environmentQuestions(points: readonly ReviewPoint[], ids: readonly string[]) {
  const selected = new Set(ids);
  return points.filter(p => p.group === "EN" && selected.has(p.id)).map(p => ({ id: p.id, text: p.question }));
}

/** The estimate of one question about `n` points, from what one point costs and what each further one adds. */
export function askEstimate(ask: { one: Estimate; perPointInput: number; perPointOutput: number }, n: number): Estimate {
  const more = Math.max(0, n - 1);
  return { inputTokens: ask.one.inputTokens + more * ask.perPointInput, outputTokens: ask.one.outputTokens + more * ask.perPointOutput, outputBasis: ask.one.outputBasis };
}

export function fitOf(estimate: Estimate, limits: { context: number; output: number } | null): Fit {
  if (!limits) return "fits";
  if (estimate.inputTokens + estimate.outputTokens > limits.context) return "input_too_large";
  if (estimate.outputTokens > limits.output) return "output_too_large";
  return "fits";
}

/** A round of points asked together in one call (decision 84). */
export interface Round {
  key: string; title: string;
  /** The points of the round a model may be asked about now, fixed points first, in the plan's order. */
  points: string[];
  /** Of these, the ones without an answer for the files as they are now. */
  open: string[];
  /** Points of the round a question is running for. */
  running: string[];
}

/** An answer that holds for the files as they are now: the whole project's, or one for every group of today (decision 90). */
export const answeredNow = (p: Pick<ReviewPoint, "answer" | "answered">): boolean => p.answered ?? (p.answer !== null && p.answer.stale.length === 0);

/** What a question costs: one point, each further one, and where the code is asked in groups, each group's question about one point. */
export interface AskCosts { one: Estimate; perPointInput: number; perPointOutput: number; groups?: readonly CheckGroup[] | null }

/** The groups a question can go to: those whose question about one point fits (decision 90). */
export const fittingGroups = (ask: Pick<AskCosts, "groups">): CheckGroup[] => (ask.groups ?? []).filter((g) => g.fits);

/** Whether the code is asked in groups (decision 90); never for the documentation. */
export const grouped = (ask: Pick<AskCosts, "groups">): boolean => (ask.groups ?? []).length > 0;

/** The estimate of one group's question about `n` points. */
export const groupAsk = (ask: AskCosts, g: CheckGroup, n: number): Estimate => askEstimate({ one: g.one, perPointInput: ask.perPointInput, perPointOutput: ask.perPointOutput }, n);

/**
 * The groups a question about these points goes to (decision 90): today's groups that fit and in
 * which one of the points has no answer for the files as they are now; asked again, all that fit.
 * Where every point is answered in every group, all that fit.
 */
export function groupsToAsk(view: Pick<ReviewView, "points">, ask: Pick<AskCosts, "groups">, ids: readonly string[], again: boolean): string[] {
  const fit = fittingGroups(ask).map((g) => g.name);
  if (again) return fit;
  const open = fit.filter((name) => ids.some((id) => {
    const p = view.points.find((x) => x.id === id);
    return !p?.groups || p.groups.open.includes(name);
  }));
  return open.length > 0 ? open : fit;
}

/** How the latest call about a point in a group ended (decision 90), by point and group; an answer newer than it stands instead. */
export interface GroupEnd { status: Job["status"]; error: string; at: string }
export const groupEndKey = (point: string, group: string): string => `${point}\n${group}`;

export function groupEnds(jobs: readonly Pick<Job, "kind" | "group" | "points" | "status" | "error" | "startedAt">[]): Map<string, GroupEnd> {
  const out = new Map<string, GroupEnd>();
  for (const j of jobs) {
    if (j.kind !== "check" || !j.group || j.status === "running") continue;
    for (const p of j.points ?? []) {
      const key = groupEndKey(p, j.group);
      const before = out.get(key);
      if (!before || before.at < j.startedAt) out.set(key, { status: j.status, error: j.error ?? "", at: j.startedAt });
    }
  }
  return out;
}

/** The estimates of the calls of a question in groups, one per group, and their sum. */
export function groupCalls(ask: AskCosts, names: readonly string[], n: number): { calls: Estimate[]; sum: Estimate } {
  const calls = fittingGroups(ask).filter((g) => names.includes(g.name)).map((g) => groupAsk(ask, g, n));
  const sum = calls.reduce<Estimate>((a, e) => ({ inputTokens: a.inputTokens + e.inputTokens, outputTokens: a.outputTokens + e.outputTokens, outputBasis: e.outputBasis }), { inputTokens: 0, outputTokens: 0, outputBasis: ask.one.outputBasis });
  return { calls, sum };
}

/** The rounds in their order. A point no model is asked about, or one asked only on its own, is in none. */
export function pointRounds(view: Pick<ReviewView, "points">, busy: (id: string) => boolean): Round[] {
  const byKey = new Map<string, { round: NonNullable<ReviewPoint["round"]>; points: ReviewPoint[] }>();
  for (const p of view.points) {
    if (!p.round || p.notAsked) continue;
    const entry = byKey.get(p.round.key) ?? { round: p.round, points: [] };
    entry.points.push(p);
    byKey.set(p.round.key, entry);
  }
  const statement = (p: ReviewPoint) => p.group === "GD";
  return [...byKey.values()]
    .sort((a, b) => a.round.order - b.round.order || a.round.key.localeCompare(b.round.key))
    .map(({ round, points }) => {
      const ordered = [...points.filter((p) => !statement(p)), ...points.filter(statement)];
      const free = ordered.filter((p) => !busy(p.id));
      return {
        key: round.key, title: round.title,
        points: free.map((p) => p.id),
        open: free.filter((p) => !answeredNow(p)).map((p) => p.id),
        running: ordered.filter((p) => busy(p.id)).map((p) => p.id),
      };
    });
}

/**
 * How many points one call can take by the estimate; 0 where not even one fits. Without limits,
 * every point. In groups (decision 90), as many as the largest group that fits takes; 0 where none fits.
 */
export function perCall(ask: AskCosts, limits: { context: number; output: number } | null, n: number): number {
  if (!limits) return n;
  if (grouped(ask)) {
    const fit = fittingGroups(ask);
    return fit.length === 0 ? 0 : Math.min(...fit.map((g) => perCall({ one: g.one, perPointInput: ask.perPointInput, perPointOutput: ask.perPointOutput }, limits, n)));
  }
  let k = 0;
  while (k < n && fitOf(askEstimate(ask, k + 1), limits) === "fits") k += 1;
  return k;
}

/** Points asked with the documentation in place of the code, on their own (decision 88). */
export const DOC_POINTS: readonly string[] = ["DO1", "DO2"];

/** Points cut into calls of at most `max`, in even parts and in order; nothing where not one point fits. */
export function chunks(ids: readonly string[], max: number): string[][] {
  if (ids.length === 0 || max <= 0) return [];
  const parts = Math.ceil(ids.length / max);
  const size = Math.ceil(ids.length / parts);
  const out: string[][] = [];
  for (let i = 0; i < ids.length; i += size) out.push(ids.slice(i, i + size));
  return out;
}

/** The files a point's facts and findings cite: notes at them stand at the point. */
export function citedFiles(p: Pick<ReviewPoint, "facts" | "findings">): string[] {
  return [...new Set([...p.facts.flatMap((e) => e.places.map((x) => x.path)), ...p.findings.flatMap((f) => f.places.map((x) => x.path))])].sort();
}

/** The short tag beside a place; what happened and what one can do stand beside it (`placeSays`). */
export const placeStatus = (status: string): string => {
  const t = T().review.placeStatus;
  return placeIsOk(status) ? t.ok
    : status === "bad_file" ? t.badFile
      : status === "bad_lines" ? t.lines
        : status === "malformed" ? t.malformed
          : status === "quote_within_5_lines" ? t.near
            : status === "quote_elsewhere_in_file" ? t.elsewhere
              : t.missing;
};
/** Earlier confirmed findings still block the point until the reviewer confirms a fix. */
export function onSheet(f: FindingView): boolean {
  return !f.fixed && (f.v === "stimmt" || (!f.earlier && (f.v === "offen" || f.v === "test")));
}

/** Facts about the call and the quote, work on the observation and the human
 * judgement stay independent. A failed countercheck never alters the original. */
export function findingStatus(f: FindingView, row?: import("./api.js").Observation) {
  const t = T().cycles;
  const work: string[] = [];
  if (f.repair) work.push(f.fixed ? t.fixed : t.stale);
  if (row?.checked || row?.checkStale) work.push(row.checked ? t.checked : t.staleCheck);
  if (row?.candidates.length) work.push(t.pending);
  if (row?.link) work.push(row.link.target === null ? t.separateDone : t.linked);
  if (row?.continued) work.push(t.continued);
  const hits = f.places.filter((p) => placeIsOk(p.status)).length;
  return {
    execution: f.from ? t.comments : t.challenge.done,
    evidence: f.stale ? t.challenge.stale : f.places.length ? t.stations.quotes(hits, f.places.length) : t.stations.noQuote,
    work: work.join(" · ") || t.stations.noWork,
    judgement: findingLabel(f.v),
  };
}

export const placeOk = placeIsOk;

/** Who a verdict is given by; nothing here knows persons, only what the rule asks for. */
export function roleText(need: string): string {
  return need === "hoch" ? T().review.roleHigh : T().review.roleNormal;
}

export function dateText(iso: string | null): string {
  if (!iso) return T().review.noDate;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : T().review.clock(d.toLocaleString(T().common.locale, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }));
}

export const decisionLabel = (v: "darf" | "darfnicht" | null): string => T().review.decisions[v ?? "none"];

/** How far the review is, in one line for the status bar. */
export function reviewShort(view: Pick<ReviewView, "points" | "rule" | "decision">): string {
  const judged = view.points.filter(isJudged).length;
  const d = view.decision;
  return T().review.short(judged, view.points.length, view.rule.holds, d?.v ?? null, (d?.stale.length ?? 0) > 0);
}

/** The rule in words, for the side and the closing. */
export function ruleLines(view: Pick<ReviewView, "rule">): { head: string; counts: string } {
  const r = view.rule;
  const c = r.counts;
  const open = c.offen + c.auto;
  const t = T().review;
  return {
    head: r.holds ? t.ruleHolds : t.ruleNotHolds,
    // A stale verdict is counted as what it says and named again: it does not count for the rule.
    counts: [t.counts.met(c.erfuellt), t.counts.risk(c.risiko), t.counts.notMet(c.nicht), t.counts.open(open), ...(c.na ? [t.counts.na(c.na)] : []), ...(r.stale.length ? [t.counts.stale(r.stale.length)] : [])].join(" · "),
  };
}

export const ruleText = (): string => T().review.ruleText;
/** Whether the guidance is split and accepted for the files as they are (stage 2, decision 69). */
export type GuidanceState = "keine" | "angenommen" | "veraltet";
export function guidanceState(split: Summary["split"] | undefined): GuidanceState {
  const view = split?.view;
  return !view?.accepted ? "keine" : view.current ? "angenommen" : "veraltet";
}
export const ruleLimits = (state: GuidanceState = "keine"): string => T().review.ruleLimits(state === "angenommen");

/** One part of the check sheet: a heading and its lines, the same in the app and in the report. */
export interface SheetPart { title: string; lines: string[] }

const trim = (text: string) => text.replace(/[.\s]+$/, "");
const nameOf = (p: Pick<ReviewPoint, "id" | "must">) => `${pointRef(p.id)}${p.must ? T().review.sheet.must : ""}`;

/**
 * The check sheet in the order decided (decision 35): classification, assumptions and
 * state; findings that hold or are open; points not met or open, with what is missing; judged
 * points, residual risks with what stood before; what was not checked.
 */
export function sheetOf(view: ReviewView, s: Pick<Summary, "threat" | "state" | "frame"> & Partial<Pick<Summary, "split">>, c: Pick<Classification, "points" | "fixed" | "need"> & Partial<Pick<Classification, "environment">>): SheetPart[] {
  const t = T().review;
  const threat = s.threat === "feindliche-quelle" ? t.threats["feindliche-quelle"] : t.threats["ki-fehler"];
  const head = [
    t.sheet.state(c.need === null ? null : needText(c.need), threat, s.state, c.fixed ? dateText(c.fixed.at) : null),
    t.sheet.checkedFor(s.frame.label),
    ...(s.threat !== "feindliche-quelle" ? [t.sheet.onlyAiErrors] : []),
    roleText(view.need) + ".",
    ...view.points.filter((p) => p.newDeviation).map((p) => `${pointRef(p.id)} · ${t.newDeviation}`),
  ];
  const open = view.findings.filter(onSheet);
  const findings = open.map((f) => t.sheet.finding(f.n, pointRef(f.point), findingLabel(f.v), f.stale, trim(f.text), f.from?.path ?? null)
    + (f.earlier ? " · " + t.handover.earlier : "") + (f.reason ? " · " + f.reason : ""));
  const notMet = view.points.filter((p) => !COUNTS.includes(p.verdict) || p.stale.length > 0);
  const missing = notMet.map((p) => t.sheet.missingLine(nameOf(p), verdictLabel(p.verdict), p.stale.length > 0, p.missing || t.sheet.yourVerdict)
    + (p.stored?.reason && !p.stored.bulk ? " · " + verdictLabel(p.stored.v) + " · " + p.stored.reason : ""));
  const judged = view.points.filter((p) => COUNTS.includes(p.verdict) && p.stale.length === 0);
  const judgedLines = judged.map((p) => {
    const st = p.stored;
    const prev = p.verdict === "risiko" && st?.prev ? verdictLabel(st.prev.v) : null;
    return t.sheet.judgedLine(nameOf(p), verdictLabel(p.verdict), prev, !!st?.bulk, st?.reason && !st.bulk ? trim(st.reason) : null, st ? dateText(st.at) : null);
  });
  const skipped = c.points.filter((p) => !p.applies).map((p) => p.id);
  // A point asked in groups has no answer for the whole point; its groups without an answer are named (decision 90).
  const unasked = view.points.filter((p) => !p.notAsked && p.answer === null && !p.groups?.division.some((r) => r.answer) && !p.groups?.former.length).map((p) => p.id);
  const partly = view.points.filter((p) => !p.notAsked && p.answer === null && (p.groups?.open.length ?? 0) > 0 && !unasked.includes(p.id));
  const notChecked = [
    skipped.length ? t.sheet.notApplying(skipped.map(pointRef).join(" · ")) : t.sheet.allApply,
    t.sheet.guidance(guidanceState(s.split), (s.split?.view?.files ?? []).filter((f) => !f.excluded).reduce((n, f) => n + f.uncoveredLines, 0), (s.split?.view?.statements ?? []).filter((x) => x.struck).length),
    t.sheet.nothingRun,
    ...(unasked.length ? [t.sheet.notAsked(unasked.map(pointRef).join(" · "))] : []),
    ...partly.map((p) => t.sheet.groupsOpen(pointRef(p.id), p.groups!.open.join(", "))),
    ...view.former.map((f) => t.sheet.former(pointRef(f.id), verdictLabel(f.verdict.v))),
  ];
  const none = [t.sheet.none];
  return [
    { title: t.sheet.head, lines: head },
    { title: t.sheet.findings, lines: findings.length ? findings : none },
    { title: t.sheet.missing, lines: missing.length ? missing : none },
    { title: t.sheet.judged(judged.length), lines: judgedLines.length ? judgedLines : none },
    { title: t.sheet.notChecked, lines: notChecked },
    { title: t.sheet.environment, lines: environmentLines(c.environment ?? s.frame.environment ?? null) },
  ];
}

/**
 * The target environment in the check sheet and the report (decision 74): which catalogue, the
 * picture and where the project stands in it, and what was read against it. As facts and the
 * user's statement; no verdict, and nothing of it goes to a model.
 */
export function environmentLines(env: Environment | null): string[] {
  const t = T().review.sheet;
  if (env === null) return [t.envNone];
  const lines = [env.builtIn ? t.envBuiltIn(env.name, env.version) : t.envCatalogue(env.name, env.version, env.file, env.hash.slice(0, 16), env.owner)];
  if (!env.builtIn) lines.push(t.envPoints(env.tighten.length, env.own.length));
  const pic = env.picture;
  if (pic === null) {
    if (!env.builtIn) lines.push(t.envNoPicture);
  } else {
    lines.push(t.envPicture(pic.zones.length, pic.nodes.length, pic.ways.length));
    const node = pic.position ? pic.nodes.find((n) => n.id === pic.position?.node) : undefined;
    if (pic.lost !== null) lines.push(trim(pic.lost) + ".");
    else if (node === undefined) lines.push(t.envUnset);
    else {
      const service = pic.position?.service ? node.services.find((x) => x.id === pic.position?.service) : undefined;
      lines.push(t.envAt(node.name, service ? `${service.name} (${service.protocol} ${service.port})` : null));
      lines.push(...pic.out.map((row) => t.envOut(row.protocol, row.target, row.count, trim(row.text))));
      if (pic.inbound.state !== "unset") lines.push(t.envIn(pic.inbound.title, trim(pic.inbound.text)));
      if (pic.idle.length > 0) lines.push(t.envIdle(pic.idle.join(", ")));
    }
  }
  lines.push(...env.own.filter((p) => p.state === "hit" || p.state === "none").map((p) => t.envRule(p.id, trim(p.result))));
  lines.push(t.envLimit);
  return lines;
}
