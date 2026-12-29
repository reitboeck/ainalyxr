import { fileState } from "./split.js";
import { partName } from "./api.js";
import type { ClassRow, Location, Overview, ReportCall, ReportData, Verdict } from "./api.js";
import { T } from "./i18n/index.js";

/**
 * Texts of the report of a review's state. The report keeps apart what ainalyxr read, what a
 * model said and what the user decided, and it names what was not examined. ainalyxr makes no
 * verdict in it: the verdicts on check points and the decision are the user's, and are shown
 * as such.
 */

export const num = (n: number): string => n.toLocaleString(T().common.locale);

export function dateText(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? T().report.unknownDate : T().report.clock(date.toLocaleString(T().common.locale, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }));
}

/** The last folder of a path, as the report names the project. */
export function projectLabel(root: string): string {
  return root.split(/[\\/]/).filter((piece) => piece !== "").pop() ?? root;
}

export function filesText(call: Pick<ReportCall, "files">): string {
  if (call.files === null) return T().report.unknownFiles;
  if (!call.files.length) return T().report.noFile;
  const changed = call.files.filter((f) => f.now === "geändert").length;
  const gone = call.files.filter((f) => f.now === "fehlt").length;
  return T().report.files(call.files.length, changed, gone);
}

/** A file's state against the project now; the key is the stored value. */
export const nowLabel = (now: "gleich" | "geändert" | "fehlt"): string => T().report.now[now];

export function locationText(l: Location): string {
  return `${l.datei}:${l.zeilen}`;
}

export function rangeText(first: number, last: number): string {
  return first === last ? T().report.line(first) : T().report.lines(first, last);
}

/** A row's answer in words; a missing pick or text is said, never filled in. */
export function valueText(row: ClassRow): string {
  if (row.value === null) return T().report.noValue;
  if (typeof row.value === "boolean") return row.value ? T().report.yes : T().report.no;
  return row.labels[row.value] ?? row.value;
}

export const rowStatus = (status: ClassRow["status"]): string => T().report.rowStatus[status];
/** The status of a call or part as the service gives it ("aktuell", "veraltet" …); an unknown one is shown as it is. */
export const callStatus = (status: string): string => (T().report.callStatus as Readonly<Record<string, string>>)[status] ?? status;

/** How many cited locations were found as quoted; the rest is counted by what went wrong. */
export function locationsText(counts: Record<string, number>): string {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (total === 0) return T().report.noLocation;
  const ok = (counts["ok"] ?? 0) + (counts["ok_multiline"] ?? 0);
  return T().report.locations(ok, total);
}

/**
 * What was not examined, each in a sentence. Nothing may be missing unsaid: a report that
 * shows results must name with the same weight what has none.
 */
export function notExamined(r: ReportData): string[] {
  const t = T().report.gaps;
  const s = r.summary;
  const out = [t.nothingRun];
  const c = s.classification;
  const v = s.review?.view ?? null;
  if (c === null) out.push(t.noClassification);
  else if (s.review?.error) out.push(t.reviewBroken(s.review.error));
  else if (v === null) out.push(t.noReview(c.points.filter((p) => p.applies).length));
  else {
    const open = v.points.filter((p) => !["erfuellt", "nicht", "na", "risiko"].includes(p.verdict)).length;
    const stale = v.points.filter((p) => p.stale.length > 0).length;
    if (open > 0) out.push(t.unjudged(open, v.points.length));
    if (stale > 0) out.push(t.staleVerdicts(stale));
    if (v.decision === null) out.push(t.undecided);
    else if (v.decision.stale.length > 0) out.push(t.decisionStale(v.decision.stale.join("; ")));
  }
  // The guidance: checked only as a whole until it is split and accepted, and never more than its statements cover.
  const split = s.split?.view;
  if (split) {
    if (!split.accepted) out.push(t.guidanceNone);
    else if (!split.current) out.push(t.guidanceStale(split.accepted.stale.join("; ")));
    const counted = split.files.filter((f) => !f.excluded && f.splitAt && f.uncoveredLines > 0);
    if (split.accepted && counted.length) out.push(t.guidanceUncovered(counted.reduce((n, f) => n + f.uncoveredLines, 0), counted.length));
    for (const f of split.files) if (f.excluded) out.push(t.guidanceExcluded(f.path, f.excluded.reason));
  }
  const out_ = s.totals.files - s.totals.scoped;
  if (out_ > 0) out.push(t.outOfScope(out_, s.totals.files));
  for (const g of s.gaps) out.push(t.notRead(g.path, g.reason));
  for (const b of c?.read.blind ?? []) out.push(t.blind(b.files, b.ext || t.noExtension));
  if (r.overview === null) out.push(t.noOverview);
  else {
    if (r.overview.uncovered.length > 0) out.push(t.uncovered(r.overview.uncovered.length));
    if (r.overview.staleFiles.length > 0) out.push(t.staleFiles(r.overview.staleFiles.length));
    if (r.overview.missing.length > 0) out.push(t.unanswered(r.overview.missing.join(", ")));
  }
  // The part's status is a stored value ("aktuell", "offen" …); only its label follows the language.
  for (const p of s.plan?.parts ?? []) if (p.status !== "aktuell") out.push(t.part(partName(p.name), p.status === "offen" ? t.partOpen : callStatus(p.status)));
  if (r.formerParts > 0) out.push(t.formerParts(r.formerParts));
  const code = s.files.filter((f) => f.inScope && f.kind === "code");
  const none = code.filter((f) => f.explained === null).length;
  const stale = code.filter((f) => f.explained === "veraltet").length;
  const unverified = code.filter((f) => f.explained === "unbelegt").length;
  if (unverified) out.push(t.unverifiedComments(unverified));
  if (none > 0) out.push(t.notCommented(none, code.length));
  if (stale > 0) out.push(t.staleComments(stale));
  const shown = new Set(r.comments.map((x) => x.entry.path));
  const current = s.files.filter((f) => f.explained !== null && !shown.has(f.path)).length;
  if (current > 0) out.push(t.notTaken(current));
  for (const path of r.left) out.push(t.noComment(path));
  if (c !== null) {
    const open = c.rows.filter((row) => row.status !== "confirmed").length;
    if (c.fixed === null) out.push(t.notFixed(open, c.rows.length));
  }
  for (const call of r.calls) if (call.status === "veraltet" || call.status === "unbelegt") out.push(t.staleCall(call.what, callStatus(call.status)));
  return out;
}

/**
 * What a tool found against the overview, counted as the app counts its contradictions: each
 * import against the claimed layers, and the cited locations whose quote does not stand there.
 */
export function contradictionsText(o: Pick<Overview, "layers" | "locations">): string {
  const breaks = o.layers?.breaks.length ?? 0;
  const total = Object.values(o.locations).reduce((a, b) => a + b, 0);
  const bad = total - (o.locations["ok"] ?? 0) - (o.locations["ok_multiline"] ?? 0);
  const t = T().report;
  if (breaks === 0 && bad === 0) return o.layers === null ? t.noContradictionNoLayers : t.noContradiction;
  return [...(breaks > 0 ? [t.breaks(breaks)] : []), ...(bad > 0 ? [t.badLocations(bad)] : [])].join("; ") + ".";
}

/**
 * A section title as the texts give it ("6 Prüfbogen", "6 Check sheet") split into its number and
 * the rest, so the number can stand in a badge. An appendix has no number and keeps its title.
 */
export function sectionNumber(title: string): { no: string | null; text: string } {
  const m = /^(\d+)\s+(.+)$/.exec(title);
  return m ? { no: m[1] ?? null, text: m[2] ?? title } : { no: null, text: title };
}

/**
 * The mandatory points by the user's verdict, as shares of a bar: met, residual risk accepted, not
 * met. What is open, evidenced automatically or not applicable is the bar's ground. The bar shows
 * the counts and judges nothing; null before the classification is laid down.
 */
export function ruleMeter(counts: Readonly<Record<Verdict, number>> | null): { kind: "met" | "risk" | "notmet"; share: number }[] {
  if (!counts) return [];
  const total = Object.values(counts).reduce((a, n) => a + n, 0);
  if (total === 0) return [];
  const share = (n: number) => Math.round((n / total) * 1000) / 10;
  return [
    { kind: "met" as const, share: share(counts.erfuellt) },
    { kind: "risk" as const, share: share(counts.risiko) },
    { kind: "notmet" as const, share: share(counts.nicht) },
  ].filter((m) => m.share > 0);
}

/** The guidance split into statements as the report states it, within the check sheet (stage 2, decision 69). */
export interface GuidanceReport { head: string[]; files: string[]; kinds: string[]; changes: string[] }

export function guidanceReport(split: ReportData["summary"]["split"]): GuidanceReport | null {
  const v = split?.view;
  if (!v) return null;
  const t = T().report;
  const k = T().split.kinds;
  const live = v.statements.filter((s) => !s.struck);
  const ai = v.runs.filter((r) => r.by === "ki").length;
  const words = v.runs.length - ai;
  const head = [
    v.accepted ? t.guidanceAccepted(dateText(v.accepted.at), v.accepted.ids.length, live.filter((s) => s.must).length) : live.length ? t.guidanceNotAccepted(live.length) : t.guidanceNone,
    ...(v.accepted && !v.current ? [t.guidanceStale(v.accepted.stale.join("; "))] : []),
    ...(v.runs.length ? [t.guidanceRuns(ai, words)] : []),
  ];
  const files = v.files.map((f) => (f.excluded ? t.guidanceExcludedFile(f.path, f.excluded.reason) : fileState(f) === "open" ? t.guidanceUndecidedFile(f.path) : t.guidanceFile(f.path, f.lines, f.statements, f.uncoveredLines)));
  const kinds = (Object.keys(k) as (keyof typeof k)[]).flatMap((kind) => {
    const of = live.filter((s) => s.kind === kind);
    return of.length ? [t.guidanceKind(k[kind], of.length, of.filter((s) => s.must).length)] : [];
  });
  const ids = (list: readonly { id: string }[]) => list.map((s) => s.id).join(", ");
  const tragend = live.filter((s) => s.tragend);
  const asked = live.filter((s) => s.questionChanged);
  const lost = live.filter((s) => !s.found);
  const changes = [
    ...v.statements.filter((s) => s.kind !== s.proposedKind).map((s) => t.guidanceKindChanged(s.id, k[s.proposedKind], k[s.kind], s.kindReason)),
    ...v.statements.flatMap((s) => (s.struck ? [t.guidanceStruck(s.id, s.struck.reason)] : [])),
    ...(tragend.length ? [t.guidanceTragend(ids(tragend))] : []),
    ...(asked.length ? [t.guidanceQuestion(ids(asked))] : []),
    ...(lost.length ? [t.guidanceNotFound(ids(lost))] : []),
  ];
  return { head, files, kinds, changes };
}
