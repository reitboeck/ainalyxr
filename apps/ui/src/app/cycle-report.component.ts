import { pointRef } from "./names.js";
import { TestStatusComponent } from "./test-status.component.js";
import { ChallengeComponent } from "./challenge.component.js";
import { FindingDetailComponent } from "./finding-detail.component.js";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import type { ProjectSummary } from "./api.js";
import { cycleOptions, endLabel, proofLabel } from "./cycle-report.js";
import { stateLabel } from "./comparison.js";
import { T } from "./i18n/index.js";
import { dateText, findingLabel, placeStatus } from "./review.js";

@Component({
  selector: "av-cycle-select", changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (summary().cycleReport; as r) {
      <label>{{ t.select }}
        <select #pick [disabled]="disabled()" (change)="choose.emit(pick.value); pick.value = r.cycle.id">
          @for (c of choices(); track c.id) {
            <option [value]="c.id" [selected]="c.id === r.cycle.id">{{ c.label }}</option>
          }
        </select>
      </label>
      @if (r.end && summary().cycle) { <p>{{ t.historicalOnly }}</p> }
    }
  `,
  styles: `label { display: grid; gap: 5px; margin: 8px 0; } select { min-width: 0; max-width: 100%; }`,
})
export class CycleSelectComponent {
  readonly summary = input.required<ProjectSummary>();
  readonly disabled = input(false);
  readonly choose = output<string>();
  readonly t = T().cycles;
  readonly choices = computed(() => cycleOptions(this.summary()));
}

@Component({
  selector: "av-cycle-report", imports: [TestStatusComponent, ChallengeComponent, FindingDetailComponent, NgTemplateOutlet, CycleSelectComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./cycle-report.component.html", styleUrl: "./cycle-report.component.css",
})
export class CycleReportComponent {
  readonly pointRef = pointRef;
  readonly summary = input.required<ProjectSummary>();
  readonly limit = signal(40);
  readonly paper = input(false);
  readonly choose = output<string>();
  readonly point = output<string>();
  readonly t = T().cycles;
  readonly review = T().review;
  readonly date = dateText;
  readonly end = endLabel;
  readonly status = placeStatus;
  readonly span = T().places.span;
  readonly coverageCounts = computed(() => {
    const rows = this.summary().cycleReport?.result?.coverage;
    if (!rows) return null;
    const counts = { none: 0, partial: 0, complete: 0 };
    for (const row of rows) counts[row.status]++;
    return counts;
  });
  readonly judgement = findingLabel;
  readonly proof = proofLabel;
  readonly reference = computed(() => {
    const s = this.summary(), ref = s.cycleReport?.cycle.reference;
    const state = s.history?.states.find((x) => x.id === ref);
    return state ? stateLabel(state) : ref;
  });
}
