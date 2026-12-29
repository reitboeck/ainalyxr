import type { QuestionOutput, ReviewView, Summary } from "./api.js";
import { targetName } from "./interview.js";
import { T } from "./i18n/index.js";
import { findingLabel, verdictLabel } from "./review.js";

type Group = "blocking" | "exceptions" | "attention";
interface Link { kind: "point" | "question" | "scope"; id: string; label: string }
interface Notice { links: Link[]; text: string }

/** Current projections only. The core's blocking list is authoritative, even when a test
 * gap or open question is also visible beside an accepted exception. */
export function closingCheck(view: ReviewView, summary: Pick<Summary, "cycle" | "support" | "gaps">,
    questions?: QuestionOutput["current"]) {
  const x = T(), t = x.verdictHelp;
  const rows: Record<Group, Notice[]> = { blocking: [], exceptions: [], attention: [] };
  const points = new Map(view.points.map(p => [p.id, p]));
  const blocked = new Set(view.rule.blocking);
  const point = (id: string): Link => ({ kind: "point", id, label: targetName(id) });
  const targets = new Set<string>();
  // The public output already groups by question and version. Never merge by wording.
  for (const q of questions ?? summary.support?.attention?.map(a => ({ targets: [a] })) ?? []) {
    const links: Link[] = [];
    let blocking = false;
    for (const target of q.targets) {
      const { id, status, decisive } = target;
      targets.add(id);
      if (decisive && blocked.has(id) && (!points.has(id) || points.get(id)?.questionOpen)) blocking = true;
      links.push({ kind: "question", id, label: [targetName(id), x.support.status[status], decisive ? x.support.decisive : x.support.info].join(" · ") });
    }
    if (links.length) rows[blocking ? "blocking" : "attention"].push({ links, text: t.question });
  }
  for (const id of blocked) {
    if (!points.has(id) && !targets.has(id)) rows.blocking.push({ links: [{ kind: "question", id, label: targetName(id) }], text: t.question });
  }
  for (const p of view.points) {
    const links = [point(p.id)];
    const group = blocked.has(p.id) ? "blocking" : p.verdict === "na" || p.verdict === "risiko" ? "exceptions" : "attention";
    const details: string[] = [];
    if (p.stale.length) details.push(x.review.point.changedSinceVerdict(p.stale.join(", ")));
    if (p.verdict === "na" || p.verdict === "risiko") {
      if (p.stored?.reason) details.push(p.stored.reason);
    } else if (p.verdict === "auto") details.push(t.auto);
    else if (!p.stale.length && !p.questionOpen && p.missing) details.push(p.missing);
    if (p.questionOpen && !targets.has(p.id)) details.push(t.question);
    if (p.tests && !p.tests.covered) {
      details.push(!p.tests.results.length ? x.tests.missing : p.tests.ready ? x.tests.pending : x.tests.blocked);
      for (const r of p.tests.results) {
        if (r.issue || r.outcome !== "passed" || !r.sufficient) {
          details.push([r.id, x.support.outcome[r.outcome], r.issue ? x.tests.issue[r.issue] : "",
            r.sufficient ? "" : x.support.insufficient].filter(Boolean).join(" · "));
        }
      }
    }
    if (details.length || group !== "attention" || p.verdict !== "erfuellt") {
      rows[group].push({ links, text: [verdictLabel(p.verdict), ...details].join(" · ") });
    }
    if (p.newDeviation) rows.attention.push({ links, text: x.review.newDeviation });
    if (p.groups?.open.length && p.groups.division.some(r => r.answer)) {
      rows.attention.push({ links, text: x.review.sheet.groupsOpen(p.id, p.groups.open.join(", ")) });
    }
    if (p.answer?.unseen.length) rows.attention.push({ links, text: t.gap + " · " + p.answer.unseen.join(", ") });
    for (const f of p.findings) {
      if (!f.earlier && (f.v === "offen" || f.v === "test")) {
        rows.attention.push({ links, text: "B" + f.n + " · " + findingLabel(f.v) });
      }
    }
  }
  for (const row of summary.cycle?.findings ?? []) {
    if (row.candidates.length) rows.attention.push({ links: [point(row.finding.point)], text: "B" + row.finding.n + " · " + t.assignment });
  }
  if (summary.gaps.length) rows.attention.push({ links: [{ kind: "scope", id: "", label: x.shell.win.scope }], text: x.shell.win.gaps(summary.gaps.length) });
  if (view.rule.roles === "nicht belegt") rows.attention.push({ links: [], text: x.review.closing.rolesHigh });
  return (["blocking", "exceptions", "attention"] as const).map(kind => ({ kind, title: t.groups[kind], rows: rows[kind] }));
}
