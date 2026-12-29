import { pointName } from "./names.js";
import { signal } from "@angular/core";
import type { FindingVerdict, ReviewBasis, ReviewChange, ReviewPoint, ReviewView, Summary, UserVerdict } from "./api.js";
import { sameReportBasis } from "./cycle-report.js";
import { decisionLabel, FINDING_ORDER, findingLabel, guidanceState, verdictLabel } from "./review.js";
import { T } from "./i18n/index.js";

export type Subject =
  | { kind: "point"; id: string }
  | { kind: "finding"; id: string; point: string; n: number }
  | { kind: "decision"; id: string };
export type Choice = UserVerdict | FindingVerdict | "darf" | "darfnicht";

export interface Draft {
  subject: Subject;
  basis: ReviewBasis;
  choice: Choice;
  notes: string;
  reason: string;
}

export const reasonText = (s: string) => s.replace(/\s+/g, " ").trim();
export const reasonLimit = 1000;

export function options(s: Subject): { v: Choice; label: string }[] {
  switch (s.kind) {
    case "point": return (["offen", "erfuellt", "nicht", "na", "risiko"] as const).map(v => ({ v, label: verdictLabel(v) }));
    case "finding": return FINDING_ORDER.map(v => ({ v, label: findingLabel(v) }));
    case "decision": return (["darf", "darfnicht"] as const).map(v => ({ v, label: decisionLabel(v) }));
  }
}

export function subjectLabel(s: Subject): string {
  return s.kind === "point" ? pointName(s.id) : s.kind === "finding" ? pointName(s.point) + " · " + T().names.finding + " B" + s.n : T().review.closing.yourDecision;
}

export function canMeet(p: ReviewPoint, summary: Pick<Summary, "split">, covered: boolean) {
  return !p.questionOpen && (!p.tests || (p.tests.ready && covered)) &&
    !p.findings.some(f => f.v === "stimmt" && !f.fixed) &&
    (p.id !== "GD0" || guidanceState(summary.split) === "angenommen");
}

/** Whitelist the public fields. The private draft itself must never cross the window boundary. */
export function publicChange(d: Draft, view: ReviewView, s: Pick<Summary, "history" | "split" | "cycle">, covered: boolean): ReviewChange | null {
  const { subject, choice: v } = d;
  const reason = reasonText(d.reason);
  if (!reason || reason.length > reasonLimit || s.history?.error || !sameReportBasis(d.basis, s.history)) return null;
  if (subject.kind === "decision") {
    if (subject.id !== (s.cycle?.active.id ?? "") || view.decision || (v !== "darf" && v !== "darfnicht") || (v === "darf" && !view.rule.holds)) return null;
    return { decide: { v, reason } };
  }
  if (subject.kind === "finding") {
    if (v !== "stimmt" && v !== "stimmtnicht" && v !== "test" && v !== "unerheblich") return null;
    const p = view.points.find(row => row.id === subject.point);
    if (!p?.findings.some(f => f.id === subject.id && f.n === subject.n)) return null;
    return { finding: { id: subject.id, v, reason } };
  }
  const p = view.points.find(row => row.id === subject.id);
  if (!p || (v !== "erfuellt" && v !== "nicht" && v !== "na" && v !== "risiko")) return null;
  if (v === "erfuellt" && !canMeet(p, s, covered)) return null;
  return { verdict: { id: p.id, v, reason, ...(p.tests && v === "erfuellt" ? { covered: true as const } : {}) } };
}

const key = (project: string, subject: Subject, choice: Choice) => JSON.stringify([project, subject.kind, subject.id,
  subject.kind === "finding" ? [subject.point, subject.n] : null, choice]);

/** One instance per window. Never persist drafts. A file jump can destroy the editor, but not this store. */
export class VerdictDrafts {
  private readonly drafts = signal(new Map<string, Draft>());
  readonly saving = signal(false);
  save!: (basis: ReviewBasis, change: ReviewChange) => Promise<boolean>;

  get(b: ReviewBasis, subject: Subject, v: Choice): Draft | undefined {
    return this.drafts().get(key(b.project, subject, v));
  }

  update(d: Draft, edit: Partial<Pick<Draft, "notes" | "reason">>, basis: ReviewBasis = d.basis): void {
    if (d.basis.project !== basis.project) return;
    const { project, revision, basis: stamp } = basis;
    const next = { ...d, ...edit, basis: { project, revision, basis: stamp } };
    const entries = new Map(this.drafts()), id = key(project, d.subject, d.choice);
    if (next.notes || next.reason) entries.set(id, next);
    else entries.delete(id);
    this.drafts.set(entries);
  }

  /** A closed cycle or a removed finding no longer has an editor. Keep the original text
   * readable and discardable, without offering it to another subject. */
  detached(project: string, view: ReviewView, cycle: string): Draft[] {
    const points = new Map(view.points.map(p => [p.id, p]));
    return [...this.drafts().values()].filter(({ basis, subject: s }) => {
      if (project !== basis.project) return false;
      if (s.kind === "decision") return s.id !== cycle;
      if (s.kind === "point") return !points.has(s.id);
      return !points.get(s.point)?.findings.some(f => f.id === s.id && f.n === s.n);
    });
  }

  discard(d: Draft) {
    if (!this.saving() && window.confirm(T().verdictHelp.ask)) this.update(d, { notes: "", reason: "" });
  }

  dirty() { return this.drafts().size > 0; }
  mayLeave() { return !this.saving() && (!this.dirty() || window.confirm(T().verdictHelp.discardAll)); }
  clear() { this.drafts.set(new Map()); }

  async submit(d: Draft, view: ReviewView, s: Summary, covered: boolean): Promise<boolean> {
    if (this.saving() || this.get(d.basis, d.subject, d.choice) !== d) return false;
    const change = publicChange(d, view, s, covered);
    if (!change) return false;
    this.saving.set(true);
    try {
      if (!await this.save(d.basis, change)) return false;
      if (this.get(d.basis, d.subject, d.choice) === d) this.update(d, { reason: "" });
      return true;
    } finally { this.saving.set(false); }
  }
}
