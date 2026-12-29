import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { Plan } from "./api.js";
import { T } from "./i18n/index.js";

/** Decisions that applying the plan cannot change. Expand all reasons for the printed report. */
@Component({
  selector: "av-plan-exclusions",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { overflow-wrap: anywhere; }
    details { margin: 8px 0; font-size: 0.95em; }
    summary { cursor: pointer; }
    ul { padding-inline-start: 1.4em; }
    li { margin-block: 4px; break-inside: avoid; }
  `,
  template: `
    @if (items().length) {
      <details [open]="expanded()">
        <summary>{{ x.exclusions(items().length) }}</summary>
        <ul>
          @for (item of items(); track item.path) {
            <li><code>{{ item.path }}</code> · {{ x.exclusionReason(item.kind, item.reason) }}</li>
          }
        </ul>
      </details>
    }
  `,
})
export class PlanExclusionsComponent {
  readonly x = T().start;
  readonly items = input.required<Plan["exclusions"]>();
  readonly expanded = input(false);
}
