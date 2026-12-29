import { pointName, planName } from "./names.js";
import { partName } from "./api.js";
import type { Environment, FileRow, Overview, ReviewPoint, Summary } from "./api.js";
import { targetName } from "./interview.js";
import { T } from "./i18n/index.js";
import { GROUP_KEYS, verdictLabel } from "./review.js";
import { breaksOf, type ExplainState } from "./layout.js";

/**
 * The one place that says how the review goes on. Nothing here starts anything: it names the
 * step, says in a sentence where the user stands and offers the action that comes next.
 * Every model call it offers still goes through the question before the call.
 *
 * Reading a file in depth is an offer, never the next step: the classification builds on the
 * overview alone, so nothing here leads from file to file or counts towards "all explained".
 */

/** "zu": a place read that stands against the target environment. A comparison of names, like a fact, but against the catalogue's or the situation's rule. */
export interface Reason { kind: "fact" | "ai" | "zu"; text: string }
/** A file one may want to read in depth, with why. `line` is where the first reason points. */
export interface Proposal { path: string; line: number; reasons: Reason[]; explained: FileRow["explained"] }
export interface Proposals {
  list: Proposal[];
  /** Named by a reason, but not to be explained: not in scope, or not a file ainalyxr has read. */
  outOfScope: string[]; unknown: string[];
}

const firstLine = (zeilen: unknown) => Number(/\d+/.exec(String(zeilen ?? ""))?.[0] ?? 1);

/**
 * Files offered for a closer look, from what is already known: contradictions to the claimed layers
 * and outward effects by the name list are facts; entries of functions and what talks to the
 * outside are claims of the overview. The order is a choice, not a ranking of risk: files
 * where something read stands against the target environment first, then files with a
 * contradiction, then by the number of reasons, facts before claims.
 *
 * The environment names at most three places per point; a file beyond those is not listed
 * for that reason, and the page says so.
 */
export function depthProposals(files: readonly FileRow[], overview: Pick<Overview, "answer" | "layers"> | null, environment: Pick<Environment, "own" | "picture"> | null = null, marked: ReadonlySet<string> = new Set()): Proposals {
  const rows = new Map(files.map((f) => [f.path, f]));
  const found = new Map<string, { line: number; reasons: Reason[] }>();
  const outOfScope = new Set<string>();
  const unknown = new Set<string>();
  const add = (path: string | undefined, line: number, reason: Reason) => {
    if (!path) return;
    const row = rows.get(path);
    if (!row) return void unknown.add(path);
    if (!row.inScope || row.kind === "binary") return void outOfScope.add(path);
    const entry = found.get(path) ?? { line, reasons: [] };
    if (!entry.reasons.some((r) => r.text === reason.text)) entry.reasons.push(reason);
    found.set(path, entry);
  };

  const against = new Set<string>();
  for (const point of environment?.own ?? []) {
    if (point.state !== "hit") continue;
    for (const at of point.places) { add(at.path, at.line, { kind: "zu", text: T().shell.reasons.againstPoint(point.id, point.text) }); against.add(at.path); }
  }
  for (const row of environment?.picture?.out ?? []) {
    if (row.state !== "none" && row.state !== "via") continue;
    for (const at of row.places) { add(at.path, at.line, { kind: "zu", text: T().shell.reasons.noDirectRoute(row.protocol, row.target) }); against.add(at.path); }
  }

  const breaks = new Map<string, { line: number; count: number }>();
  // A layer break marked irrelevant is no reason to look (decision 85).
  for (const b of breaksOf(overview, marked)) breaks.set(b.from, { line: breaks.get(b.from)?.line ?? b.line, count: (breaks.get(b.from)?.count ?? 0) + 1 });
  for (const [path, b] of breaks) add(path, b.line, { kind: "fact", text: T().shell.reasons.breaks(b.count) });
  for (const f of files) if (f.effects.length > 0) add(f.path, 1, { kind: "fact", text: T().shell.reasons.effects(f.effects.join(", ")) });
  for (const fn of overview?.answer.L2 ?? []) add(fn.einstieg?.datei, firstLine(fn.einstieg?.zeilen), { kind: "ai", text: T().shell.reasons.entry(fn.funktion) });
  for (const out of overview?.answer.L8 ?? []) {
    for (const at of out.fundstellen ?? []) add(at.datei, firstLine(at.zeilen), { kind: "ai", text: T().shell.reasons.outward([out.art, out.gegenstelle].filter(Boolean).join(", ")) });
  }

  const facts = (p: Proposal) => p.reasons.filter((r) => r.kind === "fact").length;
  const list = [...found.entries()].map(([path, e]): Proposal => ({ path, line: e.line, reasons: e.reasons, explained: rows.get(path)?.explained ?? null }));
  list.sort((a, b) => Number(against.has(b.path)) - Number(against.has(a.path)) || Number(breaks.has(b.path)) - Number(breaks.has(a.path)) || b.reasons.length - a.reasons.length || facts(b) - facts(a) || a.path.localeCompare(b.path));
  return { list, outOfScope: [...outOfScope].sort(), unknown: [...unknown].sort() };
}

export type ActionId = "frame" | "triage" | "overview" | "parts" | "synthesis" | "read" | "explain" | "proposals" | "progress" | "classify" | "bulk" | "fix" | "unfix" | "env" | "review" | "close" | "report" | "scopePlan" | "point" | "setting";
export interface Action { id: ActionId; label: string; names?: string[];
  /** Shown, but not to be had yet; the text beside it says what is missing. */
  disabled?: boolean;
}
export interface Next {
  /** The step of the review this belongs to, as the line above names it. A value, not a label: `T().shell.steps` names it. */
  step: "Rahmen" | "Sichtung" | "Lagebild" | "Einstufung" | "Prüfpunkte" | "Abschluss";
  text: string;
  primary: Action | null;
  others: Action[];
}

/** Where the frame's page leads on once both questions are answered: the step that is next, and the page it is done on. */
export function onward(step: Next["step"]): { label: string; key: "triage" | "overview" | "classify" | "review" | "close" } | null {
  const on = T().shell.next.onward;
  if (step === "Rahmen") return null;
  if (step === "Sichtung") return { label: on.triage, key: "triage" };
  if (step === "Lagebild") return { label: on.overview, key: "overview" };
  if (step === "Prüfpunkte") return { label: on.review, key: "review" };
  if (step === "Abschluss") return { label: on.close, key: "close" };
  return { label: on.classify, key: "classify" };
}

export interface NextInput {
  summary: Pick<Summary, "threat" | "plan" | "overview" | "classification" | "frame" | "review"> & Partial<Pick<Summary, "split" | "support">>;
  proposals: Proposals;
  /** The file in front, when the file tab is; and whether it can be explained. */
  file: { path: string; state: ExplainState; busy: boolean } | null;
  tab: "status" | "frame" | "start" | "overview" | "file" | "classify" | "env" | "review" | "close";
  running: readonly { kind: string; target: string }[];
  /** The check point open on the check points page, if one is. */
  point?: string | null;
}

const leaf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** What comes next, from what is stored and what is in front. One primary action at most. */
export function nextStep(input: NextInput): Next {
  const { summary: s, file, tab, running } = input;
  const t = T().shell.next;
  const progress: Action = { id: "progress", label: t.progress };
  const explain: Action | null = file && (file.state === "can" || file.state === "stale") && !file.busy
    ? { id: "explain", label: file.state === "stale" ? t.renewComment(leaf(file.path)) : t.haveCommented(leaf(file.path)) } : null;
  const plus = (...actions: (Action | null | false)[]) => actions.filter((a): a is Action => !!a);

  const lacking = [...(s.frame.choice === null ? [t.lackEnvironment] : []), ...(s.threat === null ? [t.lackThreat] : [])];
  if (lacking.length > 0) {
    // Nothing is offered that would set the frame from here: both decisions are made on its page, where what was read stands beside them.
    return { step: "Rahmen", text: t.frame(lacking),
      primary: tab === "frame" ? null : { id: "frame", label: t.toFrame }, others: [] };
  }
  const busy = ["triage", "synthesis", "overview", "part"].find((kind) => running.some((j) => j.kind === kind));
  if (busy) return { step: busy === "triage" ? "Sichtung" : "Lagebild", text: t.busy(t.running[busy as keyof typeof t.running]), primary: null, others: [progress] };

  const parts = s.plan?.parts ?? [];
  const open = parts.filter((p) => p.status !== "aktuell" && p.fits);
  const tooLarge = parts.filter((p) => !p.fits).length;
  const large = t.tooLarge(tooLarge);
  const plan: Action = { id: "proposals", label: t.plan };

  // The scope keeps out what the plan wanted sent (decision 54): everything after would
  // rest on less than planned, so this comes first, with the way back to the plan.
  const gaps = s.plan?.gaps ?? [];
  if (gaps.length > 0) {
    const where = gaps.slice(0, 3).map((g) => `${g.path} (${g.files})`).join(", ") + (gaps.length > 3 ? ", …" : "");
    return { step: "Sichtung", text: t.planGaps(gaps.reduce((n, g) => n + g.files, 0), where),
      primary: { id: "scopePlan", label: t.scopeByPlan }, others: plus(tab !== "start" && plan, explain) };
  }

  if (!s.plan && !s.overview.present) {
    return { step: "Sichtung", text: t.triage,
      primary: { id: "triage", label: t.startTriage },
      others: plus(s.overview.fit === "fits" && { id: "overview", label: t.oneCall }, explain) };
  }
  if (s.plan && open.length > 0) {
    const renew = s.overview.present;
    return { step: "Lagebild", text: t.parts(renew, open.length, parts.length, open[0] ? partName(open[0].name) : undefined, large),
      primary: { id: "parts", label: t.makeParts(open.length, open[0] ? partName(open[0].name) : undefined), names: open.map((p) => p.name) },
      others: plus(tab !== "start" && plan, explain) };
  }
  if (s.plan?.synthesis.needed && s.plan.synthesis.ready && (!s.overview.present || s.overview.stale > 0)) {
    return { step: "Lagebild", text: t.synthesis(s.overview.present, large),
      primary: { id: "synthesis", label: t.makeSynthesis(s.overview.present) }, others: plus(tab !== "start" && plan, explain) };
  }
  if (!s.overview.present) {
    // A plan whose parts cannot be described: nothing here leads to an overview.
    return { step: "Lagebild", text: t.noOverview(large), primary: null, others: plus(tab !== "start" && plan, explain) };
  }

  const read: Action | false = tab !== "overview" && { id: "read", label: t.read };
  const look: Action | false = tab !== "start" && input.proposals.list.length > 0 && { id: "proposals", label: t.look };
  if (!s.plan && s.overview.stale > 0) {
    return { step: "Lagebild", text: t.stale(s.overview.stale),
      primary: s.overview.fit === "fits" ? { id: "overview", label: t.renewOverview } : null, others: plus(read, look, explain) };
  }
  // With a plan, a wider scope shows as parts to describe above; without one, the overview itself is renewed.
  if (!s.plan && (s.overview.uncovered ?? 0) > 0) {
    return { step: "Lagebild", text: t.uncovered(s.overview.uncovered),
      primary: s.overview.fit === "fits" ? { id: "overview", label: t.renewOverview } : null, others: plus(read, look, explain) };
  }
  const c = s.classification;
  // The target environment has a page of its own beside the classification.
  const env: Action | false = !!c?.environment && tab === "classify" && { id: "env", label: t.viewEnvironment };
  if (!c) return { step: "Einstufung", text: t.noClassification, primary: null, others: plus(read, look, explain) };
  if (c.fixed) {
    const next = reviewNext(input, plus(tab === "classify" ? { id: "unfix", label: t.changeClassification } : { id: "classify", label: t.viewClassification }, env));
    // The file in front remains eligible even after closing the review (decision 23).
    return explain ? { ...next, others: [...next.others, explain] } : next;
  }
  const again = c.reopened.length > 0 ? t.reopened(c.reopened.map(planName).join(", ")) : "";
  const count = t.confirmed(c.confirmed, c.total);
  if (tab !== "classify") {
    return { step: "Einstufung", text: t.classifyElsewhere(again, count),
      primary: { id: "classify", label: t.toClassification }, others: plus(read, look, explain) };
  }
  const blocked = new Set(s.support?.attention?.filter(t => t.decisive && t.kind !== "point" && t.status !== "confirm")
    .map(t => t.id === "environment" ? "S13" : t.id === "threat" ? "S12" : t.id));
  const bulk = c.rows.filter((r) => r.bulk && !blocked.has(r.id)).map((r) => r.id);
  const all = c.confirmed === c.total && !blocked.size;
  const against = c.environment && c.environment.hits > 0 ? t.againstEnvironment(c.environment.name, c.environment.hits) : "";
  return { step: "Einstufung", text: t.classifyHere(again, count, against, all),
    primary: { id: "fix", label: t.fix, disabled: !all },
    others: plus(bulk.length > 0 && { id: "bulk", label: t.bulk(bulk.length), names: bulk }, env, read) };
}

/**
 * After the classification is laid down: the check points, then the closing. A stale decision
 * comes first, since it stands for a state that is no longer today's. Nothing here judges or
 * decides; the bar names what is open and leads to the page where the user does it.
 */
function reviewNext(input: NextInput, around: Action[]): Next {
  const { summary: s, tab, running } = input;
  const t = T().shell.next;
  const r = s.review;
  const v = r?.view ?? null;
  if (!v) {
    return { step: "Prüfpunkte", text: r?.error ?? t.pointsUnreadable, primary: null, others: around };
  }
  const toReview: Action | false = tab !== "review" && { id: "review", label: t.toReview };
  const toClose: Action | false = tab !== "close" && { id: "close", label: t.toClose };
  const asking = running.filter((j) => j.kind === "check").length;
  const busy = t.asking(asking);
  const blockers = v.points.filter(p => v.rule.blocking.includes(p.id));
  const settings = v.rule.blocking.filter(id => !v.points.some(p => p.id === id));
  const pending = settings.length ? t.pendingSettings(settings.map(targetName).join(", ")) : "";
  const setting: Action | null = settings[0] ? { id: "setting", label: t.openSetting(targetName(settings[0])), names: [settings[0]] } : null;
  const open = openPoints(v.points);
  const allJudged = !open.some(p => p.must);
  const d = v.decision;
  if (d && d.stale.length > 0 && !(setting && allJudged)) {
    return { step: "Abschluss", text: t.staleDecision(d.v === "darf", d.stale.join("; "), busy),
      primary: toClose || null, others: [...around.filter((a) => a.id !== "unfix"), ...(toReview ? [toReview] : [])] };
  }
  if (d && !d.stale.length) {
    return { step: "Abschluss", text: t.decided(d.v === "darf", d.state, busy),
      primary: null, others: [...(toReview ? [toReview] : []), ...(toClose ? [toClose] : []), { id: "report", label: t.report }] };
  }
  if (v.rule.holds) {
    return { step: "Abschluss", text: t.ruleHolds(busy),
      primary: toClose || null, others: [...around, ...(toReview ? [toReview] : [])] };
  }
  const judged = v.points.filter((p) => ["erfuellt", "nicht", "na", "risiko"].includes(p.verdict)).length;
  const must = v.points.filter((p) => p.must).length;
  const quiet = v.points.filter((p) => p.unremarkable).length;
  const text = t.points(v.points.length, must, judged, blockers.length, quiet, busy);
  // The next open point is named and opened from here (decision 55); the one in front is not offered again.
  const here = tab === "review" ? input.point ?? null : null;
  const next = open.find((p) => p.id !== here);
  const inFront = here !== null && open.some((p) => p.id === here);
  // Every mandatory point is judged, yet the rule does not hold (section 67): the bar says which
  // points stop it and what would change that, instead of leading on through informing points as
  // if they were further duties. It names the ways and takes none of them.
  if (v.rule.blocking.length > 0 && allJudged) {
    const first = blockers.find((p) => p.id !== here) ?? null;
    const point: Action | null = first ? { id: "point", label: t.openPoint(pointName(first.id)), names: [first.id] } : null;
    const informing = open.find((p) => p.id !== here) ?? null;
    // With an accepted split GD0 is a point like the others; before it, the bar names the split as its way.
    const gd0Way = blockers.some((p) => p.id === "GD0") && s.split?.view?.current !== true;
    const judgedBlockers = blockers.map(p => `${pointName(p.id)} (${verdictLabel(p.verdict)})`).join(", ");
    const stale = d ? t.staleDecision(d.v === "darf", d.stale.join("; "), "") : "";
    const reason = t.mustDone(judgedBlockers, gd0Way, blockers.some(p => p.id !== "GD0" || !gd0Way), pending, open.length);
    return {
      step: "Prüfpunkte",
      text: [stale, reason].filter(Boolean).join(" ") + busy,
      primary: setting ?? point ?? (toClose || null),
      others: [...around, ...(setting && point ? [point] : []), ...((setting || point) && toClose ? [toClose] : []),
        ...(informing ? [{ id: "point" as const, label: t.openInforming(pointName(informing.id)), names: [informing.id] }] : [])],
    };
  }
  return { step: "Prüfpunkte", text: `${text}${pending ? " " + pending : ""}${next ? t.nextPoint(pointName(next.id), next.question, next.must, inFront) : inFront ? t.lastPoint : ""}`,
    primary: next ? { id: "point", label: t.openPoint(pointName(next.id)), names: [next.id] } : toReview || null,
    others: [...around, ...(setting ? [setting] : []), ...(next && toReview ? [toReview] : []), ...(toClose ? [toClose] : [])] };
}

type OpenPoint = Pick<ReviewPoint, "id" | "group" | "verdict" | "must" | "unremarkable" | "stale" | "question">;

/**
 * The points still to be judged, in the order the bar offers them: mandatory points first, then
 * the remarkable ones, then those that can be confirmed in bulk; within each as the page shows them.
 * A point counts as open while it has no verdict of the user's, or while its verdict stands on a
 * changed file. The order is a way through the list, not a ranking of risk.
 */
export function openPoints<P extends OpenPoint>(points: readonly P[]): P[] {
  const judged = ["erfuellt", "nicht", "na", "risiko"];
  const rank = (p: P) => (p.must ? 0 : p.unremarkable ? 2 : 1);
  const group = (p: P) => { const i = (GROUP_KEYS as readonly string[]).indexOf(p.group); return i < 0 ? GROUP_KEYS.length : i; };
  return points.map((p, index) => ({ p, index }))
    .filter(({ p }) => !judged.includes(p.verdict) || p.stale.length > 0)
    .sort((a, b) => rank(a.p) - rank(b.p) || group(a.p) - group(b.p) || a.index - b.index)
    .map(({ p }) => p);
}
