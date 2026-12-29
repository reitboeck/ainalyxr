import type { ReviewInput, StoredReview } from "./review.js";
import type { SupportChange, SupportVersion as Ref } from "./review-support.js";

export const TEST_POINTS = ["DS2", "DS3", "DF2", "DF3", "RE1", "RE3", "RE4", "RE5", "SE1", "TE3", "TE4"] as const;
export type TestOutcome = "passed" | "failed" | "gap" | "contradiction";
export interface TestReport extends Ref { source: string; state: string }
interface Assessment extends Ref {
  test: Ref;
  target: string;
  area: string;
  result: string;
  limits: string;
  outcome: TestOutcome;
  sufficient: boolean;
}
export interface TestResult extends Assessment {
  all: boolean;
  files: Record<string, string>;
  criterion: string | null;
  gaps: string[];
}
export interface TestBook {
  reports: TestReport[];
  results: TestResult[];
  retired: (Ref & { reason: string; target: string; test: Ref })[];
}
export type TestCommand = ({ kind: "test" } & TestReport)
  | ({ kind: "result"; matched: true; paths: string[] | null } & Assessment)
  | ({ kind: "retire"; reason: string } & Ref);

export interface ResultStatus extends Ref {
  test: Ref;
  outcome: TestOutcome;
  sufficient: boolean;
  readingGaps: number;
  issue: "report" | "files" | "gaps" | "criterion" | null;
}
export interface TestStatus { results: ResultStatus[]; ready: boolean; covered: boolean }

type Raw = Record<string, unknown>;
const object = (x: unknown): x is Raw => !!x && typeof x === "object" && !Array.isArray(x);
const fields = (x: object, names: string) => Object.keys(x).sort().join(" ") === names.split(" ").sort().join(" ");
const text = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0 && x.length <= 4000;
const identity = (r: Ref) => typeof r.id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(r.id) &&
  Number.isSafeInteger(r.version) && r.version > 0;
const validRef = (r: Ref) => object(r) && fields(r, "id version") && identity(r);
export const testRef = ({ id, version }: Ref): Ref => ({ id, version });
const same = (a: Ref, b: Ref) => a.id === b.id && a.version === b.version;
const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every(text);
export const validTestRefs = (x: unknown): x is Ref[] => Array.isArray(x) && x.length > 0 && x.every(validRef) &&
  new Set(x.map(r => r.id)).size === x.length;
const point = (p: string) => TEST_POINTS.some(id => p === id);
const assessment = "id version test target area result limits outcome sufficient";

export function validTestBook(value: unknown): value is TestBook {
  if (!object(value) || !fields(value, "reports results retired")) return false;
  const { reports, results, retired } = value as unknown as TestBook;
  if (!Array.isArray(reports) || !Array.isArray(results) || !Array.isArray(retired)) return false;
  const entries = [...reports, ...results, ...retired];
  if (!entries.every(e => object(e) && identity(e)) || new Set(entries.map(e => e.id)).size !== entries.length) return false;
  const linked = (r: { target: string; test: Ref }) => point(r.target) && validRef(r.test) &&
    reports.some(t => t.id === r.test.id && t.version >= r.test.version);
  return reports.every(t => fields(t, "id version source state") && text(t.source) && text(t.state)) &&
    retired.every(t => fields(t, "id version reason target test") && text(t.reason) && linked(t)) &&
    results.every(r => fields(r, assessment + " all files criterion gaps") && linked(r) &&
      text(r.area) && text(r.result) && text(r.limits) && ["passed", "failed", "gap", "contradiction"].includes(r.outcome) &&
      typeof r.sufficient === "boolean" && (!r.sufficient || r.outcome === "passed") && typeof r.all === "boolean" &&
      object(r.files) && (r.all || !!Object.keys(r.files).length) && Object.values(r.files).every(text) &&
      (r.criterion === null || text(r.criterion)) && strings(r.gaps));
}

const relevantGaps = (input: ReviewInput, all: boolean, paths: string[]) =>
  [...new Set((input.gaps ?? []).filter(g => all || paths.some(p => p === g || p.startsWith(g.replace(/\/$/, "") + "/"))))].sort();

function issue(r: TestResult, book: TestBook, input: ReviewInput): ResultStatus["issue"] {
  if (!book.reports.some(t => same(t, r.test))) return "report";
  if (r.criterion !== (input.criteria?.[r.target] ?? null)) return "criterion";
  const paths = Object.keys(r.files), scope = new Set(input.scoped);
  if ((r.all && scope.size !== paths.length) || paths.some(p => !scope.has(p) || input.now.get(p) !== r.files[p])) return "files";
  if (JSON.stringify(r.gaps) !== JSON.stringify(relevantGaps(input, r.all, paths))) return "gaps";
  return null;
}

/** Never expose the source, tested build, reviewer text or selected paths in a projection. */
export function testStatus(stored: StoredReview, input: ReviewInput, id: string): TestStatus {
  const book = stored.tests;
  const results: ResultStatus[] = book ? book.results.filter(r => r.target === id).map(r => ({
    ...testRef(r), test: testRef(r.test), outcome: r.outcome, sufficient: r.sufficient, readingGaps: r.gaps.length, issue: issue(r, book, input),
  })) : [];
  const ready = results.length > 0 && results.every(usableResult);
  const refs = stored.verdicts[id]?.testRefs;
  const covered = ready && !!refs && refs.length === results.length && refs.every(ref => results.some(r => same(r, ref)));
  return { results, ready, covered };
}
export function usableResult(r: ResultStatus) { return r.issue === null && r.outcome === "passed" && r.sufficient; }
export function carries(status: TestStatus | undefined, ref: Ref) {
  return !!status?.results.some(r => same(r, ref) && usableResult(r));
}

/** The private working copy and its text-free journal entry are published atomically.
 * A new result version explicitly replaces the previous assessment, even after a failure. */
export function changeTestEvidence(before: StoredReview, input: ReviewInput, command: TestCommand, digest: (v: unknown) => string) {
  if (!input.classification.fixed || !identity(command)) return null;
  const { id, version, kind } = command;
  const book: TestBook = { reports: [...before.tests?.reports ?? []], results: [...before.tests?.results ?? []],
    retired: [...before.tests?.retired ?? []] };
  const affected = new Set<string>();
  let change: SupportChange;
  if (kind === "test") {
    if (!fields(command, "kind id version source state")) return null;
    const old = book.reports.find(t => t.id === id);
    if (version !== (old?.version ?? 0) + 1 || (old && old.source === command.source && old.state === command.state)) return null;
    const report = { id, version, source: command.source, state: command.state };
    if (old) book.reports.splice(book.reports.indexOf(old), 1);
    book.reports.push(report);
    for (const r of book.results) if (r.test.id === id) affected.add(r.target);
    change = { kind, id, version, basis: digest(report) };
  } else {
    const old = book.results.find(r => r.id === id);
    if (version !== (old?.version ?? 0) + 1) return null;
    if (old) {
      affected.add(old.target);
      book.results.splice(book.results.indexOf(old), 1);
    }
    if (kind === "retire") {
      if (!old || !fields(command, "kind id version reason")) return null;
      const removed = { id, version, test: old.test, target: old.target, reason: command.reason };
      book.retired.push(removed);
      change = { kind: "result", id, version, test: old.test, target: old.target, outcome: "withdrawn", sufficient: false, basis: digest(removed) };
    } else {
      if (!fields(command, "kind matched paths " + assessment)) return null;
      const { kind: _, matched, paths, ...details } = command;
      if (matched !== true || !validRef(details.test) || !book.reports.some(t => same(t, details.test)) ||
          (old && old.target !== details.target) || !point(details.target) ||
          !input.classification.points.some(p => p.applies && p.id === details.target) ||
          (paths !== null && (!strings(paths) || !paths.length || new Set(paths).size !== paths.length))) return null;
      const selected = paths ?? [...input.scoped], scoped = new Set(input.scoped);
      if (selected.some(p => !scoped.has(p) || !input.now.has(p))) return null;
      const result = { ...details, all: paths === null, files: Object.fromEntries(selected.map(p => [p, input.now.get(p)!])),
        criterion: input.criteria?.[details.target] ?? null, gaps: relevantGaps(input, paths === null, selected) };
      book.results.push(result);
      const { target, test, sufficient, outcome } = details;
      change = { kind, id, version, test, target, outcome, sufficient, basis: digest(result) };
      if (before.verdicts[target]?.v === "erfuellt") affected.add(target);
    }
  }
  if (!validTestBook(book)) return null;
  const verdicts = { ...before.verdicts };
  for (const p of affected) if (verdicts[p]) verdicts[p] = { ...verdicts[p], outsideChanged: true };
  const decision = before.decision && affected.size ? { ...before.decision,
    outsideChanged: [...new Set([...before.decision.outsideChanged ?? [], ...affected])] } : before.decision;
  return { change, current: { ...before, tests: book, verdicts, decision } };
}
