import { pointRef } from "./names.js";
import { StepHelpComponent } from "./step-help.component.js";
import { FindingDetailComponent } from "./finding-detail.component.js";
import { proofLabel } from "./cycle-report.js";
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type { CycleAction, CycleLog, Observation, Proof, Summary } from "./api.js";
import { comparisonKey, stateLabel } from "./comparison.js";
import { T } from "./i18n/index.js";
import type { Jump } from "./overview.component.js";
import { dateText, decisionLabel, findingLabel, placeStatus, verdictLabel, deviationText } from "./review.js";

@Component({
  selector: "av-cycles", imports: [StepHelpComponent, FindingDetailComponent, NgTemplateOutlet], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./cycles.component.html", styleUrl: "./cycles.component.css",
})
export class CyclesComponent {
  readonly pointRef = pointRef;
  readonly summary = input.required<Summary>();
  readonly saving = input.required<boolean>();
  readonly action = output<CycleAction>();
  readonly point = output<string>();
  readonly open = output<Jump>();
  readonly t = T().cycles;
  readonly tests = T().tests;
  readonly label = stateLabel;
  readonly key = comparisonKey;
  readonly date = dateText;
  readonly judgement = findingLabel;
  readonly status = placeStatus;
  readonly limit = signal(40);
  readonly observations = computed(() => new Map(this.summary().cycle?.findings.map((row) => [row.finding.id, row])));
  readonly candidateByRow = signal<Record<string, string>>({});
  readonly proofByRow = signal<Record<string, string>>({});
  choose(id: string, value: string) { this.candidateByRow.update((all) => ({ ...all, [id]: value })); }
  chooseProof(id: string, value: string) { this.proofByRow.update((all) => ({ ...all, [id]: value })); }
  show(path: string, line: number) {
    if (Number.isInteger(line) && line > 0 && this.source().some((f) => f.path === path && f.lines >= line)) this.open.emit({ path, line });
  }
  readonly source = computed(() => this.summary().files.filter((f) => f.lines > 0));
  repairOf(id: string) { return this.summary().review?.view?.findings.find((f) => f.id === id)?.repair; }
  reference(id: string) {
    const state = this.summary().history?.states.find((s) => s.id === id);
    return state ? stateLabel(state) : id;
  }
  selected(row: Observation): Observation | undefined {
    const chosen = this.candidateByRow()[row.finding.id];
    return this.observations().get(chosen && row.candidates.includes(chosen) ? chosen : row.candidates[0]!);
  }
  repair(finding: string, reason: string, proof: Proof) {
    this.action.emit({ kind: "repair", finding, reason, proof });
  }
  readonly proof = proofLabel;
  event(row: CycleLog) {
    const a = row.action, t = this.t;
    switch (a.kind) {
      case "start": return t.start;
      case "end": return [t.end, a.reason].join(" · ");
      case "check": return [t.checked, a.area, a.limits].join(" · ");
      case "repair": return [t.fixed, a.reason, this.proof(a.proof)].join(" · ");
      case "link": return a.target ? t.linked + " · B" + row.target : t.separateDone;
      case "unlink": return [t.undo, a.reason].join(" · ");
      case "step": return [
        t.steps[a.step], a.challenge && "B" + a.challenge.n, a.challenge && t.challenge[a.challenge.status], a.lateReason && t.lateReasons[a.lateReason], a.state, ...a.answers.map((x) => [x.point, x.group, deviationText(x.deviation),
          x.unseen.length && t.unseen + " · " + x.unseen.join(", ")].filter(Boolean).join(" · ")),
        ...a.observations.map((x) => [x.point, "B" + x.n, findingLabel(x.v), x.reason].filter(Boolean).join(" · ")),
        ...a.removed.map((n) => t.inactive + " · B" + n),
        ...a.points.map((x) => [x.id, verdictLabel(x.v), x.reason].filter(Boolean).join(" · ")),
        a.incomplete?.points.join(", "), a.incomplete?.group, ...a.evidence,
        ...a.docs.map((x) => [x.path, x.reason].filter(Boolean).join(" · ")),
      ].filter(Boolean).join(" · ");
      default: return [t.decision, decisionLabel(a.kind), row.reason].filter(Boolean).join(" · ");
    }
  }
}
