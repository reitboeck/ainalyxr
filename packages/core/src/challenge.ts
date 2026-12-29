import { completeCitation } from "./finding.js";
import { answerList } from "./answers.js";
import { findingSubject, readFollowUpAnswer, type FollowUpAnswer } from "./followups.js";
import { T } from "./i18n.js";
import { numbered, type PromptFile } from "./prompts.js";
import { DOC_POINTS, groupKey, requirementLines, WITH_REQUIREMENTS, type Basis, type FindingView, type ReviewInput, type ReviewPoint } from "./review.js";
import type { ReviewEntry } from "./review-history.js";

export interface ChallengeAnswer extends FollowUpAnswer {
  result: "widerspruch" | "kein_gegenbeleg" | "unklar";
  supported: boolean;
}

export type ChallengeRecord = { finding: string; n: number; point: string } & (
  | { status: "cancelled" | "failed" }
  | { status: "done" | "late"; answer: ChallengeAnswer; files: Basis; context: string; run: unknown }
);
export interface ChallengeView {
  at: string; revision: number; status: ChallengeRecord["status"]; stale: boolean; answer?: ChallengeAnswer;
}

const validResult = (r: unknown): r is ChallengeAnswer["result"] =>
  r === "widerspruch" || r === "kein_gegenbeleg" || r === "unklar";
const supported = (result: ChallengeAnswer["result"], places: FollowUpAnswer["places"]) =>
  result === "widerspruch" && places.some((p) => p.status === "ok" || p.status === "ok_multiline");

/** A checked quotation supports the citation alone. No outcome changes a verdict. */
export function readChallenge(raw: unknown, texts: ReadonlyMap<string, string>): ChallengeAnswer {
  const data = raw as Record<string, unknown> | null;
  const result = data?.["ergebnis"];
  const places = answerList(data?.["fundstellen"], "fundstellen");
  if (!validResult(result) || places.length > 5 || !places.every(completeCitation)) {
    throw new Error(T().prompts.challenge.invalid);
  }
  const answer = readFollowUpAnswer(raw, texts);
  return { ...answer, result, supported: supported(result, answer.places) };
}

/** A corrupt stored attempt cannot supply an affirmative evidence flag. */
export function validChallenge(c: ChallengeRecord | undefined): boolean {
  const text = (value: unknown) => typeof value === "string" && value.trim() !== "";
  if (!c || !Number.isSafeInteger(c.n) || c.n < 1 || !text(c.finding) || !text(c.point)) return false;
  if (c.status !== "done" && c.status !== "late") {
    return (c.status === "cancelled" || c.status === "failed") && !("answer" in c);
  }
  const a = c.answer;
  return !!a && validResult(a.result) && text(a.text) && text(c.context) && !!c.run && typeof c.run === "object"
    && !!c.files && typeof c.files === "object" && !Array.isArray(c.files) && Object.keys(c.files).length > 0
    && Object.values(c.files).every(text) && Array.isArray(a.unseen) && a.unseen.every(text)
    && Array.isArray(a.places) && a.places.length <= 5 && a.places.every((p) => p && text(p.path) && text(p.quote)
      && Object.hasOwn(T().fixes.status, p.status)
      && (p.lines === null ? p.status !== "ok" && p.status !== "ok_multiline"
        : Array.isArray(p.lines) && p.lines.length === 2 && p.lines.every(Number.isSafeInteger)))
    && a.supported === supported(a.result, a.places);
}

export function challengeText(subject: string, files: string): string {
  const t = T().prompts.challenge;
  return [t.task, subject, T().prompts.numberedNote, files, t.form].join("\n\n");
}

export function challengePrompt(subject: string, files: PromptFile[]): string {
  return challengeText(subject, files.map((f) => "=== " + f.entry.path + " ===\n" + numbered(f.text)).join("\n\n"));
}

/** Resolve group identity from the accepted answer that introduced this observation.
 * A later group with the same name is insufficient. */
export function challengeScope(f: FindingView, point: ReviewPoint, input: ReviewInput, entries: readonly ReviewEntry[]) {
  const t = T().prompts.challenge;
  if (f.stale) throw new Error(t.stale);
  if (f.point !== point.id || f.criterion !== input.criteria?.[point.id]) throw new Error(t.changed);
  const docs = DOC_POINTS.includes(point.id);
  let paths = f.from ? [f.from.path] : docs ? [...input.docs?.files ?? []] : [...input.scoped];
  let omitted: string[] = [];
  if (f.group) {
    const original = entries.find((e) => e.answers.length && e.observations.some((o) => o.id === f.id))
      ?.answers.find((a) => a.point === point.id && "group" in a.answer && a.answer.group === f.group && a.answer.at === f.answerAt)?.answer;
    if (!original || !("code" in original) || !input.division?.some((g) => groupKey(g.files) === groupKey(original.code))) {
      throw new Error(t.group);
    }
    const selected = new Set([...original.code, ...input.guidance]);
    omitted = paths.filter((p) => !selected.has(p));
    paths = paths.filter((p) => selected.has(p));
  }
  if (!paths.length || f.places.some((p) => !paths.includes(p.path))) throw new Error(t.stale);
  const required = !f.from && WITH_REQUIREMENTS.includes(point.id) && input.guidanceAcceptedAt
    ? (input.statements ?? []).filter((x) => !docs || x.kind === "verhalten") : [];
  const cut = f.from || docs ? [] : input.guidanceCut ?? [];
  const subject = [
    ...findingSubject(point, f), ...(f.detail ? [JSON.stringify(f.detail)] : []),
    ...(required.length ? [requirementLines(required)] : []),
    ...(omitted.length ? [t.omitted + " " + omitted.join(", ")] : []),
    ...(cut.length ? [t.cut + " " + cut.join(", ")] : []),
  ].join("\n");
  const context = JSON.stringify([point.id, f.criterion, [...paths].sort(), [...cut].sort(), omitted.sort()]);
  return { paths, subject, cut, omitted, context, guidance: !f.from && !docs };
}

/** One immutable event per attempt. Retired and late observations stay in the history. */
export function challengeViews(entries: readonly ReviewEntry[], view: import("./review.js").ReviewView | null,
  input: ReviewInput | null, cycle?: string) {
  const byId = new Map<string, ChallengeView[]>();
  if (!entries.some((e) => e.challenge)) return byId;
  const findings = new Map(view?.findings.map((f) => [f.id, f]));
  const points = new Map(view?.points.map((p) => [p.id, p]));
  const bases = new Map<string, string>();
  for (const { challenge: c, at, revision, cycleId } of entries) {
    // History retains every attempt. A cycle result only describes its own calls.
    if (!c || (cycle !== undefined && (cycleId !== cycle || c.status === "late"))) continue;
    const f = findings.get(c.finding), point = points.get(c.point);
    if (!bases.has(c.finding) && input && f && point) {
      try {
        bases.set(c.finding, challengeScope(f, point, input, entries).context);
      } catch {
        // The current files, group or criterion no longer support this check.
        bases.set(c.finding, "");
      }
    }
    const checks = byId.get(c.finding) ?? [];
    const stale = "answer" in c && (c.status === "late" || c.context !== bases.get(c.finding)
      || Object.entries(c.files).some(([path, hash]) => input?.now.get(path) !== hash));
    checks.push({ revision, at, status: c.status, stale, ...("answer" in c ? { answer: c.answer } : {}) });
    byId.set(c.finding, checks);
  }
  return byId;
}
