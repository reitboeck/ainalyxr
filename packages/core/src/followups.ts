import { answerList, answerNotes, checkLocation, parseLines, placeDetail } from "./answers.js";
import { inputTokens } from "./estimate.js";
import { T } from "./i18n.js";
import { numbered, type PromptFile } from "./prompts.js";
import type { Basis, FindingPlace, StoredFinding } from "./review.js";
import type { Estimate } from "./types.js";

/**
 * Follow-up questions to a comment or a finding (decision 91). The user asks in their own words
 * about one statement of an AI: a file comment as a whole, one of its sections, one of its hints,
 * or one finding at a check point. The answer is a statement of an AI like the one it is about:
 * its cited places are checked, it changes neither the comment nor the finding, and it carries
 * no verdict. It is bound to the files that were sent; a changed file makes it stale, and a
 * question about a comment belongs to that comment, not to a later one of the same file.
 */

export type FollowUpPart = "ganz" | "abschnitt" | "hinweis";

/** Where a question is asked: by the comment's file and its place in the stored answer, or by the finding's id. Never by wording. */
export type FollowUpAnchor =
  | { readonly kind: "kommentar"; readonly path: string; readonly part: FollowUpPart; readonly index: number | null }
  | { readonly kind: "befund"; readonly finding: string };

export const anchorKey = (a: FollowUpAnchor): string =>
  a.kind === "befund" ? `befund|${a.finding}` : `kommentar|${a.path}|${a.part}|${a.index ?? ""}`;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
const isIndex = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

/** An anchor from outside or from storage, or null for anything else. */
export function readAnchor(value: unknown): FollowUpAnchor | null {
  if (!isRecord(value)) return null;
  if (value["kind"] === "befund") return isText(value["finding"]) ? { kind: "befund", finding: value["finding"] } : null;
  if (value["kind"] !== "kommentar" || !isText(value["path"])) return null;
  const part = value["part"];
  if (part === "ganz") return value["index"] === null || value["index"] === undefined ? { kind: "kommentar", path: value["path"], part, index: null } : null;
  if ((part === "abschnitt" || part === "hinweis") && isIndex(value["index"])) return { kind: "kommentar", path: value["path"], part, index: value["index"] };
  return null;
}

export interface FollowUpAnswer {
  readonly text: string;
  readonly places: FindingPlace[];
  readonly unseen: string[];
}

export interface StoredFollowUp {
  readonly id: string;
  readonly anchor: FollowUpAnchor;
  /** The user's question, as typed. */
  readonly question: string;
  readonly answer: FollowUpAnswer;
  readonly at: string;
  /** The files that went along, by their hash when sent. */
  readonly files: Basis;
  /** For a comment: the comment it was asked at, by the file's hash and the comment's time. */
  readonly comment?: { readonly sha256: string; readonly at: string };
  readonly run: unknown;
}

export interface StoredFollowUps {
  readonly items: readonly StoredFollowUp[];
  readonly nextId: number;
}

export const emptyFollowUps = (): StoredFollowUps => ({ items: [], nextId: 1 });

const linePair = (x: unknown) => Array.isArray(x) && x.length === 2 && x.every(isIndex);

/** A malformed citation is a legitimate check result. Its stored shape must still be readable. */
function storedPlace(x: unknown): boolean {
  return isRecord(x) && typeof x["path"] === "string" && typeof x["quote"] === "string"
    && isText(x["status"]) && Object.hasOwn(T().fixes.status, x["status"])
    && (x["lines"] === null || linePair(x["lines"]))
    && (x["found"] === undefined || linePair(x["found"]))
    && (x["fileLines"] === undefined || isIndex(x["fileLines"]));
}

/** Stored follow-ups are read whole or refused whole; a file that cannot be read is never overwritten. */
export function readFollowUps(raw: unknown): StoredFollowUps {
  if (raw === undefined) return emptyFollowUps();
  const t = T().followups.refused;
  if (!isRecord(raw) || !Array.isArray(raw["items"]) || !Number.isSafeInteger(raw["nextId"])) throw new Error(t.unreadable("items, nextId"));
  const nextId = raw["nextId"] as number;
  if (nextId < 1 || !Number.isSafeInteger(nextId + 1)) throw new Error(t.unreadable("nextId"));
  const ids = new Set<string>();
  for (const [i, item] of raw["items"].entries()) {
    const x = isRecord(item) ? item : {};
    const a = isRecord(x["answer"]) ? x["answer"] : {};
    const comment = x["comment"];
    const ok = isText(x["id"]) && !ids.has(x["id"]) && readAnchor(x["anchor"]) !== null && isText(x["question"]) && isText(x["at"])
      && isRecord(x["files"]) && Object.values(x["files"]).every(isText)
      && isText(a["text"]) && Array.isArray(a["places"]) && a["places"].every(storedPlace) && Array.isArray(a["unseen"]) && a["unseen"].every((u) => typeof u === "string")
      && (comment === undefined || (isRecord(comment) && isText(comment["sha256"]) && isText(comment["at"])))
      && (readAnchor(x["anchor"])?.kind === "kommentar") === (comment !== undefined);
    if (!ok) throw new Error(t.unreadable(String(i + 1)));
    const id = x["id"] as string;
    if (/^r\d+$/.test(id) && Number(id.slice(1)) >= nextId) throw new Error(t.unreadable("nextId"));
    ids.add(id);
  }
  return raw as unknown as StoredFollowUps;
}

/** How long a question may be; a limit on what the user types, not on the answer. */
export const FOLLOWUP_QUESTION_MAX = 2000;
/** How many earlier follow-ups at the same place go along, the latest ones; the rest is named in the prompt. */
export const FOLLOWUP_HISTORY = 6;
/** Cited places the form asks for at most; more than the hard limit is refused. */
export const FOLLOWUP_PLACES = 5;
const HARD_PLACES = 12;
export const FOLLOWUP_OUTPUT = 3000;

/** The question as typed, trimmed; refused when empty or too long, never cut. */
export function readQuestion(value: unknown): string {
  const t = T().followups.refused;
  const q = typeof value === "string" ? value.trim() : "";
  if (q === "") throw new Error(t.empty);
  if (q.length > FOLLOWUP_QUESTION_MAX) throw new Error(t.long(FOLLOWUP_QUESTION_MAX));
  return q;
}

const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

/**
 * The statement of a stored comment that is asked about, as lines for the prompt, or null when
 * the comment has no such part. `answer` is the comment as the model gave it.
 */
export function commentSubject(path: string, answer: unknown, part: FollowUpPart, index: number | null): string[] | null {
  const t = T().followups.comment;
  const a = isRecord(answer) ? answer : {};
  const info = isRecord(a["datei"]) ? a["datei"] : {};
  const hints: unknown[] = Array.isArray(info["hinsehen"]) ? info["hinsehen"] : [];
  if (part === "ganz") {
    const looks = hints.filter(isRecord);
    const points = Array.isArray(info["kernpunkte"]) ? info["kernpunkte"].map(str).filter((p) => p !== "") : [];
    return [
      t.intro(path), t.whole,
      ...(str(info["zweck"]) ? [t.purpose(str(info["zweck"]))] : []),
      ...(str(info["rolle"]) ? [t.role(str(info["rolle"]))] : []),
      ...(points.length ? [t.points, ...points.map((p) => `- ${p}`)] : []),
      ...(looks.length ? [t.looks, ...looks.map((h) => t.look(String(h["zeile"] ?? ""), str(h["worauf"])))] : []),
    ];
  }
  if (index === null) return null;
  if (part === "hinweis") {
    const h = hints[index];
    return isRecord(h) ? [t.intro(path), t.hint(String(h["zeile"] ?? ""), str(h["worauf"]))] : null;
  }
  const sections = Array.isArray(a["abschnitte"]) ? a["abschnitte"] : [];
  const s = sections[index];
  if (!isRecord(s)) return null;
  return [t.intro(path), t.section(String(s["zeilen"] ?? ""), str(s["titel"]), str(s["erklaerung"]))];
}

/** A finding at its check point, with its cited places and what their check found, as lines for the prompt. */
export function findingSubject(point: { readonly id: string; readonly question: string; readonly met: string }, finding: Pick<StoredFinding, "n" | "text" | "places">): string[] {
  const t = T().followups.finding;
  const lines = (p: FindingPlace) => (p.lines ? (p.lines[0] === p.lines[1] ? String(p.lines[0]) : `${p.lines[0]}-${p.lines[1]}`) : "?");
  return [
    t.point(point.id, point.question),
    t.met(point.met),
    t.finding(finding.n, finding.text),
    ...(finding.places.length ? [t.places, ...finding.places.map((p) => t.place(p.path, lines(p), p.quote, T().fixes.status[p.status]))] : [t.noPlaces]),
  ];
}

/** Earlier follow-ups at one place, the latest `FOLLOWUP_HISTORY` of them, and how many older ones stay behind. */
export function historyAt(stored: StoredFollowUps, anchor: FollowUpAnchor, comment?: { readonly sha256: string; readonly at: string }): { sent: StoredFollowUp[]; omitted: number } {
  const key = anchorKey(anchor);
  const same = stored.items.filter((x) => anchorKey(x.anchor) === key && (!comment || (x.comment?.sha256 === comment.sha256 && x.comment.at === comment.at)));
  const sent = same.slice(-FOLLOWUP_HISTORY);
  return { sent, omitted: same.length - sent.length };
}

/** The prompt's material as text, filled from a question or with placeholders. */
export interface FollowUpSlots {
  readonly state: string;
  readonly subject: string;
  readonly history: string;
  readonly question: string;
  readonly files: string;
}

export function followUpText(slots: FollowUpSlots): string {
  const t = T().followups;
  return [
    t.task,
    `${t.subjectHeading}\n\n${t.state(slots.state)}\n${slots.subject}\n`,
    `${t.historyHeading}\n\n${slots.history}\n`,
    `${t.questionHeading}\n\n${slots.question}\n`,
    `${t.filesHeading}\n\n${slots.files}\n`,
    t.form(FOLLOWUP_PLACES),
  ].join("\n");
}

export interface FollowUpInput {
  readonly state: string;
  readonly subject: readonly string[];
  readonly history: { readonly sent: readonly StoredFollowUp[]; readonly omitted: number };
  readonly question: string;
  readonly files: readonly PromptFile[];
}

export function followUpPrompt(input: FollowUpInput): string {
  const t = T().followups;
  const history = [
    ...(input.history.omitted > 0 ? [t.historyOmitted(input.history.omitted)] : []),
    ...input.history.sent.map((x) => t.historyItem(x.question, x.answer.text)),
  ].join("\n\n") || t.historyNone;
  const files = input.files.length === 0 ? t.filesNone
    : `${T().prompts.numberedNote}\n\n` + input.files.map((f) => `=== ${f.entry.path} ===\n${numbered(f.text)}`).join("\n\n");
  return followUpText({ state: input.state, subject: input.subject.join("\n"), history, question: input.question, files });
}

export function estimateFollowUp(codeBytes: number, codeLines: number, otherBytes: number): Estimate {
  return { inputTokens: inputTokens(codeBytes, codeLines, otherBytes), outputTokens: FOLLOWUP_OUTPUT, outputBasis: T().followups.estimateBasis };
}

/**
 * The answer, read whole or refused whole: without an answer to the question, or with more
 * cited places than the hard limit, nothing of it is kept. Each cited place is checked against
 * the files that were sent and kept with what its check found.
 */
export function readFollowUpAnswer(answer: unknown, texts: ReadonlyMap<string, string>): FollowUpAnswer {
  const t = T().followups.refused;
  const a = isRecord(answer) ? answer : {};
  const text = str(a["antwort"]);
  if (text === "") throw new Error(t.noAnswer);
  const raw = answerList(a["fundstellen"], "fundstellen");
  if (raw.length > HARD_PLACES) throw new Error(t.tooManyPlaces(HARD_PLACES));
  const places = raw.map((loc): FindingPlace => {
    const l = isRecord(loc) ? loc : {};
    const status = checkLocation(texts, loc);
    return { path: String(l["datei"] ?? ""), lines: parseLines(l["zeilen"]) as [number, number] | null, quote: String(l["zitat"] ?? ""), status, ...placeDetail(texts, loc, status) };
  });
  const unseen = answerNotes(a["nicht_gesehen"], "nicht_gesehen");
  return { text, places, unseen };
}

export function withFollowUp(stored: StoredFollowUps, item: Omit<StoredFollowUp, "id">): StoredFollowUps {
  return { items: [...stored.items, { id: `r${stored.nextId}`, ...item }], nextId: stored.nextId + 1 };
}

/** A follow-up as shown: whether a file it was sent with has changed, and whether it was asked at an earlier comment. */
export interface FollowUpView extends StoredFollowUp {
  readonly key: string;
  /** Files sent with it that have changed since. */
  readonly stale: readonly string[];
  /** Asked at a comment that is no longer the file's latest. */
  readonly earlier: boolean;
}

export function followUpView(item: StoredFollowUp, now: ReadonlyMap<string, string>, latestComment: (path: string) => { readonly sha256: string; readonly at: string } | null): FollowUpView {
  const stale = Object.entries(item.files).filter(([path, sha]) => now.get(path) !== sha).map(([path]) => path);
  const latest = item.anchor.kind === "kommentar" ? latestComment(item.anchor.path) : null;
  const earlier = item.anchor.kind === "kommentar" && (!latest || latest.sha256 !== item.comment?.sha256 || latest.at !== item.comment?.at);
  return { ...item, key: anchorKey(item.anchor), stale, earlier };
}
