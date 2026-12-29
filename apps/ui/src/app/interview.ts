import { planName, planQuestion, pointName } from "./names.js";
import type { MaterialKind, QuestionTarget, SupportChange, SupportDetails, Summary } from "./api.js";
import { frameLine } from "./classification.js";
import { T } from "./i18n/index.js";

export type RecordOf<K extends SupportChange["kind"]> = Extract<SupportChange, { kind: K }>;
export type Target = Pick<QuestionTarget, "id" | "kind">;
export const topics = ["use", "data", "damage", "owner"] as const;
export type Topic = typeof topics[number];

export function workspace(details: SupportDetails | null) {
  const questions = new Map<string, RecordOf<"question">>();
  const statements = new Map<string, RecordOf<"statement">>();
  const restrictions = new Map<string, RecordOf<"restriction">>();
  const releases = new Map<string, string | null>();
  const versions: RecordOf<"question">[] = [];
  for (const { change: c } of details?.records ?? []) {
    if (c.kind === "question") { questions.set(c.id, c); versions.push(c); }
    if (c.kind === "statement") statements.set(c.id, c);
    if (c.kind === "restriction") restrictions.set(c.id, c);
    if (c.kind === "release") releases.set(c.question.id + ":" + c.question.version, c.wording);
  }
  return {
    statements: [...statements.values()],
    restrictions: [...restrictions.values()].filter(r => r.state !== "lifted"),
    versions: versions.reverse().map(q => ({ q, current: q === questions.get(q.id),
      wording: releases.get(q.id + ":" + q.version) ?? null,
      effects: details?.effects?.filter(e => e.question.id === q.id && e.question.version === q.version) ?? [] })),
  };
}

export function materialNames(items: readonly string[] | null | undefined) {
  const labels = T().interview.material;
  return items?.map(m => Object.hasOwn(labels, m) ? labels[m as MaterialKind] : m).join(", ") ?? T().support.all;
}

export function targetName(id: string) {
  const t = T();
  const plan = planName(id);
  if (plan !== id) return plan;
  return id === "environment" ? t.interview.environment : id === "threat" ? t.shell.top.threat : pointName(id);
}

/** Keep raw references in the check sheet, even for an earlier plan. */
export function targetRef(id: string) {
  const name = targetName(id);
  return Object.hasOwn(T().names.points, id) || Object.hasOwn(T().names.questions, id) ? name + " (" + id + ")" : name;
}

export function targetOptions(s: Summary) {
  const t = T();
  const labels = new Map<string, string>([["frame/threat", t.shell.top.threat], ["frame/environment", t.interview.environment]]);
  for (const [i, title] of t.interview.rows.entries()) labels.set("classification/S" + (i + 1), title);
  for (const r of s.classification?.rows ?? []) labels.set("classification/" + r.id, planQuestion(r.id, r.title));
  for (const p of s.review?.view?.points ?? []) labels.set("point/" + p.id, /^(GD[1-9]|EN)/.test(p.id) ? p.question + " (" + p.id + ")" : pointName(p.id));
  return [...labels].map(([key, title]) => {
    const [kind, id] = key.split("/") as [Target["kind"], string];
    return { kind, id, key, label: [t.support.target[kind], title].join(" · ") };
  });
}
export function confirmedValue(s: Summary, t: Target): string | null {
  if (t.kind === "frame") {
    const f = frameLine(s);
    return t.id === "threat" ? (s.threat ? f.threat : null) : s.frame.choice ? f.env : null;
  }
  const r = s.classification?.rows.find(r => r.id === t.id);
  if (!r || r.status !== "confirmed" || r.value === null) return null;
  if (typeof r.value === "boolean") return r.value ? T().classification.yes : T().classification.no;
  return r.labels[r.value] ?? r.value;
}
