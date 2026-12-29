import { reviewKey, type ReviewState } from "./review-history.js";
import type { Basis } from "./review.js";

type File = ReviewState["manifest"]["files"][number];
const different = (a: unknown, b: unknown) => reviewKey(a) !== reviewKey(b);
const union = (a: Iterable<string>, b: Iterable<string>) => [...new Set([...a, ...b])].sort();
function changedPaths(a: Basis = {}, b: Basis = {}) {
  return union(Object.keys(a), Object.keys(b)).filter((path) => a[path] !== b[path]);
}
const memberChanges = (a: readonly string[], b: readonly string[]) => {
  const x = new Set(a), y = new Set(b);
  return union(x, y).filter((path) => x.has(path) !== y.has(path));
};

function fileIndex(state: ReviewState) {
  const m = state.manifest;
  const files = new Map(m.files.map((f) => [f.path, f]));
  const gaps = new Map(m.gaps.map((g) => [g.path, g.reason]));
  const docs = new Set(m.docs), guidance = new Set(m.guidance);
  function side(path: string) {
    const f = files.get(path);
    let gap = gaps.get(path);
    for (let i = path.indexOf("/"); !gap && i !== -1; i = path.indexOf("/", i + 1)) gap = gaps.get(path.slice(0, i + 1));
    return { file: f, gap: gap ?? null, docs: docs.has(path), guidance: guidance.has(path) };
  }
  return { paths: union(files.keys(), gaps.keys()), side };
}

function fileChanges(left: ReviewState, right: ReviewState) {
  const a = fileIndex(left), b = fileIndex(right);
  const copies = new Map<string, { before: number[]; after: number[] }>();
  const add = (file: File, id: number, when: "before" | "after") => {
    const group = copies.get(file.sha256) ?? { before: [], after: [] };
    group[when].push(id);
    copies.set(file.sha256, group);
  };
  const files = union(a.paths, b.paths).map((path, id) => {
    const one = a.side(path), two = b.side(path);
    const x = one.file, y = two.file;
    if (x && !y) add(x, id, "before");
    if (y && !x) add(y, id, "after");
    const change: "added" | "changed" | "missing" | "unknown" | "same" = (!x && one.gap || !y && two.gap) ? "unknown" : !x ? "added" : !y ? "missing"
      : x.sha256 !== y.sha256 ? "changed" : "same";
    return { path, id, change, selection: x?.selected !== y?.selected, role: x?.kind !== y?.kind,
      readability: x?.readable !== y?.readable, guidance: one.guidance !== two.guidance, docs: one.docs !== two.docs, docSelected: two.docs,
      left: x ?? null, right: y ?? null, gapLeft: one.gap, gapRight: two.gap, candidates: null as number | null };
  });
  // Store identical-content groups once, even if thousands of files have the same bytes.
  const moves = [...copies.values()].filter((g) => g.before.length && g.after.length);
  moves.forEach((g, index) => {
    for (const id of [...g.before, ...g.after]) files[id]!.candidates = index;
  });
  return { files, moves };
}

function facts(a: ReviewState["details"], b: ReviewState["details"]) {
  if (!a || !b) return null;
  function delta<T>(x: T[], y: T[], key: (v: T) => string) {
    const before = new Map(x.map((v) => [key(v), v])), after = new Map(y.map((v) => [key(v), v]));
    return [...[...before].filter(([k]) => !after.has(k)).map(([, item]) => ({ item, added: false })),
      ...[...after].filter(([k]) => !before.has(k)).map(([, item]) => ({ item, added: true }))];
  }
  return {
    relations: delta(a.relations, b.relations, (r) => reviewKey([r.from, r.to])),
    effects: delta(a.effects, b.effects, (e) => reviewKey([e.file, e.kind, e.line])),
    packages: delta(a.packages, b.packages, (p) => reviewKey([p.path, p.why])),
    tests: memberChanges(a.tests, b.tests),
    unresolved: [a.unresolved, b.unresolved], blind: union(a.blind, b.blind),
  };
}

function standardOf(s: ReviewState) {
  const env = s.frame.environment;
  return {
    threat: s.frame.threat, environment: env?.kind === "unknown" ? "unknown" : env?.key ?? null,
    position: env?.kind === "catalogue" ? env.position : null, catalogue: s.frame.catalogueHash,
    classification: s.assessment !== null, need: s.assessment?.need ?? null,
    coverage: s.details?.coverage ?? null, fixedAt: s.details?.fixedAt ?? null,
    accepted: s.assessment?.standard.acceptedAt ?? null, answers: s.assessment?.answersHash ?? null,
    overview: s.overviewAt, mandatory: s.assessment?.standard.mandatory ?? null,
    rules: s.rules, scope: s.manifest.scope,
  };
}

function standards(a: ReviewState, b: ReviewState) {
  const before = standardOf(a), after = standardOf(b);
  const x = a.details?.classification, y = b.details?.classification;
  const rows = x && y ? union(x.map((r) => r.id), y.map((r) => r.id))
    .filter((id) => different(x.find((r) => r.id === id), y.find((r) => r.id === id))) : null;
  if (rows && a.frame.catalogueHash !== b.frame.catalogueHash && !rows.includes("S13")) rows.push("S13");
  const changed = (Object.keys(before) as (keyof typeof before)[]).filter((k) =>
    (k !== "coverage" && k !== "fixedAt" || a.details && b.details) &&
    (!["mandatory", "answers", "need", "accepted"].includes(k) || a.assessment && b.assessment && a.rules === b.rules) &&
    different(before[k], after[k]));
  return { before, after, changed, rows };
}

/** A comparison never judges a point. Use the evaluation frozen at each endpoint, including its own stale reasons. */
export function compareStates(left: ReviewState, right: ReviewState) {
  if (left.project !== right.project) return null;
  const { files, moves } = fileChanges(left, right);
  const byPath = new Map(files.map((f) => [f.path, f.id]));
  const indices = (paths: Iterable<string>) => [...new Set(paths)].flatMap((p) => byPath.get(p) ?? []);
  const a = left.assessment, b = right.assessment;
  const comparable = !!a && !!b && left.rules === right.rules;
  const before = new Map(a?.points.map((p) => [p.id, p]));
  const after = new Map(b?.points.map((p) => [p.id, p]));
  const l = left.result, r = right.result;
  const points = union(union(before.keys(), Object.keys(l.verdicts)), union(after.keys(), Object.keys(r.verdicts))).map((id) => {
    const x = before.get(id), y = after.get(id);
    const old = l.verdicts[id], now = r.verdicts[id];
    const criterion = x?.basis.criterion !== y?.basis.criterion;
    const support = memberChanges(x?.basis.evidence ?? [], y?.basis.evidence ?? []);
    const paths = changedPaths(x?.basis.files ?? old?.files, y?.basis.files ?? now?.files);
    const changed: "unknown" | "added" | "former" | "basis" | "same" = !comparable || (!x && !y) ? "unknown" : !x ? "added" : !y ? "former"
      : criterion || support.length || paths.length || x.must !== y.must ||
        different(x.basis.importScope, y.basis.importScope) ? "basis" : "same";
    const verdict = (!!x && !!y && x.verdict !== y.verdict) || different(old, now);
    const evidence = different(l.evidenceVersions[id], r.evidenceVersions[id]) || different(x?.tests, y?.tests);
    const answer = different(l.answers[id], r.answers[id]) || different(l.groupAnswers?.[id], r.groupAnswers?.[id]);
    const coverage = comparable && !!x && !!y && (x.answered !== y.answered || different(x.openGroups, y.openGroups));
    const stale = y?.reasons.flatMap((c) => c.kind === "file" ? [c.path] : []) ?? [];
    const affected = comparable ? indices([...paths, ...support, ...stale])
      : indices([...Object.keys(x?.basis.files ?? old?.files ?? {}), ...Object.keys(y?.basis.files ?? now?.files ?? {})])
        .filter((i) => files[i]!.change !== "same" || files[i]!.selection || files[i]!.role);
    return { id, change: changed, verdict, evidence, answer, coverage, answered: y?.answered ?? null, criterion: comparable && !!x && !!y && criterion,
      before: x?.verdict ?? null, after: y?.verdict ?? null, wasMust: x?.must ?? null, must: y?.must ?? null,
      reasons: y?.reasons ?? null, wasStale: x ? x.reasons.length > 0 : null, files: affected,
      newDeviation: y?.newDeviation ?? false, openGroups: y?.openGroups ?? [],
      newMust: comparable && !!y?.must && !x?.must,
      retained: comparable && !!old && !!x && !!y && !x.reasons.length && !y.reasons.length &&
        !verdict && y.verdict === old.v && y.verdict !== "offen",
    };
  });

  const previous = new Map(l.findings.map((f) => [f.id, f])), current = new Map(r.findings.map((f) => [f.id, f]));
  const oldFlags = new Map(a?.findings.map((f) => [f.id, f])), newFlags = new Map(b?.findings.map((f) => [f.id, f]));
  const findings = union(previous.keys(), current.keys()).map((id) => {
    const x = previous.get(id), y = current.get(id), f = (y ?? x)!;
    const p = before.get(f.point), q = after.get(f.point);
    const status: "new" | "inactive" | "unknown" | "continued" = !x ? "new" : !y ? "inactive" : !comparable || x.point !== y.point || !p || !q ||
      p.basis.criterion !== q.basis.criterion ? "unknown" : "continued";
    return { id, n: f.n, point: f.point, text: f.text, status, before: x?.v ?? null, after: y?.v ?? null,
      fixed: newFlags.get(id)?.fixed ?? null, wasFixed: oldFlags.get(id)?.fixed ?? null,
      stale: newFlags.get(id)?.stale ?? null, wasStale: oldFlags.get(id)?.stale ?? null,
      earlier: newFlags.get(id)?.earlier ?? null, files: indices(f.places.map((p) => p.path)) };
  }).sort((x, y) => x.n - y.n);

  const end = (s: ReviewState) => ({
    at: s.at, readAt: s.manifest.readAt, revision: s.revision, pending: s.pending.length, gaps: s.manifest.gaps.length,
    decision: s.result.decision?.v ?? null, reasons: s.assessment?.decisionReasons ?? null, rule: s.assessment?.rule ?? null,
  });
  const materials = (group: "guidance" | "docs") => indices(union(left.manifest[group], right.manifest[group]))
    .filter((i) => files[i]![group] || files[i]!.change !== "same");
  return { files, moves, points, findings, comparable, guidance: materials("guidance"), docs: materials("docs"), left: end(left), right: end(right),
    facts: facts(left.details, right.details), standards: standards(left, right),
    standard: comparable ? different(a?.standard, b?.standard) : null,
    decision: different(l.decision, r.decision) };
}
