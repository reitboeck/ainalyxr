import type { ContradictionSet } from "./project-contradictions.js";
import {
  promptTemplates,
  type FollowUpView, type ReportCall, type ReviewEntry, type ReviewView,
  type SplitView, type StoredReview, type StoredSort,
} from "@ainalyxr/core";
import { partFile, type StoredExplanation, type StoredFixes, type StoredOverview, type StoredPlan, type StoredRun } from "./model-results.js";
import { promptVersion } from "./prompt-version.js";
import { S } from "./texts/index.js";

interface ReportData {
  summary: {
    files: readonly { path: string; explained: string | null }[];
    plan: { validity: string } | null;
    overview: { stale: number };
    review: { view: ReviewView | null } | null;
    split: { view: SplitView | null };
  };
  hashes: ReadonlyMap<string, string>;
  excerptHash(path: string): string | undefined;
  plan: StoredPlan | null;
  results: readonly { part: { name: string }; stored: StoredOverview | null; status: string }[];
  partNames: readonly string[];
  stored: StoredOverview | null;
  explanations: readonly Pick<StoredExplanation, "path" | "sha256" | "run">[];
  journal: { current: StoredReview; entries: readonly ReviewEntry[] } | null;
  followUps: readonly FollowUpView[];
  sorted: StoredSort | null;
  storedFixes: StoredFixes | null;
  fixes: { stale: boolean; changed: string[]; context: "unbelegt" | "aktuell" | "veraltet" } | null;
  contradictions: NonNullable<ContradictionSet>["entries"];
}

type Call = Omit<ReportCall, "promptNow">;
type CallFile = NonNullable<ReportCall["files"]>[number];
type Compare = (files: Record<string, string>) => CallFile[];

function overviewCalls(data: ReportData, filesNow: Compare): Call[] {
  const { plan, results, summary, stored } = data;
  const calls: Call[] = [];
  if (plan) {
    // The first look carries capped excerpts, not entire guidance or build files.
    const files = plan.excerpts ? Object.entries(plan.excerpts).map(([path, sha256]) => {
      const hash = data.excerptHash(path);
      const now = hash === undefined ? "fehlt" as const : hash === sha256 ? "gleich" as const : "geändert" as const;
      return { path, sha256, now };
    }) : null;
    calls.push({ prompt: "triage", what: S().project.report.triage, run: plan.run, state: plan.state, files,
      status: summary.plan?.validity === "aktuell" ? "Plan" : summary.plan?.validity ?? "unbelegt" });
  }
  for (const r of results) {
    if (r.stored) calls.push({ prompt: results.length > 1 ? "part" : "overview", what: S().project.partOverview(r.part.name), run: r.stored.run, state: r.stored.state, files: filesNow(r.stored.files), status: r.status });
  }
  // A plan of one part stores its description as the overview too; it is listed once.
  if (stored && !(results.length === 1 && results[0]?.stored?.run.at === stored.run.at)) {
    calls.push({
      prompt: stored.from ? "synthesis" : "overview", what: stored.from ? S().project.report.synthesis(stored.from.length) : S().project.report.overview,
      run: stored.run, state: stored.state, files: filesNow(stored.files), status: summary.overview.stale > 0 ? "veraltet" : "aktuell",
    });
  }
  const commentsNow = new Map(summary.files.map((f) => [f.path, f.explained]));
  for (const e of data.explanations.toSorted((a, b) => a.path.localeCompare(b.path))) {
    const status = commentsNow.has(e.path) ? commentsNow.get(e.path) ?? "ohne verankerten Kommentar" : "veraltet";
    calls.push({ prompt: "explain", what: S().project.report.comment(e.path), run: e.run, state: null, files: filesNow({ [e.path]: e.sha256 }), status });
  }
  return calls;
}

/** One call can cover several points. A group, countercheck or follow-up has its own call. */
function reviewCalls(data: ReportData, filesNow: Compare): Call[] {
  const review = data.summary.review?.view;
  const storedReview = data.journal?.current;
  const calls: Call[] = [];
  type Answer = StoredReview["answers"][string];
  const byCall = new Map<string, { group: string | null; ids: string[]; answer: Answer; active: boolean; stale: boolean }>();
  const points = new Map(review?.points.map((p) => [p.id, p]));
  const note = (id: string, answer: Answer, group: string | null) => {
    const key = JSON.stringify([answer.at, group]);
    const call = byCall.get(key) ?? { group, ids: [], answer, active: false, stale: false };
    const point = points.get(id);
    const current = group === null ? point?.answer
      : point?.groups?.division.find((row) => row.answer?.group === group && row.answer.at === answer.at)?.answer;
    call.ids.push(id);
    // A call can contain a mix of current, stale and former points. Never let the first hide the rest.
    if (current?.at === answer.at) {
      call.active = true;
      if (current.stale.length) call.stale = true;
    }
    byCall.set(key, call);
  };
  for (const [id, a] of Object.entries(storedReview?.answers ?? {})) note(id, a, null);
  for (const [id, list] of Object.entries(storedReview?.groupAnswers ?? {})) for (const a of list) note(id, a, a.group);
  for (const c of [...byCall.values()].sort((a, b) => a.answer.at.localeCompare(b.answer.at) || (a.group ?? "").localeCompare(b.group ?? ""))) {
    const files = filesNow(c.answer.files);
    const what = c.group === null ? S().project.report.points(c.ids) : S().project.report.pointsInGroup(c.ids, c.group);
    const status = c.stale || files.some((f) => f.now !== "gleich") ? "veraltet" : c.active ? "aktuell" : "früher";
    calls.push({ prompt: "check", what, run: c.answer.run as StoredRun, state: c.answer.state, files, status });
  }
  // A countercheck is recorded separately even if its finding was later retired.
  const attempts = new Map(review?.findings.flatMap((f) => (f.challenges ?? []).map((a) => [a.revision, a] as const)));
  for (const { challenge: c, revision } of data.journal?.entries ?? []) {
    if (!c || !("run" in c)) continue;
    const attempt = attempts.get(revision);
    calls.push({ prompt: "challenge", what: S().project.report.challenge(c.n), run: c.run as StoredRun,
      state: null, files: filesNow(c.files), status: !attempt || attempt.stale ? "veraltet" : "aktuell" });
  }
  // Follow-up questions, each a call of its own (decision 91).
  const findingNumber = new Map((review?.findings ?? []).map((f) => [f.id, f.n]));
  for (const x of data.followUps) {
    const what = x.anchor.kind === "kommentar" ? S().project.report.followUpComment(x.anchor.path) : S().project.report.followUpFinding(findingNumber.get(x.anchor.finding) ?? null);
    calls.push({ prompt: "followup", what, run: x.run as StoredRun, state: null, files: filesNow(x.files), status: x.stale.length > 0 ? "veraltet" : "aktuell" });
  }
  return calls;
}

function otherCalls(data: ReportData, filesNow: Compare): Call[] {
  const { summary, sorted, fixes, storedFixes } = data;
  const calls: Call[] = [];
  if (storedFixes && fixes) {
    calls.push({ prompt: "fix", what: S().project.report.fixes(storedFixes.items.length), run: storedFixes.run, state: storedFixes.state, files: filesNow(storedFixes.files), status: fixes.stale || fixes.changed.length > 0 ? "veraltet" : fixes.context });
  }
  // The classification of the root's Markdown files, a call of its own (decision 83).
  if (sorted && sorted.run) {
    const files = filesNow(sorted.files);
    calls.push({ prompt: "sort", what: S().project.report.sort(Object.keys(sorted.files), sorted.items.filter((i) => i.steers).length), run: sorted.run as StoredRun, state: null, files, status: files.some((f) => f.now !== "gleich") ? "veraltet" : "aktuell" });
  }
  // Splits of the guidance by a model, each a call of its own.
  for (const r of summary.split.view?.runs ?? []) {
    if (r.by !== "ki" || !r.run) continue;
    const files = filesNow(r.files);
    calls.push({ prompt: "split", what: S().project.report.split(Object.keys(r.files), r.count), run: r.run as StoredRun, state: null, files, status: files.some((f) => f.now !== "gleich") ? "veraltet" : "aktuell" });
  }
  return calls;
}

/** Compare a prompt's fixed text in its original language, only once per key and language. */
function withVersions(calls: Call[]): ReportCall[] {
  const versions = new Map<string, string>();
  return calls.map((c) => {
    const lang = c.run.lang ?? "de";
    const key = c.prompt + "/" + lang;
    if (c.run.promptVersion && !versions.has(key)) versions.set(key, promptVersion(c.prompt, lang));
    const promptNow = !c.run.promptVersion ? "unbekannt" : c.run.promptVersion === versions.get(key) ? "gleich" : "geändert";
    return { ...c, promptNow };
  });
}

/** A full file view must never be passed as a report comment. */
interface ReportComment {
  entry: { path: string };
  token?: never;
  text?: never;
  estimate?: never;
  fit?: never;
}

/** Assemble only report fields. A missing selection remains visible, including its original call. */
export function reportDetails<C extends ReportComment>(data: ReportData, paths: readonly string[], available: ReadonlyMap<string, C>) {
  const { hashes } = data;
  const filesNow: Compare = (files) => Object.entries(files).sort(([a], [b]) => a.localeCompare(b))
    .map(([path, sha256]) => ({ path, sha256, now: !hashes.has(path) ? "fehlt" : hashes.get(path) === sha256 ? "gleich" : "geändert" }));
  const calls = withVersions([...overviewCalls(data, filesNow), ...reviewCalls(data, filesNow), ...otherCalls(data, filesNow)]);
  const planned = new Set(data.results.map((r) => partFile(r.part.name).slice("parts/".length)));
  const formerParts = data.partNames.filter((name) => !planned.has(name)).length;
  const contradictions = data.contradictions.map(({ kind, byTool, text, places, holds, mark, blocked, reopened }) => ({
    kind, byTool, text, places, blocked,
    ...(holds && mark ? { marked: mark } : mark ? { earlier: { ...mark, reopened } } : {}),
  }));
  const comments: C[] = [];
  const left: string[] = [];
  for (const path of new Set(paths)) {
    const view = available.get(path);
    if (view === undefined) left.push(path);
    else comments.push(view);
  }
  return { made: new Date().toISOString(), calls, formerParts, contradictions, comments, left, prompts: promptTemplates() };
}
