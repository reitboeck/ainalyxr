import { pointName, pointRef } from "./names.js";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { TestStatus } from "../../../../packages/core/src/test-evidence.js";
import { T } from "./i18n/index.js";

/** Only text-free evidence projections are allowed in the sheet and frozen reports. */
@Component({
  selector: "av-test-status", changeDetection: ChangeDetectionStrategy.OnPush,
  styles: ":host { display:block; margin:6px 0; overflow-wrap:anywhere; break-inside:avoid }",
  template: `
    @let s = status();
    <b>{{ compact() ? pointName(point()) : pointRef(point()) }} · {{ t.title }}</b> · {{ s.covered ? t.covered : s.ready ? t.pending : t.blocked }}
    @for (r of s.results; track r.id) {
      @let ref = names.report + " " + r.test.id + " v" + r.test.version + " · " + names.result + " " + r.id + " v" + r.version;
      <div>@if (!compact()) { {{ ref }} · }{{ y.outcome[r.outcome] }}
        · {{ r.sufficient ? y.sufficient : y.insufficient }} @if (r.readingGaps) { · {{ t.gaps }} {{ r.readingGaps }} } @if (r.issue) { · <b>{{ t.issue[r.issue] }}</b> }
        @if (compact()) { <details><summary>{{ names.details }}</summary>{{ ref }}</details> }
      </div>
    } @empty { · {{ t.missing }} }
  `,
})
export class TestStatusComponent {
  readonly compact = input(false);
  readonly pointName = pointName;
  readonly pointRef = pointRef;
  readonly names = T().names;
  readonly t = T().tests;
  readonly y = T().support;
  readonly status = input.required<TestStatus>();
  readonly point = input.required<string>();
}
