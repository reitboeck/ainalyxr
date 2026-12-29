import { planName, pointName } from "./names.js";
import type { ReviewPoint, Summary, Visit } from "./api.js";
import type { Step as StepRow } from "./layout.js";
import { targetName } from "./interview.js";
import { T } from "./i18n/index.js";
import { openPoints } from "./next.js";
import { dateText, verdictLabel } from "./review.js";
import { toClarify } from "./split.js";

/**
 * The page "where you stand" (decision 81), shown first when a project is opened again. It says
 * what changed since the last opening, what rests on changed files, what the release rule still
 * lacks and what is only on offer. It starts nothing and judges nothing: each line leads to the
 * page where the user does it. The next step stays in the bar; this page does not repeat it.
 *
 * Only what is decided as a step is listed as lacking; informing points and files worth a closer
 * look are offers, without a count towards completeness.
 */

/** Where a line leads: a check point, a step's page, or the start page with the files worth a look. */
export type Go = { kind: "setting"; id: string } | { kind: "point"; id: string } | { kind: "step"; key: StepRow["key"] } | { kind: "start" };
export interface Line { text: string; go: Go | null; label: string; must?: boolean; id?: string; question?: string }

/** At most this many paths of each kind are named; the rest are counted. */
export const SINCE_SHOWN = 8;

export interface Since {
  /** No comparison was kept at the last opening. */
  unknown: boolean;
  before: string | null;
  groups: { kind: "changed" | "added" | "removed"; paths: string[]; more: number }[];
}

/** What changed since the last opening; null from an older service that does not say. */
export function sinceOf(visit: Visit | undefined): Since | null {
  if (!visit) return null;
  if (!visit.known) return { unknown: true, before: null, groups: [] };
  const group = (kind: "changed" | "added" | "removed", paths: string[]) =>
    ({ kind, paths: paths.slice(0, SINCE_SHOWN), more: Math.max(0, paths.length - SINCE_SHOWN) });
  const groups = [group("changed", visit.changed), group("added", visit.added), group("removed", visit.removed)].filter((g) => g.paths.length > 0);
  return { unknown: false, before: visit.before, groups };
}

export function sinceHead(since: Since): string {
  const t = T().status;
  if (since.unknown) return t.sinceUnknown;
  const at = dateText(since.before);
  return since.groups.length === 0 ? t.sinceNone(at) : t.sinceSome(at);
}

type StandingInput = Pick<Summary, "overview" | "classification" | "review"> & Partial<Pick<Summary, "split" | "plan" | "files">>;

const toStep = (key: StepRow["key"]): Pick<Line, "go" | "label"> => ({ go: { kind: "step", key }, label: stepLabel(key) });
const stepLabel = (key: StepRow["key"]) => T().shell.stepList.labels[key];

/** What rests on files that changed since it was made. Results are bound to the hashes of their files, not to the last opening. */
export function staleNow(s: StandingInput): Line[] {
  const t = T().status;
  const lines: Line[] = [];
  if (s.plan?.validity === "veraltet") lines.push({ text: T().start.stalePlan, ...toStep("triage") });
  if (s.plan?.validity === "unbelegt") lines.push({ text: T().start.unverifiedPlan, ...toStep("triage") });
  const comments = s.files?.filter((f) => f.explained === "veraltet" || f.explained === "unbelegt") ?? [];
  if (comments.length) lines.push({ text: t.comments(comments.length), ...toStep("read") });
  if (s.overview.present && s.overview.stale > 0) lines.push({ text: t.staleOverview(s.overview.stale), ...toStep("overview") });
  else if (s.overview.present && (s.overview.uncovered ?? 0) > 0) lines.push({ text: t.uncovered(s.overview.uncovered), ...toStep("overview") });
  const c = s.classification;
  if (c && !c.fixed && c.reopened.length > 0) lines.push({ text: t.reopened(c.reopened.map(planName).join(", ")), ...toStep("classify") });
  const v = s.review?.view ?? null;
  const verdicts = (v?.points ?? []).filter((p) => p.stale.length > 0).map((p) => p.id);
  if (verdicts.length > 0) lines.push({ text: t.verdicts(verdicts.map(pointName).join(", ")), ...toStep("review") });
  const accepted = s.split?.view?.accepted ?? null;
  if (accepted && accepted.stale.length > 0) lines.push({ text: t.splitStale(accepted.stale.join(", ")), go: { kind: "point", id: "GD0" }, label: T().shell.next.openPoint(pointName("GD0")) });
  if (v?.decision && v.decision.stale.length > 0) lines.push({ text: t.decisionStale, ...toStep("close") });
  return lines;
}

/** What GD0 lacks while the guidance is not accepted: classifying, splitting, clarifying, accepting. */
function guidanceWhat(s: StandingInput): string | null {
  const view = s.split?.view ?? null;
  if (!view || view.current) return null;
  const t = T().status;
  // First which files are guidance at all (decision 83); nothing is split before that.
  const open = view.undecided?.length ?? 0;
  if (open > 0) return t.undecided(open);
  const live = view.statements.filter((st) => st.inStandard && !st.struck && st.by === "ki");
  if (live.length === 0) return t.notSplit;
  const clarify = toClarify(view).length;
  if (clarify > 0) return t.clarify(clarify);
  if (view.blockers.length > 0) return t.blocked(view.blockers.length);
  return t.canAccept;
}

/**
 * What the release rule still lacks, in the order the bar goes through it: open mandatory points,
 * then points that stop the rule as judged, then the decision. Empty before the classification
 * is laid down: until then the bar leads step by step.
 */
export function stillLacking(s: StandingInput): Line[] | null {
  const v = s.review?.view ?? null;
  if (!v) return null;
  const t = T().status;
  const openPoint = (p: Pick<ReviewPoint, "id">) => ({ go: { kind: "point" as const, id: p.id }, label: T().shell.next.openPoint(pointName(p.id)) });
  const lines: Line[] = [];
  const open = openPoints(v.points).filter((p) => p.must);
  for (const p of open) {
    const what = p.stale.length > 0 ? t.staleVerdict : (p.id === "GD0" ? guidanceWhat(s) : null) ?? t.noVerdict;
    lines.push({ text: what, id: p.id, question: p.question, must: true, ...openPoint(p) });
  }
  for (const id of v.rule.blocking) {
    const p = v.points.find((x) => x.id === id);
    if (!p) {
      lines.push({ text: T().interview.settings, id, go: { kind: "setting", id }, label: T().shell.next.openSetting(targetName(id)) });
      continue;
    }
    if (open.includes(p)) continue;
    const what = p.id === "GD0" ? guidanceWhat(s) : null;
    lines.push({ text: what ?? t.blocking(verdictLabel(p.verdict)), id: p.id, question: p.question, must: p.must, ...openPoint(p) });
  }
  const d = v.decision;
  if (v.rule.holds && !d) lines.push({ text: t.decide, go: { kind: "step", key: "close" }, label: stepLabel("close") });
  return lines;
}

/** Offers, never duties: open informing points and files worth a closer look. No count towards completeness. */
export function offers(s: StandingInput, proposals: number): Line[] {
  const t = T().status;
  const lines: Line[] = [];
  const v = s.review?.view ?? null;
  const informing = v ? openPoints(v.points).filter((p) => !p.must).length : 0;
  if (informing > 0) lines.push({ text: t.informing(informing), go: { kind: "step", key: "review" }, label: stepLabel("review") });
  if (proposals > 0) lines.push({ text: t.proposals(proposals), go: { kind: "start" }, label: T().shell.tabs.start });
  return lines;
}
