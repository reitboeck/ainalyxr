import { carries, testRef, testStatus, TEST_POINTS, validTestBook, validTestRefs, type TestBook, type TestStatus } from "./test-evidence.js";
import { completeCitation, detailOf, requiresFindingReason, type FindingDetail } from "./finding.js";
import { validTracking, type Tracking, type Repair } from "./cycle-data.js";
import { answerList, answerNotes, checkLocation, parseLines, placeDetail } from "./answers.js";
import { packageFilesNotRead, POINTS, type ClassView, type Evidence, type Place, type PointView, type Readings } from "./classification.js";
import { inputTokens } from "./estimate.js";
import { T, type CoreTexts } from "./i18n.js";
import { numbered, withGuidanceNote, type PromptFile } from "./prompts.js";
import type { Estimate, LocationStatus, Relation } from "./types.js";
import { COVERAGE_TARGET } from "./environment.js";
import type { GuidancePoint } from "./statements.js";
import { guidanceShift } from "./sorting.js";
import type { CheckGroup } from "./groups.js";

/**
 * The check points ("Prüfpunkte") and the closing ("Abschluss"), stage 1: the points of the
 * fixed catalogue that the laid-down classification makes apply, with verdicts, questions to a
 * model, findings, bulk confirmation of the unremarkable, the state of the release rule and the
 * user's own decision. Sketch the accepted sketch, accepted on 2026-12-04.
 *
 * Decided before and only carried out here: six verdicts per point, five per finding; a finding
 * that holds makes its point "not met"; a residual risk keeps the prior state, the role, the
 * reason and the date; "not applicable" needs a reason; bulk confirmation only by the five
 * conditions of docs/en/engineering/catalogue.md; ainalyxr shows whether the rule holds
 * and never decides. Facts read by ainalyxr, statements of a model, the user's statements and the
 * user's verdicts keep their own marks.
 *
 * Contracts worth knowing:
 * - "automatisch belegt" is never stored: it is computed from what ainalyxr reads now, so it is
 *   current by construction. Today only MI2 has such evidence (no import cycle, and only where
 *   the imports of every code file in scope are read).
 * - Every verdict is bound to the hashes of the files it rests on; a change marks it stale and
 *   never resets it. A stale verdict does not count for the rule until it is set again.
 * - The decision is bound to the scope, the review standard and the verdicts it was taken on.
 * - A model's answer is taken whole or not at all.
 */

// ------------------------------------------------------------------ the points

export type Verdict = "offen" | "auto" | "erfuellt" | "nicht" | "na" | "risiko";
export type UserVerdict = Exclude<Verdict, "auto">;
export type FindingVerdict = "offen" | "stimmt" | "stimmtnicht" | "test" | "unerheblich";
export type Deviation = "ja" | "nein" | "teilweise" | "unklar";
/** Who supplies the evidence: docs/en/engineering/catalogue.md. */
export type Source = "A" | "AK" | "T" | "KM" | "M";

/**
 * A table whose values are read from the texts of the language set at each access: an exported
 * table keeps its shape and follows a switch of the language. Keys stay the same in every language.
 */
function live<K extends string>(keys: readonly K[], get: (key: K) => string): Readonly<Record<K, string>> {
  const out = {} as Record<K, string>;
  for (const key of keys) Object.defineProperty(out, key, { get: () => get(key), enumerable: true });
  return out;
}

const VERDICT_KEYS: readonly Verdict[] = ["offen", "auto", "erfuellt", "nicht", "na", "risiko"];
export const VERDICT_LABELS: Readonly<Record<Verdict, string>> = live(VERDICT_KEYS, (k) => T().review.verdicts[k]);
const FINDING_KEYS: readonly FindingVerdict[] = ["offen", "stimmt", "stimmtnicht", "test", "unerheblich"];
export const FINDING_LABELS: Readonly<Record<FindingVerdict, string>> = live(FINDING_KEYS, (k) => T().review.findings[k]);

type GroupKey = keyof CoreTexts["review"]["groups"];
const GROUP_KEYS: readonly GroupKey[] = ["GD", "CX", "MA", "MI", "NA", "LY", "DS", "DF", "RE", "SE", "SC", "TE", "UB", "DO", "EN"];
/** The groups in their order, each with its title in the language set at the time it is read. */
export const GROUPS: readonly (readonly [string, string])[] = GROUP_KEYS.map((key) =>
  Object.defineProperty([key, ""] as [string, string], 1, { get: () => T().review.groups[key], enumerable: true }));

const SOURCES: Readonly<Record<Source, readonly string[]>> = {
  A: ["MI1", "MI2", "NA2", "LY2", "SE4", "SC1", "SC2"],
  AK: ["CX2", "MA1", "MA2", "MI3", "NA1", "NA3", "LY1", "DS1", "DF1", "RE2", "SE3", "SC3", "TE1", "UB1", "UB2", "UB3"],
  T: TEST_POINTS,
  KM: ["SE2", "TE2", "TE5", "TE6", "DO1", "DO2"],
  M: ["CX1", "GD0"],
};
export const SOURCE_TEXTS: Readonly<Record<Source, string>> = live(Object.keys(SOURCES) as Source[], (k) => T().review.sources[k]);
export const sourceOf = (id: string): Source => (Object.keys(SOURCES) as Source[]).find((k) => SOURCES[k].includes(id)) ?? "KM";

/** Points no model is asked about; their reasons stand in the texts (`T().review.notAsked`). */
const NOT_ASKED_IDS: readonly string[] = ["GD0", "CX1", "NA2", "SC3", "TE3", "TE4"];

/**
 * The question of each point and what "met" means for it, in the language set now; the model is
 * asked whether the code departs from that. The texts are `T().review.checks[id]`.
 */
const checkOf = (id: string): { question: string; met: string } | undefined => (T().review.checks as Readonly<Record<string, { question: string; met: string }>>)[id];
/** Why no model is asked about a point, or null where one may be. */
const notAskedOf = (id: string): string | null => (NOT_ASKED_IDS.includes(id) ? (T().review.notAsked as Readonly<Record<string, string>>)[id] ?? null : null);

// ------------------------------------------------------------------ rounds (decision 84)

/**
 * Points that look at the same places are asked together, in one call, across the catalogue's
 * groups: guidance and code go along once for a round, not once per point. Every point keeps its
 * own answer, deviation and findings; nothing about verdicts, mandatory points or the rule changes.
 * The keys are stored nowhere and stay German like every other key.
 */
export type RoundKey = "aussen" | "daten" | "bau" | "ablauf" | "abgleich" | "doku" | "vorgabe" | "umgebung";
export const ROUND_ORDER: readonly RoundKey[] = ["aussen", "daten", "bau", "ablauf", "abgleich", "doku", "vorgabe", "umgebung"];

/**
 * The fixed points of each round. MI2 and SC2 are in none: ainalyxr reads cycles and package files
 * itself, and they are asked one by one where the user wants an AI to look. Points no model is asked
 * about are in none either.
 */
export const ROUND_POINTS: Readonly<Record<"aussen" | "daten" | "bau" | "ablauf" | "abgleich" | "doku", readonly string[]>> = {
  aussen: ["CX2", "DF1", "DF3", "MA2", "RE1", "RE4", "SE1", "SE2", "SE4"],
  daten: ["DS1", "DS2", "DS3", "DF2", "SE3"],
  bau: ["MA1", "MI1", "MI3", "LY1", "LY2", "NA1", "NA3"],
  ablauf: ["RE2", "RE3", "RE5"],
  abgleich: ["UB1", "UB2", "UB3", "TE1", "TE2", "TE5", "TE6", "SC1"],
  // Asked without code: the documentation and the functions the overview names (decision 88).
  doku: ["DO1", "DO2"],
};

/** Points asked with the documentation in place of the code (decision 88); they are asked on their own. */
export const DOC_POINTS: readonly string[] = ["DO1", "DO2"];

/** Files by which the documentation an answer was given with differs from the documentation now. */
export function docsShift(files: Readonly<Record<string, string>>, docsNow: readonly string[]): string[] {
  const now = new Set(docsNow);
  return [...docsNow.filter((p) => !Object.hasOwn(files, p)), ...Object.keys(files).filter((p) => !now.has(p))].sort();
}

/** The round a point is asked in; `order` sorts the rounds, `key` tells them apart (one guidance round per file). */
export interface PointRound { readonly key: string; readonly title: string; readonly order: number }

/**
 * A statement goes with the fixed points that ask the same: an exclusion and a test to the
 * comparison with the guidance (UB3, TE1), security to secrets and data; behaviour and the rest
 * into a round of its own file.
 */
export function roundOf(id: string, statement: Pick<GuidancePoint, "kind" | "file"> | undefined, own: boolean): PointRound | null {
  const t = T().review.rounds;
  const make = (key: RoundKey, title: string, suffix = ""): PointRound => ({ key: key + suffix, title, order: ROUND_ORDER.indexOf(key) });
  if (notAskedOf(id) !== null) return null;
  if (own) return make("umgebung", t.umgebung);
  if (statement) {
    if (statement.kind === "ausschluss" || statement.kind === "test") return make("abgleich", t.abgleich);
    if (statement.kind === "sicherheit") return make("daten", t.daten);
    return make("vorgabe", t.vorgabe(statement.file), ` ${statement.file}`);
  }
  const key = (Object.keys(ROUND_POINTS) as (keyof typeof ROUND_POINTS)[]).find((k) => ROUND_POINTS[k].includes(id));
  return key ? make(key, t[key]) : null;
}

/** The name of GD0, in the language set now. */
export const vg0Text = (): string => T().review.vg0;

// ------------------------------------------------------------------ stored

/** The hashes a verdict, an answer or the decision rests on: path to SHA-256. */
export type Basis = Record<string, string>;

export interface StoredVerdict {
  testRefs?: import("./review-support.js").SupportVersion[];
  questionChanged?: true;
  /** Most recent confirmation reviewed when individually setting "met". */
  affirmedThrough?: number;
  v: UserVerdict;
  at: string;
  reason: string;
  /** For a residual risk: what stood before it. */
  prev: { v: Verdict; at: string | null } | null;
  files: Basis;
  /** Files behind the facts before any display limit, separate from a model's input. */
  evidence?: string[];
  criterion?: string;
  /** An existing external statement was replaced or removed after this verdict (decision 92). */
  outsideChanged?: true;
  /** The specific acceptance for which GD0 was judged met. Absent in older reviews. */
  acceptedAt?: string;
  /** MI2 only. The files of a previous answer may extend beyond the graph under review. */
  importScope?: string[];
  /** Set by the bulk confirmation of a group. */
  bulk?: true;
}

export interface FindingPlace {
  path: string; lines: [number, number] | null; quote: string; status: LocationStatus;
  /** Where the quote stands instead, nearest to the cited lines, checked against the file as it was sent; not stored before this was. */
  found?: [number, number];
  /** How many lines the file had, where the cited lines were not in it; not stored before this was. */
  fileLines?: number;
}

export interface StoredFinding {
  detail?: FindingDetail;
  /** Reviewer text, never part of a model's input. */
  reason?: string;
  criterion?: string;
  id: string;
  /** Shown as "B" and this number; never given twice in a project. */
  n: number;
  point: string;
  /** The answer it came from; for a finding taken over from a file comment, the comment's time. */
  answerAt: string;
  text: string;
  places: FindingPlace[];
  /** Hashes of the cited files at the original call, including after its answer is replaced. */
  cited?: Basis;
  v: FindingVerdict;
  at: string | null;
  /**
   * Taken over by the user from "look more closely" in a file comment (decision 77): the file as it
   * was commented, the comment's time and the entry's place in its list. Missing for findings of an answer.
   */
  from?: FindingSource;
  /** The group whose answer it came from (decision 90); missing for an answer about the whole project. */
  group?: string;
}

export interface FindingSource { path: string; sha256: string; at: string; index: number }

/** An entry under "look more closely" as the service read it from a stored file comment, its place checked by its quote. */
export interface LookHint {
  readonly path: string;
  /** The hash of the file as it was commented; the comment counts only while the file still has it. */
  readonly sha256: string;
  readonly at: string;
  readonly index: number;
  readonly text: string;
  readonly line: number | null;
  readonly quote: string;
  readonly check: "ok" | "moved" | "line_only" | "not_found";
}

export interface StoredPointAnswer {
  cycleId?: string;
  /** Captured when the question was prepared, never at the time the answer arrived. */
  criterion?: string;
  at: string;
  deviation: Deviation;
  reason: string;
  unseen: string[];
  /** The files that went along, as they were then. */
  files: Basis;
  state: string;
  /** The other points asked in the same call. */
  with: string[];
  run: unknown;
}

/**
 * An answer for one group of source files (decision 90). The group is known by its files, not by
 * its name: an answer belongs to a group of today only when the files are the same.
 */
export interface StoredGroupAnswer extends StoredPointAnswer {
  group: string;
  /** The group's source files, sorted. */
  code: string[];
}

/** A group's identity: its files. */
export const groupKey = (files: readonly string[]): string => [...files].sort().join("\n");

export interface StoredDecision {
  /** A change to the grounds survives a return to the original wording (decision 116). */
  reasonChanged?: true;
  /** Test points with confirmed coverage at closing. Older closures have no such record. */
  testCoverage?: string[];
  questionChanged?: true;
  v: "darf" | "darfnicht";
  at: string;
  reason: string;
  state: string;
  files: Basis;
  /** What the verdicts were when it was taken; another fingerprint now makes it stale. */
  verdicts: string;
  /** Point ids only. Never copy external evidence into the decision. */
  outsideChanged?: string[];
  /** Absent in older decisions whose review standard cannot be established. */
  standard?: { classification: string; acceptedAt: string | null; mandatory: string[] };
  ruleHeld: boolean;
  need: string;
}

export interface StoredReview {
  tests?: TestBook;
  tracking?: Tracking;
  verdicts: Record<string, StoredVerdict>;
  findings: StoredFinding[];
  nextFinding: number;
  answers: Record<string, StoredPointAnswer>;
  outside: Record<string, { text: string; at: string }>;
  decision: StoredDecision | null;
  /** Files the user took out of the documentation, with the reason (decision 88); absent where none ever was. */
  docsOut?: Record<string, { reason: string; at: string }>;
  /** Answers per point and group of source files (decision 90); absent where none ever was. */
  groupAnswers?: Record<string, StoredGroupAnswer[]>;
}

export const emptyReview = (): StoredReview => ({ verdicts: {}, findings: [], nextFinding: 1, answers: {}, outside: {}, decision: null });

const VERDICTS: readonly UserVerdict[] = ["offen", "erfuellt", "nicht", "na", "risiko"];
const FINDING_VERDICTS = FINDING_KEYS;
const DEVIATIONS: readonly Deviation[] = ["ja", "nein", "teilweise", "unklar"];

type Raw = Record<string, unknown>;
const record = (value: unknown): Raw => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Raw) : {});
const isRecord = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
const isBasis = (value: unknown): value is Basis => isRecord(value) && Object.values(value).every((h) => typeof h === "string");
const isText = (value: unknown): value is string => typeof value === "string";
const validBinding = (x: Raw) => (x["criterion"] === undefined || isText(x["criterion"])) &&
  (x["cycleId"] === undefined || isText(x["cycleId"]));

/** The stored review read whole, or an error: a damaged file is refused and never repaired. */
export function readReview(raw: unknown): StoredReview {
  if (raw === null || raw === undefined) return emptyReview();
  const r = record(raw);
  const t = T().review;
  const bad = (what: string) => new Error(t.unreadable(what));
  if (!isRecord(r["verdicts"]) || !Array.isArray(r["findings"]) || typeof r["nextFinding"] !== "number" || !isRecord(r["answers"]) || !isRecord(r["outside"])) throw bad(t.unreadableShape);
  const tests = r["tests"];
  if (tests !== undefined && !validTestBook(tests)) throw bad(t.unreadableShape);
  for (const [id, v] of Object.entries(r["verdicts"])) {
    const x = record(v);
    if (x["questionChanged"] !== undefined && x["questionChanged"] !== true) throw bad(t.unreadableVerdict(id));
    if (!VERDICTS.includes(x["v"] as UserVerdict) || x["v"] === "offen" || !isText(x["at"]) || !isText(x["reason"]) || !isBasis(x["files"])) throw bad(t.unreadableVerdict(id));
    if (x["testRefs"] !== undefined && (x["v"] !== "erfuellt" || sourceOf(id) !== "T" || !validTestRefs(x["testRefs"]))) throw bad(t.unreadableVerdict(id));
    if (x["affirmedThrough"] !== undefined && !Number.isSafeInteger(x["affirmedThrough"])) throw bad(t.unreadableVerdict(id));
    if (x["acceptedAt"] !== undefined && !isText(x["acceptedAt"])) throw bad(t.unreadableVerdict(id));
    if (x["outsideChanged"] !== undefined && x["outsideChanged"] !== true) throw bad(t.unreadableVerdict(id));
    if (!validBinding(x) || (x["evidence"] !== undefined && !(Array.isArray(x["evidence"]) && x["evidence"].every(isText)))) throw bad(t.unreadableVerdict(id));
    if (x["importScope"] !== undefined && !(Array.isArray(x["importScope"]) && x["importScope"].every(isText))) throw bad(t.unreadableVerdict(id));
  }
  const ids = new Set<string>();
  for (const f of r["findings"]) {
    const x = record(f);
    if (!isText(x["id"]) || ids.has(x["id"]) || typeof x["n"] !== "number" || !isText(x["point"]) || !isText(x["text"]) || !Array.isArray(x["places"]) || !FINDING_VERDICTS.includes(x["v"] as FindingVerdict)) throw bad(t.unreadableFinding);
    if (!validBinding(x) || (x["detail"] !== undefined && !detailOf(x["detail"])) ||
        (x["reason"] !== undefined && (typeof x["reason"] !== "string" || !x["reason"].trim()))) throw bad(t.unreadableFinding);
    if (x["group"] !== undefined && !isText(x["group"])) throw bad(t.unreadableFinding);
    if (x["cited"] !== undefined && !isBasis(x["cited"])) throw bad(t.unreadableFinding);
    for (const p of x["places"]) {
      const place = record(p);
      const found = place["found"];
      if (found !== undefined && !(Array.isArray(found) && found.length === 2 && found.every((n) => Number.isInteger(n) && n >= 1) && found[0] <= found[1])) throw bad(t.unreadableFinding);
      if (place["fileLines"] !== undefined && !(Number.isInteger(place["fileLines"]) && (place["fileLines"] as number) >= 0)) throw bad(t.unreadableFinding);
    }
    if (x["from"] !== undefined) {
      const from = record(x["from"]);
      if (!isText(from["path"]) || !isText(from["sha256"]) || !isText(from["at"]) || !Number.isInteger(from["index"])) throw bad(t.unreadableFinding);
    }
    ids.add(x["id"]);
  }
  for (const [id, a] of Object.entries(r["answers"])) {
    const x = record(a);
    if (!validBinding(x)) throw bad(t.unreadableAnswer(id));
    if (!isText(x["at"]) || !DEVIATIONS.includes(x["deviation"] as Deviation) || !isText(x["reason"]) || !isBasis(x["files"])) throw bad(t.unreadableAnswer(id));
  }
  for (const [id, o] of Object.entries(r["outside"])) if (!isText(record(o)["text"]) || !isText(record(o)["at"])) throw bad(t.unreadableOutside(id));
  const d = r["decision"];
  if (d !== null && d !== undefined) {
    const x = record(d);
    if ((x["v"] !== "darf" && x["v"] !== "darfnicht") || !isText(x["at"]) || !isText(x["reason"]) || !isBasis(x["files"]) || !isText(x["verdicts"])) throw bad(t.unreadableDecision);
    if (x["questionChanged"] !== undefined && x["questionChanged"] !== true) throw bad(t.unreadableDecision);
    if (x["reasonChanged"] !== undefined && x["reasonChanged"] !== true) throw bad(t.unreadableDecision);
    const coverage = x["testCoverage"];
    if (coverage !== undefined && (!Array.isArray(coverage) || !coverage.every(id => TEST_POINTS.includes(id)) ||
        new Set(coverage).size !== coverage.length)) throw bad(t.unreadableDecision);
    const changed = x["outsideChanged"];
    if (changed !== undefined && !(Array.isArray(changed) && changed.length && changed.every(isText))) throw bad(t.unreadableDecision);
    if (x["standard"] !== undefined) {
      const standard = record(x["standard"]);
      if (!isText(standard["classification"]) || !(standard["acceptedAt"] === null || isText(standard["acceptedAt"])) ||
          !Array.isArray(standard["mandatory"]) || !standard["mandatory"].every(isText)) throw bad(t.unreadableDecision);
    }
  }
  const docsOut = r["docsOut"];
  if (docsOut !== undefined && (!isRecord(docsOut) || !Object.values(docsOut).every((o) => isText(record(o)["reason"]) && isText(record(o)["at"])))) throw bad(t.unreadableDocs);
  const groupAnswers = r["groupAnswers"];
  if (groupAnswers !== undefined) {
    if (!isRecord(groupAnswers)) throw bad(t.unreadableShape);
    for (const [id, list] of Object.entries(groupAnswers)) {
      if (!Array.isArray(list)) throw bad(t.unreadableAnswer(id));
      for (const a of list) {
        const x = record(a);
        if (!validBinding(x)) throw bad(t.unreadableAnswer(id));
        if (!isText(x["at"]) || !DEVIATIONS.includes(x["deviation"] as Deviation) || !isText(x["reason"]) || !isBasis(x["files"]) || !isText(x["group"])
          || !Array.isArray(x["code"]) || x["code"].length === 0 || !x["code"].every(isText)) throw bad(t.unreadableAnswer(id));
      }
    }
  }
  const tracking = r["tracking"];
  if (tracking !== undefined && !validTracking(tracking, r["findings"] as StoredFinding[])) throw bad(t.unreadableShape);
  return {
    ...(tests ? { tests } : {}),
    ...(tracking ? { tracking } : {}),
    verdicts: r["verdicts"] as StoredReview["verdicts"], findings: r["findings"] as StoredFinding[], nextFinding: r["nextFinding"], answers: r["answers"] as StoredReview["answers"], outside: r["outside"] as StoredReview["outside"], decision: (d ?? null) as StoredDecision | null,
    ...(docsOut ? { docsOut: docsOut as Record<string, { reason: string; at: string }> } : {}),
    ...(groupAnswers ? { groupAnswers: groupAnswers as Record<string, StoredGroupAnswer[]> } : {}),
  };
}

// ------------------------------------------------------------------ what ainalyxr read, per point

/** What the review is computed from, all of it as it is now. */
export interface ReviewInput {
  questions?: { points: string[]; settings: string[] };
  readonly gaps?: readonly string[];
  readonly guidanceCut?: readonly string[];
  readonly criteria?: Readonly<Record<string, string>>;
  readonly environmentFiles?: Readonly<Record<string, readonly string[]>>;
  readonly classification: ClassView & { readonly answersHash?: string };
  readonly readings: Readings;
  readonly relations: readonly Relation[];
  /** True where the import reader supports every code language in scope. */
  readonly importsRead: boolean;
  readonly unresolvedImports?: readonly { file: string; line: number }[];
  /** The stored overview's answer of the whole project, or null. */
  readonly overview: unknown;
  /** Every file ainalyxr read, with its hash now. */
  readonly now: ReadonlyMap<string, string>;
  /** Files in scope, code and guidance. */
  readonly scoped: readonly string[];
  readonly guidance: readonly string[];
  readonly state: string;
  /** The statements of the accepted guidance as check points (stage 2); none before the acceptance. */
  readonly statements?: readonly GuidancePoint[];
  /** Only a current acceptance can support a verdict of "met" at GD0. */
  readonly guidanceAcceptedAt?: string | null;
  /** Files by which the guidance of the stored overview differs from the guidance now (decision 86). */
  readonly overviewShift?: readonly string[];
  /** The documentation as it counts now, and the files the user took out of it (decision 88). */
  readonly docs?: { readonly files: readonly string[]; readonly out: readonly { readonly path: string; readonly reason: string }[] };
  /**
   * The groups the code is asked in, where the project does not fit one call with the chosen
   * model (decision 90); null or absent where it does.
   */
  readonly division?: readonly CheckGroup[] | null;
}

const places = (list: readonly { file: string; line: number }[]): Place[] => list.slice(0, 3).map((x) => ({ path: x.file, line: x.line }));

/** Import cycles among files, each as the files in it. Tarjan's algorithm over the read imports. */
export function cyclesOf(relations: readonly Relation[]): string[][] {
  const next = new Map<string, Set<string>>();
  for (const r of relations) if (r.from !== r.to) next.set(r.from, (next.get(r.from) ?? new Set()).add(r.to));
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const stack: string[] = [];
  const on = new Set<string>();
  const out: string[][] = [];
  let i = 0;
  const visit = (v: string) => {
    index.set(v, i); low.set(v, i); i++;
    stack.push(v); on.add(v);
    for (const w of next.get(v) ?? []) {
      if (!index.has(w)) { visit(w); low.set(v, Math.min(low.get(v)!, low.get(w)!)); } else if (on.has(w)) low.set(v, Math.min(low.get(v)!, index.get(w)!));
    }
    if (low.get(v) === index.get(v)) {
      const scc: string[] = [];
      let w: string;
      do { w = stack.pop()!; on.delete(w); scc.push(w); } while (w !== v);
      if (scc.length > 1) out.push(scc.sort());
    }
  };
  for (const v of [...next.keys()].sort()) if (!index.has(v)) visit(v);
  return out;
}

const firstOf = <T extends { file: string }>(list: readonly T[]) => [...new Map(list.map((x) => [x.file, x])).values()];

/** What ainalyxr read that bears on a point; facts, never a verdict. */
export function factsOf(id: string, input: ReviewInput, support?: Set<string>): Evidence[] {
  const { readings: r } = input;
  const fact = (text: string, list: readonly { file: string; line: number }[] = []): Evidence => {
    if (support) for (const item of list) support.add(item.file);
    return { kind: "fact", text, places: places(list) };
  };
  if (support) {
    for (const path of input.environmentFiles?.[id] ?? []) support.add(path);
    if (["SC1", "SC2", "SC3"].includes(id)) {
      for (const path of [...r.packageFiles, ...r.unreadablePackageFiles, ...r.notReadPackageFiles.map((f) => f.path)]) support.add(path);
    }
  }
  const statement = input.statements?.find((s) => s.id === id);
  // The quote of a statement is read from its file by ainalyxr, not said by a model.
  if (statement) return [fact(T().statements.fact(statement.file, statement.line, statement.quote), [{ file: statement.file, line: statement.line }])];
  const t = T().review.facts;
  const NAME_HINT = t.nameHint;
  const sig = (kind: string) => r.signals.filter((s) => s.kind === kind);
  const eff = (kind: string) => r.effects.filter((e) => e.kind === kind);
  const net = () => {
    const links = r.links;
    return links.length === 0 ? fact(t.netNone + NAME_HINT)
      : fact(t.net(links.length, new Set(links.map((l) => l.file)).size, [...new Set(links.flatMap((l) => (l.target ? [l.target] : [])))].slice(0, 6)), firstOf(links));
  };
  const listen = () => {
    const s = sig("Eingang");
    return s.length === 0 ? fact(t.listenNone + NAME_HINT) : fact(t.listen(s.length), firstOf(s));
  };
  const secrets = () => {
    const s = sig("Geheimnis");
    return s.length === 0 ? fact(t.secretsNone + NAME_HINT) : fact(t.secrets(s.length, new Set(s.map((x) => x.file)).size), firstOf(s));
  };
  const writes = () => {
    const s = [...sig("Schreiben"), ...eff("Dateien")];
    return s.length === 0 ? fact(t.writesNone + NAME_HINT) : fact(t.writes(s.length), firstOf(s));
  };
  const packages = () => r.packages.length === 0
    // The files read stand as places, so that one can open them from the fact.
    ? fact(r.packageFiles.length === 0 ? t.packagesNoFile : t.packagesNone(r.packageFiles.join(", ")), r.packageFiles.map((file) => ({ file, line: 1 })))
    : fact(t.packages(r.packageFiles.length, new Set(r.packages.map((p) => p.name)).size, [...new Set(r.packages.map((p) => p.name))].slice(0, 12).join(", "), new Set(r.packages.map((p) => p.name)).size > 12), firstOf(r.packages));
  const tests = () => r.tests.length === 0 ? fact(t.testsNone + NAME_HINT) : fact(t.tests(r.tests.length), r.tests.map((file) => ({ file, line: 1 })));
  // What ainalyxr reads about the tests without running them (decision 87); nothing where no test file is found.
  const tr = r.testReading;
  const scopedTests = () => !tr || r.tests.length === 0 ? [] : [tr.scoped.length === 0 ? fact(t.testsScopedNone(r.tests.length)) : fact(t.testsScoped(tr.scoped.length, r.tests.length), tr.scoped.map((file) => ({ file, line: 1 })))];
  const checks = () => {
    if (!tr || tr.counts.length === 0) return [];
    const none = tr.counts.filter((c) => c.checks === 0);
    const fewer = tr.counts.filter((c) => c.checks > 0 && c.checks < c.tests);
    const list = (xs: typeof none) => xs.slice(0, 8).map((c) => c.file).join(", ") + (xs.length > 8 ? T().review.claims.more(xs.length - 8) : "");
    return [fact((none.length ? t.unchecked(none.length, list(none)) : t.uncheckedNone(tr.counts.length)) + (fewer.length ? t.fewer(list(fewer)) : ""), [...none, ...fewer].map((c) => ({ file: c.file, line: 1 })))];
  };
  const reached = () => !tr || r.tests.length === 0 ? [] : [fact(tr.reached ? t.reached(tr.reached.n, tr.reached.of) : t.reachedUnread)];
  const docs = () => {
    const d = input.docs;
    if (!d) return [];
    const out = d.out.length ? " " + t.docsOut(d.out.map((o) => `${o.path} (${o.reason})`).join(", ")) : "";
    return [fact((d.files.length ? t.docs(d.files.length, d.files.join(", ")) : t.docsNone) + out, d.files.map((file) => ({ file, line: 1 })))];
  };
  const cycles = () => {
    const found = cyclesOf(input.relations);
    if (!input.importsRead) return fact(t.cyclesUnread);
    return found.length === 0 ? fact(t.cyclesNone(input.relations.length))
      : fact(t.cycles(found.length, found.slice(0, 3).map((c) => c.join(" → ")).join("; ")), found.flat().map((file) => ({ file, line: 1 })));
  };
  const exclusions = () => {
    const g = r.guidance.filter((x) => x.kind === "Ausschluss");
    return g.length === 0 ? fact(t.exclusionsNone + NAME_HINT) : fact(t.exclusions(g.length), firstOf(g));
  };
  // The overview's L2 says which functions the guidance names; made with another guidance, it may be wrong there.
  const basis = () => (input.overviewShift?.length ? [fact(t.overviewBasis(input.overviewShift.join(", ")))] : []);
  const programs = () => {
    const e = eff("Programme");
    return e.length === 0 ? fact(t.programsNone + NAME_HINT) : fact(t.programs(e.length), firstOf(e));
  };
  const threads = () => {
    const s = sig("Nebenläufig");
    return s.length === 0 ? fact(t.threadsNone + NAME_HINT) : fact(t.threads(s.length), firstOf(s));
  };
  switch (id) {
    case "CX2": case "MA2": case "RE1": return [net()];
    case "DF3": case "SE1": case "RE4": return [listen(), net()];
    case "SE2": case "DF1": return [listen(), net(), writes()];
    case "DF2": return [secrets(), writes(), net()];
    case "SE3": return [secrets(), net()];
    case "DS1": case "DS3": return [writes()];
    case "DS2": return [writes(), secrets()];
    case "RE3": return [threads()];
    case "SE4": return [programs()];
    // Every capability ainalyxr reads without AI, each to be traced back to the guidance (decision 86).
    case "UB2": return [programs(), net(), listen(), writes(), secrets(), ...basis()];
    case "UB1": return basis();
    case "SC1": case "SC2": case "SC3": return [packages(), ...packageFilesNotRead(r).map((n) => fact(n.text, n.files.map((file) => ({ file, line: 1 }))))];
    case "TE1": case "TE2": return [tests(), ...scopedTests(), ...checks()];
    case "TE3": return [tests()];
    case "TE4": return [tests(), ...reached()];
    case "TE5": return [tests(), ...scopedTests(), ...checks(), ...reached()];
    case "TE6": return [tests(), ...scopedTests()];
    case "DO1": case "DO2": return docs();
    case "MI2": case "MI3": case "LY2": {
      const gaps = input.unresolvedImports ?? [];
      return gaps.length ? [cycles(), fact(t.unresolvedImports(gaps.length), gaps)] : [cycles()];
    }
    case "UB3": return [exclusions(), ...basis()];
    default: return [];
  }
}

/** What the overview of the whole project says that bears on a point; claims of a model. */
export function claimsOf(id: string, overview: unknown): string[] {
  const a = record(overview);
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const list = (v: unknown) => (Array.isArray(v) ? v.map(record) : []);
  const l1 = str(record(a["L1"])["aussage"]);
  const l4 = record(a["L4"]);
  const l5 = list(a["L5"]);
  const l7 = record(a["L7"]);
  const l8 = list(a["L8"]);
  const out: string[] = [];
  const tc = T().review.claims;
  const push = (key: string, text: string) => { if (text) out.push(tc.claim(key, text)); };
  const outside = (kinds: readonly string[]) => {
    const hits = l8.filter((x) => kinds.includes(str(x["art"])));
    return hits.length === 0 ? tc.noOutside : hits.slice(0, 8).map((x) => `${str(x["komponente"])} → ${str(x["gegenstelle"])} (${str(x["art"])})`).join("; ") + (hits.length > 8 ? tc.more(hits.length - 8) : "");
  };
  switch (id.slice(0, 2)) {
    case "CX": push("L1", l1); if (id === "CX2") push("L8", outside(["Netz"])); break;
    case "MA": push("L4", str(l4["aussage"])); if (str(l4["muster"])) push(tc.patternKey, tc.pattern(str(l4["muster"]), str(l4["muster_vorgabe"]))); if (id === "MA2") push("L8", outside(["Netz"])); break;
    case "MI": push("L5", l5.length === 0 ? "" : tc.components(l5.length, l5.slice(0, 12).map((x) => str(x["komponente"])).join(", "))); if (id !== "MI1") push("L7", tc.relations(list(l7["beziehungen"]).length)); break;
    case "LY": push("L4", str(l4["aussage"])); { const layers = list(l4["schichten"]); if (layers.length) push(tc.layersKey, layers.map((x) => str(x["name"])).join(", ")); } break;
    case "DS": push("L8", outside(["Dateien", "System"])); break;
    case "DF": push("L8", outside(["Netz", "Dateien", "Umgebung", "Programme"])); break;
    case "RE": if (id === "RE1" || id === "RE4") push("L8", outside(["Netz"])); break;
    case "SE": push("L8", outside(["Netz", "Programme", "Umgebung"])); break;
    // The words are what a model writes into a free field of the answer; an answer in English says them in English.
    case "SC": { const deps = list(a["L3"]).filter((x) => /abhängig|fremd|bibliothek|dependen|third.party|librar/i.test(str(x["art"]))); if (deps.length) push("L3", deps.map((x) => str(x["inhalt"])).join(" ")); } break;
    case "TE": { const t = list(a["L3"]).filter((x) => /test/i.test(str(x["art"]))); if (t.length) push("L3", t.map((x) => str(x["inhalt"])).join(" ")); } break;
    // The functions the overview names, all of them: the yardstick of the documentation (decision 88).
    case "DO": {
      const functions = list(a["L2"]).map((x) => str(x["funktion"])).filter((x) => x !== "");
      push("L1", l1);
      push("L2", functions.length ? tc.allFunctions(functions.length, functions.join("; ")) : tc.noFunctions);
      break;
    }
    case "UB": {
      push("L1", l1);
      const without = list(a["L2"]).filter((x) => /^(?:keine|none)$/i.test(str(x["vorgabe"])));
      push("L2", tc.functions(list(a["L2"]).length, without.length));
      // For UB2 the functions without guidance by name, and every effect outside: what is to be traced back.
      if (id === "UB2") {
        if (without.length) push("L2", tc.unrequested(without.slice(0, 12).map((x) => str(x["funktion"])).join("; ") + (without.length > 12 ? tc.more(without.length - 12) : "")));
        push("L8", outside(["Netz", "Dateien", "Umgebung", "Programme", "Anzeige", "System"]));
      }
      break;
    }
  }
  return out;
}

// ------------------------------------------------------------------ the view

export interface PointAnswerView {
  readonly cycleId?: string;
  readonly at: string;
  readonly deviation: Deviation;
  readonly reason: string;
  readonly unseen: readonly string[];
  readonly with: readonly string[];
  /** Structured reasons for reports that are rendered in a language chosen later. */
  readonly change?: { files: string[]; criterion: boolean };
  readonly stale: readonly string[];
  readonly run: unknown;
}

/** An answer for one group of source files (decision 90). */
export interface GroupAnswerView extends PointAnswerView {
  readonly group: string;
  readonly code: readonly string[];
}

/** A group of today and its answer for this point; null where it has none in force. */
export interface GroupRow {
  readonly name: string;
  /** How many source files it holds; the paths are in the summary's question about check points. */
  readonly files: number;
  readonly lines: number;
  /** Whether a question about one point with its code fits a call of the chosen model. */
  readonly fits: boolean;
  readonly answer: GroupAnswerView | null;
}

/**
 * A point asked in groups (decision 90). There is no answer for the whole point: each group's
 * answer stands for its files. The kind of answer asked last is in force; the other is shown as earlier.
 */
export interface PointGroupsView {
  /** Today's groups; empty where the project is asked in one call, or for a point about the documentation. */
  readonly division: readonly GroupRow[];
  /** Answers in force whose files are no group of today: from an earlier division. */
  readonly former: readonly GroupAnswerView[];
  /** Group answers older than the answer about the whole project, which is in force. */
  readonly older: readonly GroupAnswerView[];
  /** Today's groups without an answer for their files as they are now. */
  readonly open: readonly string[];
  /** The answer about the whole project, where group answers are newer. */
  readonly wholeBefore: PointAnswerView | null;
}

export interface FindingView extends StoredFinding {
  challenges?: import("./challenge.js").ChallengeView[];
  repair?: Pick<Repair, "revision" | "at" | "proof" | "reason">;
  fixed?: boolean;
  recurrence?: "possible" | "confirmed";
  /** From an answer that is no longer the point's latest. */
  readonly earlier: boolean;
  /** Files of its places that changed since the answer. */
  readonly stale: boolean;
}

export interface ReviewPoint {
  readonly tests?: TestStatus;
  readonly questionOpen?: true;
  readonly id: string;
  readonly group: string;
  readonly question: string;
  readonly met: string;
  readonly text: string;
  readonly must: boolean;
  readonly why: string;
  readonly applies: boolean;
  readonly source: Source;
  /** Where no model is asked, the reason. */
  readonly notAsked: string | null;
  /** The round it is asked in together with others (decision 84); null where it is asked only on its own or not at all. */
  readonly round: PointRound | null;
  readonly verdict: Verdict;
  /** The stored verdict where there is one; the effective verdict may differ (a finding that holds). */
  readonly stored: StoredVerdict | null;
  /** Why the effective verdict is what it is, where it is not the user's own. */
  readonly because: string;
  /** Files or other parts of the basis that changed since the verdict was set. */
  readonly stale: readonly string[];
  readonly facts: readonly Evidence[];
  readonly claims: readonly string[];
  /** The answer about the whole project, where it is the kind of answer in force. */
  readonly answer: PointAnswerView | null;
  /** Answers by group (decision 90); null where the point is asked in one call and has none. */
  readonly groups: PointGroupsView | null;
  /** An answer holds for the files as they are now: the whole project's, or one for every group of today. */
  readonly answered: boolean;
  /** A current AI answer reports a deviation after the human verdict (decision 92). */
  readonly newDeviation: boolean;
  readonly findings: readonly FindingView[];
  readonly outside: { readonly text: string; readonly at: string } | null;
  /** May go into a bulk confirmation of its group now. */
  readonly unremarkable: boolean;
  /** What is needed before it can count for the rule. */
  readonly missing: string;
}

export interface RuleView {
  /** Every mandatory point met, not applicable with a reason, or its residual risk accepted, none stale. */
  readonly holds: boolean;
  readonly must: number;
  readonly counts: Readonly<Record<Verdict, number>>;
  readonly blocking: readonly string[];
  readonly stale: readonly string[];
  /** At high need the rule asks for separate roles and four eyes; a local service for one person cannot evidence that. */
  readonly roles: "eine Person" | "nicht belegt";
}

export interface DecisionView extends StoredDecision {
  /** Why it no longer stands for today, or empty. */
  readonly stale: readonly string[];
}

export interface ReviewView {
  readonly points: readonly ReviewPoint[];
  /** Points with a verdict that no longer apply after the classification changed. */
  readonly former: readonly { readonly id: string; readonly verdict: StoredVerdict }[];
  readonly rule: ReviewRuleView;
  readonly decision: DecisionView | null;
  readonly findings: readonly FindingView[];
  readonly need: string;
  readonly hostile: boolean;
  readonly state: string;
}
type ReviewRuleView = RuleView;

const changedIn = (basis: Basis, now: ReadonlyMap<string, string>): string[] =>
  Object.entries(basis).filter(([path, hash]) => now.get(path) !== hash).map(([path]) => path).sort();

/** The points as they stand now: GD0, the statements of the accepted guidance, and the applying ones of the classification. */
export function planOf(c: ClassView, statements: readonly GuidancePoint[] = []): PointView[] {
  const vg0: PointView = { id: "GD0", text: vg0Text(), when: T().classification.always, whenHint: "", applies: true, must: true, why: "", source: "katalog" };
  const ts = T().statements;
  const own = statements.map((s): PointView => ({
    id: s.id, text: s.quote, when: "", whenHint: "", applies: true, must: s.must, why: ts.why(ts.kinds[s.kind], s.must, s.tragend), source: "vorgabe",
  }));
  return [vg0, ...own, ...c.points.filter((p) => p.applies)];
}

/** The files a point's facts cite, and the guidance: what a verdict on it rests on besides an answer. */
export function basisOf(id: string, input: ReviewInput, stored: StoredReview): Pick<StoredVerdict, "files" | "importScope" | "evidence" | "criterion"> {
  const { whole, groups } = inForce(stored, id);
  const answered = [whole, ...groups].flatMap((a) => Object.keys(a?.files ?? {}));
  const support = new Set(input.guidance);
  factsOf(id, input, support);
  const paths = new Set([...support, ...answered]);
  // Absence of cycles rests on the entire graph, including files with no edges.
  const importScope = id === "MI2" ? [...input.scoped].sort() : [];
  for (const path of importScope) paths.add(path);
  const files = Object.fromEntries([...paths].filter((p) => input.now.has(p)).sort().map((p) => [p, input.now.get(p)!]));
  const criterion = input.criteria?.[id];
  return { files, evidence: [...support].sort(), ...(criterion ? { criterion } : {}), ...(id === "MI2" ? { importScope } : {}) };
}

/** Stable reason keys are also used by frozen review states. Translate only for display. */
export type VerdictChange = { kind: "file"; path: string }
  | { kind: "testUnverified" | "testChanged" | "questionChanged" | "criterion" | "outsideChanged" | "acceptance" | "cycleEvidence" };

function verdictChanges(id: string, s: Partial<StoredVerdict> & { files: Basis }, input: ReviewInput, support: Set<string>, auto: boolean): VerdictChange[] {
  const paths = new Set(changedIn(s.files, input.now));
  const graph = id === "MI2";
  const earlier = new Set((graph ? s.importScope : s.evidence) ?? Object.keys(s.files));
  const today = graph ? new Set(input.scoped) : support;
  for (const path of today) if (!earlier.has(path) || !Object.hasOwn(s.files, path)) paths.add(path);
  if (graph || s.evidence) for (const path of earlier) if (!today.has(path)) paths.add(path);
  const changes: VerdictChange[] = [...paths].sort().map((path) => ({ kind: "file", path }));
  if (s.outsideChanged) changes.push({ kind: "outsideChanged" });
  if (s.criterion !== input.criteria?.[id]) changes.push({ kind: "criterion" });
  if (id === "GD0" && s.v === "erfuellt" && !changes.length &&
      (!input.guidanceAcceptedAt || s.acceptedAt !== input.guidanceAcceptedAt)) changes.push({ kind: "acceptance" });
  if (s.bulk && graph && !auto && !changes.length) changes.push({ kind: "cycleEvidence" });
  return changes;
}

/**
 * The answers of a point in force: the kind asked last (decision 90). Group answers are in force
 * when one of them is newer than the answer about the whole project, or there is none.
 */
export function inForce(stored: StoredReview, id: string): { whole: StoredPointAnswer | null; groups: StoredGroupAnswer[]; older: StoredGroupAnswer[]; wholeBefore: StoredPointAnswer | null } {
  const whole = stored.answers[id] ?? null;
  const list = stored.groupAnswers?.[id] ?? [];
  const latest = list.reduce<string | null>((m, a) => (m === null || a.at > m ? a.at : m), null);
  if (latest !== null && (whole === null || latest > whole.at)) return { whole: null, groups: list, older: [], wholeBefore: whole };
  return { whole, groups: [], older: list, wholeBefore: null };
}

export function blocks(f: FindingView): boolean {
  return f.v === "stimmt" && !f.fixed;
}

export function missingWithoutGap(path: string, input: ReviewInput): boolean {
  return !input.now.has(path) && !input.gaps?.some((p) => p === path || path.startsWith(p.replace(/\/$/, "") + "/"));
}

function latestConfirmation(findings: readonly FindingView[]): number {
  return findings.reduce((n, f) => Math.max(n, f.repair?.revision ?? 0), 0);
}

export function reviewOf(stored: StoredReview, input: ReviewInput): ReviewView {
  return evaluateReview(stored, input).view;
}

export function evaluateReview(stored: StoredReview, input: ReviewInput) {
  const verdictReasons: Record<string, VerdictChange[]> = {};
  const c = input.classification;
  const plan = planOf(c, input.statements);
  const t = T().review;
  const statementOf = (id: string) => input.statements?.find((s) => s.id === id);
  const inPlan = new Set(plan.map((p) => p.id));
  const codeNow = new Set(input.scoped.filter((p) => !input.guidance.includes(p)));
  const forces = new Map<string, ReturnType<typeof inForce>>();
  const force = (point: string) => forces.get(point) ?? forces.set(point, inForce(stored, point)).get(point)!;
  // The answer a finding came from, and whether it is in force.
  const originOf = (f: StoredFinding): { answer: StoredPointAnswer | undefined; current: boolean } => {
    const k = force(f.point);
    if (f.group === undefined) {
      const answer = stored.answers[f.point];
      return { answer: answer?.at === f.answerAt ? answer : undefined, current: k.whole?.at === f.answerAt };
    }
    const own = (a: StoredGroupAnswer) => a.group === f.group && a.at === f.answerAt;
    const current = k.groups.find(own);
    return { answer: current ?? (stored.groupAnswers?.[f.point] ?? []).find(own), current: current !== undefined };
  };
  // A finding taken over from a file comment belongs to no answer: it is never "earlier", and stale once its file changed.
  const findings: FindingView[] = stored.findings.map((f) => {
    if (f.from) return { ...f, earlier: false, stale: input.now.get(f.from.path) !== f.from.sha256 };
    const { answer, current } = originOf(f);
    const files = f.cited ?? answer?.files;
    return { ...f, earlier: !current, stale: f.places.some((p) => !files || !Object.hasOwn(files, p.path) || input.now.get(p.path) !== files[p.path]) };
  });
  const division = input.division ?? [];
  const points = plan.map((p): ReviewPoint => {
    const own = p.source === "zielumgebung";
    const statement = p.source === "vorgabe" ? statementOf(p.id) : undefined;
    const check = own || statement ? undefined : checkOf(p.id);
    // TE4 holds to the coverage target in force: the fixed one, or the higher one of the target environment (decision 87).
    const [question, met] = statement ? [statement.question, T().statements.met(statement.kind === "ausschluss")] : own ? [p.text, t.envMet]
      : check ? [check.question, p.id === "TE4" ? t.te4Met(c.environment?.coverage ?? COVERAGE_TARGET) : check.met] : [p.text, ""];
    const s = stored.verdicts[p.id] ?? null;
    const mine = findings.filter((f) => f.point === p.id);
    const tests = sourceOf(p.id) === "T" ? testStatus(stored, input, p.id) : undefined;
    const repairs = stored.tracking?.repairs ?? [];
    const support = new Set(input.guidance);
    const facts = factsOf(p.id, input, s || repairs.length ? support : undefined);
    for (const f of mine) {
      const repair = repairs.findLast((r) => r.observations.includes(f.id));
      if (!repair) continue;
      const { revision, at, proof, reason } = repair;
      f.repair = { revision, at, proof, reason };
      f.fixed = f.v === "stimmt" && !repair.invalid &&
        !verdictChanges(p.id, repair.basis, input, support, false).length &&
        repair.missing.every((path) => missingWithoutGap(path, input)) &&
        (proof.kind !== "test" || carries(tests, proof)) &&
        (proof.kind !== "external" || !!stored.outside[p.id]) &&
        (proof.kind !== "place" || (DOC_POINTS.includes(p.id) ? input.docs?.files : input.scoped)?.includes(proof.path) === true) &&
        (proof.kind !== "removed" || JSON.stringify(repair.callers) === JSON.stringify([...input.scoped].sort()));
    }
    // The next reserved number dates a new observation relative to the fix. Only
    // a human association can identify the old finding, including between cycles.
    if (repairs.length) for (const f of mine) {
      if (f.fixed || f.v === "stimmtnicht" || f.v === "unerheblich" || f.criterion !== input.criteria?.[p.id]) continue;
      const link = stored.tracking?.links.find((l) => l.observation === f.id);
      if (link?.target === null) continue;
      const previous = repairs.some((r) => f.n >= r.firstNumber && r.basis.criterion === f.criterion &&
        r.observations.some((id) => (!link || id === link.target) && mine.some((other) => other.id === id)));
      if (previous) f.recurrence = link && f.v === "stimmt" ? "confirmed" : "possible";
    }
    const holding = mine.filter(blocks);
    const needsVerdict = s?.v === "erfuellt" && latestConfirmation(mine) > (s.affirmedThrough ?? 0);
    const auto = p.id === "MI2" && codeNow.size > 0 && input.importsRead && !input.unresolvedImports?.length && cyclesOf(input.relations).length === 0;
    const verdict: Verdict = s && (s.v === "risiko" || s.v === "na") ? s.v : holding.length > 0 ? "nicht" : needsVerdict ? "offen" : s ? s.v : auto ? "auto" : "offen";
    const because = verdict === "nicht" && holding.length > 0 && s?.v !== "nicht" ? t.because.findings(holding.map((f) => "B" + f.n).join(", "), holding.length)
      : needsVerdict ? t.because.confirm : verdict === "auto" ? t.because.auto : "";
    const k = force(p.id);
    const reasons = s ? verdictChanges(p.id, s, input, support, auto) : [];
    const questionOpen = input.questions?.points.includes(p.id);
    if (s?.v === "erfuellt" && (questionOpen || s.questionChanged)) reasons.push({ kind: "questionChanged" });
    if (s?.v === "erfuellt" && tests && !tests.covered) reasons.push({ kind: s.testRefs ? "testChanged" : "testUnverified" });
    verdictReasons[p.id] = reasons;
    const stale = reasons.map((r) => r.kind === "file" ? r.path : t[r.kind]).sort();
    // An answer made with another guidance rests on another basis, like one whose files changed (decision 86).
    // A question about the documentation carries the documentation alone: its basis is that set of files (decision 88).
    const viewOf = (a: StoredPointAnswer): PointAnswerView => {
      const shift = DOC_POINTS.includes(p.id) ? docsShift(a.files, input.docs?.files ?? [])
        : "group" in a ? guidanceShift(a.files, input.guidance, codeNow) : docsShift(a.files, input.scoped);
      const files = [...new Set([...changedIn(a.files, input.now), ...shift])];
      const criterion = a.criterion !== input.criteria?.[p.id];
      const stale = criterion ? [...files, t.criterion] : files;
      return { ...(a.cycleId ? { cycleId: a.cycleId } : {}), at: a.at, deviation: a.deviation, reason: a.reason,
        unseen: a.unseen, with: a.with, stale, ...(stale.length ? { change: { files, criterion } } : {}), run: a.run };
    };
    const groupView = (a: StoredGroupAnswer): GroupAnswerView => ({ ...viewOf(a), group: a.group, code: a.code });
    const answer = k.whole ? viewOf(k.whole) : null;
    // The documentation is asked on its own and never in groups (decision 88).
    const today = DOC_POINTS.includes(p.id) ? [] : division;
    const inForceViews = k.groups.map(groupView);
    const rows: GroupRow[] = today.map((g) => ({
      name: g.name, files: g.files.length, lines: g.lines, fits: g.fits,
      answer: inForceViews.find((a) => groupKey(a.code) === groupKey(g.files)) ?? null,
    }));
    const todayKeys = new Set(today.map((g) => groupKey(g.files)));
    const groups: PointGroupsView | null = rows.length > 0 || k.groups.length > 0 || k.older.length > 0 ? {
      division: rows,
      former: inForceViews.filter((a) => !todayKeys.has(groupKey(a.code))),
      older: k.older.map(groupView),
      open: rows.filter((r) => r.answer === null || r.answer.stale.length > 0).map((r) => r.name),
      wholeBefore: k.wholeBefore ? viewOf(k.wholeBefore) : null,
    } : null;
    const answered = answer ? answer.stale.length === 0 : rows.length > 0 && groups !== null && groups.open.length === 0;
    const deviates = (a: Pick<PointAnswerView, "deviation">) => a.deviation === "ja" || a.deviation === "teilweise";
    const claimed = [k.whole, ...k.groups].some((a) => a !== null && deviates(a));
    // Only answers for today's files and groups can raise a notice. A claim never casts a vote.
    const newDeviation = s !== null && [answer, ...rows.map((r) => r.answer)]
      .some((a) => a !== null && a.at > s.at && !a.stale.length && deviates(a));
    const unremarkable = !questionOpen && !p.must && verdict === "auto" && !claimed && !mine.some((f) => f.v === "offen" || f.v === "stimmt" || f.v === "test") && stale.length === 0;
    const counts = verdict === "erfuellt" || verdict === "risiko" || verdict === "na";
    const missing = questionOpen && verdict !== "risiko" && verdict !== "na" ? t.questionOpen : stale.length > 0 && counts ? t.missing.stale(stale.join(", "))
      : counts ? "" : verdict === "nicht" ? t.missing.notMet
      : verdict === "auto" ? t.missing.auto : p.id === "GD0" && !input.guidanceAcceptedAt ? t.missing.vg0
      : tests && !tests.ready ? t.missing.test : t.missing.yours;
    return {
      id: p.id, group: own ? "EN" : p.id.slice(0, 2), question, met, text: p.text, must: p.must, why: p.why, applies: true, source: own || statement ? "KM" : sourceOf(p.id),
      notAsked: notAskedOf(p.id), round: roundOf(p.id, statement, own), verdict, stored: s, because, stale, facts, claims: claimsOf(p.id, input.overview), answer, groups, answered,
      ...(tests ? { tests } : {}), ...(questionOpen ? { questionOpen: true as const } : {}), newDeviation, findings: mine, outside: stored.outside[p.id] ?? null, unremarkable, missing,
    };
  });
  const mandatory = points.filter((p) => p.must);
  const countsBy = Object.fromEntries(VERDICT_KEYS.map((k) => [k, mandatory.filter((p) => p.verdict === k).length])) as Record<Verdict, number>;
  const ok = (p: ReviewPoint) => (p.verdict === "erfuellt" || p.verdict === "risiko" || p.verdict === "na") && p.stale.length === 0;
  const rule: RuleView = {
    holds: !input.questions?.settings.length && mandatory.every(ok), must: mandatory.length, counts: countsBy,
    blocking: [...mandatory.filter((p) => !ok(p)).map((p) => p.id), ...input.questions?.settings ?? []],
    stale: mandatory.filter((p) => p.stale.length > 0).map((p) => p.id),
    roles: c.need === "hoch" ? "nicht belegt" : "eine Person",
  };
  const d = stored.decision;
  const reasons = d ? decisionChanges(d, stored, input, mandatory, rule.holds, findings) : [];
  const decision: DecisionView | null = d ? { ...d, stale: reasons.map((r) => {
    if (r.kind === "outside") {
      // Only a fixed question is safe to add to a historical reference. Never
      // resolve a project-specific id against a later revision of the plan.
      const question = Object.hasOwn(t.checks, r.value) ? checkOf(r.value)?.question : undefined;
      return t.decisionStale.outside(question ? question + " (" + r.value + ")" : r.value);
    }
    return "value" in r ? t.decisionStale[r.kind](r.value) : t.decisionStale[r.kind];
  }) } : null;
  const view: ReviewView = {
    points, former: Object.entries(stored.verdicts).filter(([id]) => !inPlan.has(id)).map(([id, verdict]) => ({ id, verdict })),
    rule, decision, findings, need: c.need ?? "normal", hostile: c.hostile, state: input.state,
  };
  return { view, verdictReasons, decisionReasons: reasons, standard: standardOf(input, mandatory) };
}

/** Compare the confirmed classification and the mandatory plan, never translated labels or display order. */
function standardOf(input: ReviewInput, mandatory: readonly ReviewPoint[]): NonNullable<StoredDecision["standard"]> {
  const { fixed, need, hostile, environment, answersHash } = input.classification;
  return {
    classification: JSON.stringify([fixed?.at, fixed?.state, fixed?.overviewAt, answersHash, need, hostile, environment?.key, environment?.hash]),
    acceptedAt: input.guidanceAcceptedAt ?? null,
    mandatory: mandatory.map((p) => p.id).sort(),
  };
}

export type DecisionChange = { kind: "changed" | "added" | "removed" | "outside"; value: string }
  | { kind: "questionChanged" | "verdicts" | "notFixed" | "unknownStandard" | "classification" | "acceptance" | "mandatory" | "rule" };

function decisionChanges(d: StoredDecision, stored: StoredReview, input: ReviewInput, mandatory: readonly ReviewPoint[], holds: boolean, findings: readonly FindingView[]): DecisionChange[] {
  const scope = new Set(input.scoped);
  const reasons: DecisionChange[] = changedIn(d.files, input.now).map((value) => ({ kind: "changed", value }));
  for (const value of scope) if (!Object.hasOwn(d.files, value)) reasons.push({ kind: "added", value });
  for (const value of Object.keys(d.files)) if (!scope.has(value) && input.now.has(value)) reasons.push({ kind: "removed", value });
  if (d.questionChanged || (d.v === "darf" && (input.questions?.settings.length ||
    input.questions?.points.some(id => stored.verdicts[id]?.v === "erfuellt")))) reasons.push({ kind: "questionChanged" });
  if (d.reasonChanged || fingerprint(stored, findings) !== d.verdicts) reasons.push({ kind: "verdicts" });
  for (const id of d.testCoverage ?? TEST_POINTS) {
    if (stored.verdicts[id]?.v === "erfuellt" && !testStatus(stored, input, id).covered &&
        !d.outsideChanged?.includes(id) && d.v === "darf") reasons.push({ kind: "outside", value: id });
  }
  for (const value of d.outsideChanged ?? []) reasons.push({ kind: "outside", value });
  if (!input.classification.fixed) reasons.push({ kind: "notFixed" });
  else if (!d.standard) reasons.push({ kind: "unknownStandard" });
  else {
    const now = standardOf(input, mandatory);
    if (now.classification !== d.standard.classification) reasons.push({ kind: "classification" });
    if (now.acceptedAt !== d.standard.acceptedAt) reasons.push({ kind: "acceptance" });
    if (JSON.stringify(now.mandatory) !== JSON.stringify(d.standard.mandatory)) reasons.push({ kind: "mandatory" });
  }
  if (!reasons.length && d.ruleHeld !== holds) reasons.push({ kind: "rule" });
  return reasons;
}

/** The verdicts and finding verdicts as one string; a decision keeps it to know whether they changed. */
function fingerprint(s: StoredReview, findings: readonly FindingView[]): string {
  return JSON.stringify([Object.entries(s.verdicts).sort(([a], [b]) => a.localeCompare(b)).map(([id, v]) => [id, v.v, v.at]), findings.map((f) => f.repair ? [f.id, f.v, f.repair.revision, f.fixed] : [f.id, f.v])]);
}

// ------------------------------------------------------------------ changes

export type ReviewChange =
  | { readonly verdict: { readonly id: string; readonly v: UserVerdict; readonly covered?: true; readonly reason?: string } }
  | { readonly bulk: readonly string[] }
  | { readonly finding: { readonly id: string; readonly v: FindingVerdict; readonly reason?: string } }
  | { readonly takeOver: { readonly path: string; readonly index: number; readonly point: string } }
  | { readonly withdraw: { readonly id: string } }
  | { readonly outside: { readonly id: string; readonly text: string | null } }
  | { readonly docs: { readonly path: string; readonly reason: string | null } }
  | { readonly decide: { readonly v: "darf" | "darfnicht" | null; readonly reason?: string } };

const MAX_REASON = 1000;

export function readReviewChange(input: unknown): ReviewChange | null {
  const raw = record(input);
  const keys = Object.keys(raw);
  if (keys.length !== 1) return null;
  const v = record(raw[keys[0]!]);
  const reason = v["reason"] === undefined || typeof v["reason"] === "string";
  switch (keys[0]) {
    case "verdict": return typeof v["id"] === "string" && VERDICTS.includes(v["v"] as UserVerdict) && reason ? { verdict: { id: v["id"], v: v["v"] as UserVerdict, ...(v["covered"] === true ? { covered: true as const } : {}), ...(typeof v["reason"] === "string" ? { reason: v["reason"] } : {}) } } : null;
    case "bulk": return Array.isArray(raw["bulk"]) && raw["bulk"].length > 0 && raw["bulk"].every((x) => typeof x === "string") ? { bulk: raw["bulk"] as string[] } : null;
    case "finding": return typeof v["id"] === "string" && FINDING_VERDICTS.includes(v["v"] as FindingVerdict) && reason ? { finding: { id: v["id"], v: v["v"] as FindingVerdict, ...(typeof v["reason"] === "string" ? { reason: v["reason"] } : {}) } } : null;
    case "takeOver": return typeof v["path"] === "string" && Number.isInteger(v["index"]) && (v["index"] as number) >= 0 && typeof v["point"] === "string"
      ? { takeOver: { path: v["path"], index: v["index"] as number, point: v["point"] } } : null;
    case "withdraw": return typeof v["id"] === "string" ? { withdraw: { id: v["id"] } } : null;
    case "outside": return typeof v["id"] === "string" && (v["text"] === null || typeof v["text"] === "string") ? { outside: { id: v["id"], text: v["text"] as string | null } } : null;
    case "docs": return typeof v["path"] === "string" && (v["reason"] === null || typeof v["reason"] === "string") ? { docs: { path: v["path"], reason: v["reason"] as string | null } } : null;
    case "decide": return (v["v"] === "darf" || v["v"] === "darfnicht" || v["v"] === null) && reason ? { decide: { v: v["v"] as "darf" | "darfnicht" | null, ...(typeof v["reason"] === "string" ? { reason: v["reason"] } : {}) } } : null;
    default: return null;
  }
}

const clean = (text: string | undefined) => (text ?? "").replace(/\s+/g, " ").trim();

/**
 * The stored review after a change, or an error that says why it is refused. Checked against
 * the review as it is computed now, so that nothing is set on a point that does not apply.
 */
export function changedReview(stored: StoredReview, change: ReviewChange, input: ReviewInput, now: string): StoredReview {
  const t = T().review.refused;
  // The service reads the comment and calls `withHint`; here there is nothing to take it from.
  if ("takeOver" in change) throw new Error(t.hintUnknown);
  if (input.classification.fixed === null) throw new Error(t.notFixed);
  const view = reviewOf(stored, input);
  const next: StoredReview = { ...stored, verdicts: { ...stored.verdicts }, findings: stored.findings.map((f) => ({ ...f })), outside: { ...stored.outside } };
  const point = (id: string) => {
    const p = view.points.find((x) => x.id === id);
    if (!p) throw new Error(t.notAPoint(id));
    return p;
  };
  if ("verdict" in change) {
    const p = point(change.verdict.id);
    const { v } = change.verdict;
    const reason = clean(change.verdict.reason);
    if (reason.length > MAX_REASON) throw new Error(t.reasonTooLong(MAX_REASON));
    if (v === "offen") { delete next.verdicts[p.id]; return next; }
    if (v === "erfuellt" && p.questionOpen) throw new Error(T().review.questionOpen);
    if (v === "erfuellt" && p.findings.some(blocks)) throw new Error(t.metWithFinding(p.id));
    if (v === "erfuellt" && p.tests && (!p.tests.ready || change.verdict.covered !== true)) throw new Error(T().review.testRequired);
    if ((v === "na" || v === "risiko") && reason === "") throw new Error(t.needsReason(p.id, v === "na"));
    // GD0 can be met once the guidance is split and accepted for the files as they are now (stage 2).
    if (v === "erfuellt" && p.id === "GD0" && !input.guidanceAcceptedAt) throw new Error(t.vg0NotMet);
    if (next.decision && p.stored && p.stored.reason !== reason) next.decision = { ...next.decision, reasonChanged: true };
    next.verdicts[p.id] = {
      ...(v === "erfuellt" && p.tests ? { testRefs: p.tests.results.map(testRef) } : {}),
      ...(v === "erfuellt" && latestConfirmation(p.findings) ? { affirmedThrough: latestConfirmation(p.findings) } : {}),
      v, at: now, reason, ...basisOf(p.id, input, stored),
      ...(p.id === "GD0" && v === "erfuellt" ? { acceptedAt: input.guidanceAcceptedAt! } : {}),
      prev: v === "risiko" ? { v: p.verdict === "risiko" ? p.stored?.prev?.v ?? "offen" : p.verdict, at: p.verdict === "risiko" ? p.stored?.prev?.at ?? null : p.stored?.at ?? null } : null,
    };
    return next;
  }
  if ("bulk" in change) {
    for (const id of change.bulk) {
      const p = point(id);
      if (!p.unremarkable) throw new Error(t.notUnremarkable(p.id));
      next.verdicts[p.id] = { v: "erfuellt", at: now, reason: T().review.bulkReason, ...basisOf(p.id, input, stored), prev: null, bulk: true };
    }
    return next;
  }
  if ("finding" in change) {
    const f = next.findings.find((x) => x.id === change.finding.id);
    if (!f) throw new Error(t.unknownFinding);
    point(f.point);
    if (f.v !== change.finding.v && stored.tracking) {
      next.tracking = { ...stored.tracking, repairs: stored.tracking.repairs.map((r) => r.observations.includes(f.id) ? { ...r, invalid: true } : r) };
    }
    const reason = clean(change.finding.reason);
    if (reason.length > MAX_REASON) throw new Error(t.reasonTooLong(MAX_REASON));
    if (requiresFindingReason(change.finding.v) && !reason) throw new Error(t.findingReason);
    if (next.decision && (f.reason ?? "") !== (change.finding.v === "offen" ? "" : reason)) {
      next.decision = { ...next.decision, reasonChanged: true };
    }
    if (reason && change.finding.v !== "offen") f.reason = reason;
    else delete f.reason;
    f.v = change.finding.v;
    f.at = change.finding.v === "offen" ? null : now;
    return next;
  }
  if ("withdraw" in change) {
    const f = next.findings.find((x) => x.id === change.withdraw.id);
    if (!f) throw new Error(t.unknownFinding);
    if (!f.from) throw new Error(t.withdrawAnswer);
    if (f.v !== "offen") throw new Error(t.withdrawJudged(f.n));
    return { ...next, findings: next.findings.filter((x) => x !== f) };
  }
  // A file taken out of the documentation, or back in (decision 88); only a file that counts as documentation now.
  if ("docs" in change) {
    const { path } = change.docs;
    const known = [...(input.docs?.files ?? []), ...(input.docs?.out.map((o) => o.path) ?? [])];
    if (!known.includes(path)) throw new Error(t.docsUnknown(path));
    const docsOut = { ...(stored.docsOut ?? {}) };
    if (change.docs.reason === null) delete docsOut[path];
    else {
      const reason = clean(change.docs.reason);
      if (reason === "") throw new Error(t.docsReason);
      if (reason.length > MAX_REASON) throw new Error(t.reasonTooLong(MAX_REASON));
      docsOut[path] = { reason, at: now };
    }
    return { ...next, docsOut };
  }
  if ("outside" in change) {
    const p = point(change.outside.id);
    const text = change.outside.text === null ? "" : clean(change.outside.text);
    if (text.length > MAX_REASON) throw new Error(t.outsideTooLong(MAX_REASON));
    if (text === (p.outside?.text ?? "")) return stored;
    // Record the change at its source, including for older reviews. Removing the evidence
    // must not erase the reason for revisiting the verdict or the decision (decision 92).
    if (p.outside) {
      if (stored.tracking) {
        const ids = new Set(p.findings.map((f) => f.id));
        next.tracking = { ...stored.tracking, repairs: stored.tracking.repairs.map((r) =>
          r.proof.kind === "external" && r.observations.some((id) => ids.has(id)) ? { ...r, invalid: true } : r) };
      }
      if (p.stored) next.verdicts[p.id] = { ...p.stored, outsideChanged: true };
      if (next.decision) {
        const ids = new Set(next.decision.outsideChanged);
        ids.add(p.id);
        next.decision = { ...next.decision, outsideChanged: [...ids] };
      }
    }
    if (text === "") delete next.outside[p.id]; else next.outside[p.id] = { text, at: now };
    return next;
  }
  const { v } = change.decide;
  if (v === null) return { ...next, decision: null };
  const reason = clean(change.decide.reason);
  if (reason === "") throw new Error(t.decisionReason);
  if (reason.length > MAX_REASON) throw new Error(t.reasonTooLong(MAX_REASON));
  if (v === "darf" && !view.rule.holds) throw new Error(t.mayGo(view.rule.blocking.join(", ")));
  return {
    ...next,
    decision: {
      v, at: now, reason, state: input.state, ruleHeld: view.rule.holds, need: view.need, verdicts: fingerprint(next, view.findings),
      testCoverage: view.points.filter(p => p.tests?.covered).map(p => p.id),
      standard: standardOf(input, view.points.filter((p) => p.must)),
      files: Object.fromEntries(input.scoped.filter((p) => input.now.has(p)).sort().map((p) => [p, input.now.get(p)!])),
    },
  };
}

// ------------------------------------------------------------------ asking a model

export const MAX_FINDINGS_PER_POINT = 12;
/** More than this is no answer in the form asked for; it is refused, not cut. */
const HARD_FINDINGS = 40;
/** The form asks for at most three places per finding; more than this is refused, and fewer are all kept. */
const HARD_PLACES = 10;

/** One point as it goes into the prompt. */
export interface CheckPoint {
  readonly id: string;
  readonly question: string;
  readonly met: string;
  readonly facts: readonly string[];
  readonly claims: readonly string[];
}

/** The check prompt with its material as text, filled from the project or with placeholders. */
export interface CheckSlots {
  readonly state: string;
  readonly points: string;
  readonly files: string;
  readonly guidance: string;
  readonly code: string;
  /** A round about the documentation (decision 88): the documentation stands in place of the code, and no guidance file goes along. */
  readonly docs?: boolean;
  /** A question for one group of source files (decision 90): its name, place, and the files not sent. */
  readonly group?: { readonly name: string; readonly index: string; readonly total: string; readonly others: string };
}

/** The check prompt in the language now set (texts/<lang>/prompts.ts, "check"). */
export function checkText(slots: CheckSlots): string {
  const t = T().prompts;
  return [
    t.checkTask,
    t.subjectHeading + "\n\n" + (slots.docs ? t.check.subjectDocs(slots.state, slots.files) : slots.group ? t.check.subjectGroup(slots.state, slots.files, slots.group.name, slots.group.index, slots.group.total, slots.group.others) : t.check.subject(slots.state, slots.files)),
    t.check.pointsHeading + "\n\n" + slots.points + "\n",
    slots.docs ? t.check.requirementsSection + "\n\n" + slots.guidance + "\n" : t.guidanceHeading + "\n\n" + t.numberedNote + "\n\n" + slots.guidance + "\n",
    (slots.docs ? t.check.docsHeading : t.codeHeading) + "\n\n" + t.numberedNote + "\n\n" + slots.code + "\n",
    t.checkForm(MAX_FINDINGS_PER_POINT),
  ].join("\n");
}

export function pointText(p: CheckPoint): string {
  const t = T().prompts.check;
  return [
    `## ${p.id}: ${p.question}`,
    t.met(p.met),
    ...(p.id === "UB2" ? [t.ub2How] : []),
    t.readByTool,
    ...(p.facts.length ? p.facts.map((f) => `- ${f}`) : [`- ${t.nothing}`]),
    t.claimsIntro,
    ...(p.claims.length ? p.claims.map((c) => `- ${c}`) : [`- ${t.nothing}`]),
  ].join("\n");
}

export interface CheckInput {
  readonly state: string;
  readonly points: readonly CheckPoint[];
  readonly guidance: readonly PromptFile[];
  /** What the guidance rests on (decision 86); empty when nothing is to be said. */
  readonly guidanceNote?: string;
  /** The requirements accepted at GD0, for a round that holds UB1, UB2 or UB3 (decision 86). */
  readonly requirements?: readonly GuidancePoint[];
  readonly code: readonly PromptFile[];
  /** Set for a round about the documentation: `code` then holds the documentation, and `guidance` stays empty (decision 88). */
  readonly docs?: boolean;
  /**
   * Set where the code is asked in groups (decision 90): `code` holds this group's files; `others`
   * the paths of the source files in scope that are not sent with it.
   */
  readonly group?: { readonly name: string; readonly index: number; readonly total: number; readonly others: readonly string[] };
}

/** At most this many paths of other groups are listed in a group's prompt; the rest is counted. */
export const GROUP_OTHERS_LISTED = 1500;

/** The source files not sent with a group, as the prompt lists them; past the limit, how many more. */
export function othersText(others: readonly string[]): string {
  const t = T().prompts.check;
  if (others.length === 0) return t.othersNone;
  const listed = others.slice(0, GROUP_OTHERS_LISTED).join(", ");
  return others.length > GROUP_OTHERS_LISTED ? listed + t.othersMore(others.length - GROUP_OTHERS_LISTED) : listed;
}

/** The accepted requirements as lines: id, place, the model's requirement as a claim, the verbatim excerpt. */
export function requirementLines(points: readonly GuidancePoint[]): string {
  const t = T().prompts.check;
  return [t.requirementsHeading, ...points.map((p) => t.requirementLine(p.id, `${p.file}:${p.line}`, p.requirement, p.quote))].join("\n");
}

/** Points whose round compares the code with the guidance as a whole: they get the accepted requirements. */
export const WITH_REQUIREMENTS: readonly string[] = ["UB1", "UB2", "UB3", "DO1", "DO2"];

export function checkPrompt(input: CheckInput): string {
  const section = (files: readonly PromptFile[]) => files.map((f) => `=== ${f.entry.path} ===\n${numbered(f.text)}`).join("\n\n");
  return checkText({
    state: input.state,
    points: input.points.map(pointText).join("\n\n"),
    files: input.code.map((f) => `${f.entry.path} (${f.entry.lines})`).join(", "),
    guidance: input.docs
      ? (input.requirements?.length ? requirementLines(input.requirements) : T().prompts.check.noRequirements)
      : withGuidanceNote(withGuidanceNote(section(input.guidance) || T().prompts.noGuidance, input.guidanceNote),
        input.requirements?.length && input.points.some((p) => WITH_REQUIREMENTS.includes(p.id)) ? requirementLines(input.requirements) : undefined),
    code: section(input.code) || T().prompts.check.noDocs,
    ...(input.docs ? { docs: true } : {}),
    ...(input.group && !input.docs ? { group: { name: input.group.name, index: String(input.group.index), total: String(input.group.total), others: othersText(input.group.others) } } : {}),
  });
}

/** The facts of a point as lines for the prompt; places as "path:line". */
export function factLines(facts: readonly Evidence[]): string[] {
  return facts.map((e) => e.text + (e.places.length ? T().prompts.check.places(e.places.map((p) => `${p.path}:${p.line}`).join(", ")) : ""));
}

export const CHECK_OUTPUT_FIXED = 1200;
export const CHECK_OUTPUT_PER_POINT = 2500;

export function estimateCheck(codeBytes: number, codeLines: number, otherBytes: number, points: number): Estimate {
  return {
    inputTokens: inputTokens(codeBytes, codeLines, otherBytes),
    outputTokens: CHECK_OUTPUT_FIXED + CHECK_OUTPUT_PER_POINT * points,
    outputBasis: T().prompts.check.estimateBasis,
  };
}

export interface ParsedFinding { readonly detail?: FindingDetail; readonly text: string; readonly places: FindingPlace[] }
function citedFiles(places: FindingPlace[], files: Basis): Basis {
  return Object.fromEntries(places.filter((p) => Object.hasOwn(files, p.path)).map((p) => [p.path, files[p.path]!]));
}

/** Before replacing a pre-binding answer, retain its original hashes if still known. */
function retainCitations(stored: StoredReview, f: StoredFinding): StoredFinding {
  if (f.from || f.cited) return f;
  const source = f.group === undefined ? stored.answers[f.point]
    : stored.groupAnswers?.[f.point]?.find((a) => a.group === f.group && a.at === f.answerAt);
  return source?.at === f.answerAt ? { ...f, cited: citedFiles(f.places, source.files) } : f;
}
export interface ParsedPoint { readonly id: string; readonly deviation: Deviation; readonly reason: string; readonly unseen: string[]; readonly findings: ParsedFinding[] }

/**
 * Reads a model's answer for the points asked. Taken whole or refused whole: a missing point,
 * one asked twice or one not asked, an unknown deviation or an empty reason make it no answer.
 * `texts` holds exactly the files that went along; every place is checked against them.
 */
export function readCheckAnswer(answer: unknown, asked: readonly string[], texts: ReadonlyMap<string, string>): ParsedPoint[] {
  const t = T().review.answer;
  const items = record(answer)["punkte"];
  if (!Array.isArray(items) || items.length === 0) throw new Error(t.noPoints);
  const out: ParsedPoint[] = [];
  for (const raw of items.map(record)) {
    const id = typeof raw["punkt"] === "string" ? raw["punkt"].trim() : "";
    if (!asked.includes(id)) throw new Error(t.notAsked(id));
    if (out.some((p) => p.id === id)) throw new Error(t.twice(id));
    const deviation = raw["abweichung"];
    if (!DEVIATIONS.includes(deviation as Deviation)) throw new Error(t.deviation(id));
    const reason = typeof raw["begruendung"] === "string" ? raw["begruendung"].trim() : "";
    if (reason === "") throw new Error(t.reason(id));
    const befunde = answerList(raw["befunde"], "befunde");
    if (befunde.length > HARD_FINDINGS) throw new Error(t.tooMany(id));
    if (befunde.some((b) => Array.isArray(b["fundstellen"]) && b["fundstellen"].length > HARD_PLACES)) throw new Error(t.tooManyPlaces(id));
    const findings = befunde.map((b): ParsedFinding => {
      const detail = detailOf(b);
      if (!detail) throw new Error(t.detail(id));
      const places = answerList(b["fundstellen"], "fundstellen").map((loc): FindingPlace => {
        if (!completeCitation(loc)) throw new Error(t.detail(id));
        const status = checkLocation(texts, loc);
        return { path: loc.datei, lines: parseLines(loc.zeilen) as [number, number] | null,
          quote: loc.zitat, status, ...placeDetail(texts, loc, status) };
      });
      return { detail, text: typeof b["aussage"] === "string" ? b["aussage"].trim() : "", places };
    });
    if (findings.some((f) => f.text === "")) throw new Error(t.noText(id));
    const unseen = answerNotes(raw["nicht_gesehen"], "nicht_gesehen");
    out.push({ id, deviation: deviation as Deviation, reason, unseen, findings });
  }
  const missing = asked.filter((id) => !out.some((p) => p.id === id));
  if (missing.length > 0) throw new Error(t.missing(missing.join(", ")));
  return out;
}

/**
 * A hint under "look more closely" taken over by the user as a finding at a check point
 * (decision 77). Only with a place whose quote stands at or near its line, only while the file is
 * as it was commented, once per entry and point. The text is the model's, unchanged; the verdict is
 * the user's, "open" to begin with. Refused with the reason, never half done.
 */
export function withHint(stored: StoredReview, hint: LookHint, pointId: string, input: ReviewInput, ctx: { newId: () => string }): StoredReview {
  const t = T().review.refused;
  if (input.classification.fixed === null) throw new Error(t.notFixed);
  if (!reviewOf(stored, input).points.some((p) => p.id === pointId)) throw new Error(t.notAPoint(pointId));
  if (input.now.get(hint.path) !== hint.sha256) throw new Error(t.hintStale(hint.path));
  if ((hint.check !== "ok" && hint.check !== "moved") || hint.line === null || hint.quote.trim() === "") throw new Error(t.hintUnplaced);
  const text = hint.text.trim();
  if (text === "") throw new Error(t.hintEmpty);
  const same = stored.findings.find((f) => f.point === pointId && f.from && f.from.path === hint.path && f.from.sha256 === hint.sha256 && f.from.at === hint.at && f.from.index === hint.index);
  if (same) throw new Error(t.hintTaken(same.n, pointId));
  const n = stored.nextFinding;
  // A hint's line is where its quote stands; "moved" says the comment named a line beside it.
  const place: FindingPlace = { path: hint.path, lines: [hint.line, hint.line], quote: hint.quote, ...(hint.check === "ok" ? { status: "ok" } : { status: "quote_within_5_lines", found: [hint.line, hint.line] }) };
  return {
    ...stored,
    findings: [...stored.findings, { id: ctx.newId(), n, point: pointId, ...(input.criteria?.[pointId] ? { criterion: input.criteria[pointId] } : {}), answerAt: hint.at, text, places: [place], v: "offen", at: null, from: { path: hint.path, sha256: hint.sha256, at: hint.at, index: hint.index } }],
    nextFinding: n + 1,
  };
}

/**
 * The stored review with a model's answers taken over. A point's earlier answer is replaced;
 * its findings the user has not judged go with it, those the user judged stay and are marked as
 * from an earlier answer. Nothing is merged by its wording.
 */
interface AnswerContext {
  at: string; files: Basis; state: string; run: unknown; newId: () => string;
  criteria?: Readonly<Record<string, string>> | undefined;
}

export function withAnswers(stored: StoredReview, parsed: readonly ParsedPoint[], ctx: AnswerContext): StoredReview {
  const asked = new Set(parsed.map((p) => p.id));
  const next: StoredReview = {
    ...stored, answers: { ...stored.answers },
    // Taken-over hints belong to no answer: a new one does not take them away.
    findings: stored.findings.filter((f) => !(asked.has(f.point) && f.v === "offen" && !f.from)).map((f) => retainCitations(stored, f)),
  };
  let n = stored.nextFinding;
  for (const p of parsed) {
    const criterion = ctx.criteria?.[p.id];
    next.answers[p.id] = { ...(stored.tracking?.active ? { cycleId: stored.tracking.active.id } : {}), at: ctx.at, deviation: p.deviation, reason: p.reason, unseen: p.unseen, files: ctx.files, state: ctx.state,
      ...(criterion ? { criterion } : {}),
      with: parsed.map((x) => x.id).filter((x) => x !== p.id), run: ctx.run };
    for (const f of p.findings) next.findings.push({ id: ctx.newId(), n: n++, point: p.id, ...(ctx.criteria?.[p.id] ? { criterion: ctx.criteria[p.id] } : {}), answerAt: ctx.at, text: f.text, ...(f.detail ? { detail: f.detail } : {}), places: f.places, cited: citedFiles(f.places, ctx.files), v: "offen", at: null });
  }
  return { ...next, nextFinding: n };
}

/**
 * The stored review with a model's answers for one group of source files taken over (decision 90).
 * The group's earlier answer, known by the same files, is replaced; other groups' answers stay,
 * each for its own files. Findings the user has not judged go with the answer they came from, and
 * those of an answer about the whole project go too, since a newer kind of answer is in force.
 * Nothing is merged across groups and nothing is drawn together for the whole point.
 */
export function withGroupAnswers(stored: StoredReview, parsed: readonly ParsedPoint[], ctx: AnswerContext & { group: string; code: readonly string[] }): StoredReview {
  const key = groupKey(ctx.code);
  const code = [...ctx.code].sort();
  const groupAnswers: Record<string, StoredGroupAnswer[]> = { ...(stored.groupAnswers ?? {}) };
  const gone = new Set<string>();
  for (const p of parsed) {
    const list = groupAnswers[p.id] ?? [];
    for (const a of list) if (groupKey(a.code) === key) gone.add(`${p.id}\n${a.group}\n${a.at}`);
    const criterion = ctx.criteria?.[p.id];
    groupAnswers[p.id] = [...list.filter((a) => groupKey(a.code) !== key), {
      ...(criterion ? { criterion } : {}),
      ...(stored.tracking?.active ? { cycleId: stored.tracking.active.id } : {}),
      at: ctx.at, deviation: p.deviation, reason: p.reason, unseen: p.unseen, files: ctx.files, state: ctx.state,
      with: parsed.map((x) => x.id).filter((x) => x !== p.id), run: ctx.run, group: ctx.group, code,
    }];
  }
  const asked = new Set(parsed.map((p) => p.id));
  const goes = (f: StoredFinding) => asked.has(f.point) && f.v === "offen" && !f.from && (f.group === undefined || gone.has(`${f.point}\n${f.group}\n${f.answerAt}`));
  const findings = stored.findings.filter((f) => !goes(f)).map((f) => retainCitations(stored, f));
  let n = stored.nextFinding;
  for (const p of parsed) {
    for (const f of p.findings) findings.push({ id: ctx.newId(), n: n++, point: p.id, ...(ctx.criteria?.[p.id] ? { criterion: ctx.criteria[p.id] } : {}), answerAt: ctx.at, text: f.text, ...(f.detail ? { detail: f.detail } : {}), places: f.places, cited: citedFiles(f.places, ctx.files), v: "offen", at: null, group: ctx.group });
  }
  return { ...stored, groupAnswers, findings, nextFinding: n };
}

/** Whether a point may be put to a model, and the points of the catalogue that never are. */
export const isAsked = (id: string): boolean => !NOT_ASKED_IDS.includes(id);
export const POINT_IDS: readonly string[] = ["GD0", ...POINTS.map((p) => p.id)];
