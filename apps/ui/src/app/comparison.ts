import type { ComparedFile, ComparedPoint, Comparison, ReviewHistory, ReviewStateInfo } from "./api.js";
import { T } from "./i18n/index.js";
import { dateText, decisionLabel, needText } from "./review.js";

export type { ComparedFile, ComparedPoint, Comparison, TextComparison } from "./api.js";

type FileSide = NonNullable<ComparedFile["left"]>;
type Cause = NonNullable<ComparedPoint["reasons"]>[number] | NonNullable<Comparison["left"]["reasons"]>[number];

export const comparisonKey = (h: ReviewHistory) => [h.project, h.revision, h.basis].join("/");
export const stateLabel = (state: ReviewStateInfo) =>
  [state.name ?? decisionLabel(state.trigger === "manual" ? null : state.trigger), dateText(state.at), state.id.slice(0, 8)].join(" · ");
export const fileChanged = (f: ComparedFile) => f.change !== "same" || f.selection || f.role || f.readability || f.docs || f.guidance || f.gapLeft !== f.gapRight;
export const affected = (p: ComparedPoint) => p.change !== "same" || p.verdict || p.answer || p.coverage || p.evidence || p.newDeviation ||
  !!p.reasons?.length || !!p.wasStale || p.files.length > 0;
export function overview(c: Comparison) {
  const count = (change: string) => c.files.filter((f) => f.change === change).length;
  return { changed: count("changed"), added: count("added"), missing: count("missing"), unknown: count("unknown"),
    stale: c.points.filter((p) => p.must && p.reasons?.length).length, mandatory: c.points.filter((p) => p.newMust).length,
    kept: c.points.filter((p) => p.retained).length, findings: c.findings.filter((f) => f.stale).length,
    newFindings: c.findings.filter((f) => f.status === "new").length };
}
export function causeLabel(reason: Cause): string {
  const words: Record<string, string> = T().compare.causes;
  return [words[reason.kind], "path" in reason ? reason.path : "value" in reason ? reason.value : null].filter(Boolean).join(" · ");
}
export function standardValue(key: string, value: unknown): string {
  const t = T().compare;
  if (value == null) return "–";
  if (typeof value === "boolean") return value ? t.fixed : t.open;
  if (key === "threat") return T().shell.threats[value as keyof ReturnType<typeof T>["shell"]["threats"]];
  if (key === "fixedAt" || key === "overview" || key === "accepted") return dateText(String(value));
  if (key === "need") return needText(String(value));
  if (key === "coverage") return String(value) + " %";
  if (key === "environment" && value === "unknown") return t.unknown;
  if (key === "position") return Object.values(value).filter(Boolean).join(" · ");
  if (Array.isArray(value)) return value.join(", ") || "∅";
  if (key === "scope") {
    const scope = value as { excludedDirs: string[]; includedDirs?: string[]; extensions: string[] };
    return [[t.scopeOut, scope.excludedDirs], [t.scopeIn, scope.includedDirs ?? []], [t.extensions, scope.extensions]]
      .map(([k, list]) => String(k) + " · " + ((list as string[]).join(", ") || "∅")).join(" / ");
  }
  return String(value);
}
export function fileLabel(f: ComparedFile) {
  const t = T().compare;
  const labels = [t.file[f.change]];
  if (f.left && f.right) {
    if (f.selection) labels.push(f.right.selected ? t.selected : t.deselected);
    if (f.role) labels.push(t.role);
    if (f.readability) labels.push(t.readability);
  }
  if (f.docs) labels.push(t.docs + " · " + (f.docSelected ? t.newDocs : t.oldDocs));
  if (f.guidance) labels.push(t.guidance);
  if (f.candidates !== null) labels.push(t.possible);
  return labels.join(" · ");
}

export function sideLabel(file: FileSide): string {
  const t = T().compare;
  const roles: Record<string, string> = { code: t.code, guidance: t.guidance, text: t.text, binary: t.binary };
  return [roles[file.kind], file.selected ? t.active : t.outside].join(" · ");
}
