import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { UsageTotals } from "./api.js";
import { T } from "./i18n/index.js";
import { dateText, num } from "./report.js";
import { usageModel } from "./usage.js";

/**
 * The project's consumption in the "Analyses" panel (decision 79): the same totals and the same
 * texts as the report's section "Tokens consumed", so that the two never say different things.
 */
@Component({
  selector: "av-usage",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let u = usage();
    <h4>{{ t.usageTitle }}</h4>
    <p>{{ t.usageTotal(u.calls, n(u.inputTokens), n(u.outputTokens), u.unknown) }}</p>
    @if (u.byModel.length) {
      <table>
        <thead><tr><th>{{ t.model }}</th><th class="num">{{ t.usageCalls }}</th><th class="num">{{ t.tokensHead }} {{ t.tokensInOut }}</th><th class="num">{{ t.usageUnknownHead }}</th></tr></thead>
        @for (l of u.byModel; track $index) { <tr><td>{{ model(l.provider, l.model) }}</td><td class="num">{{ n(l.calls) }}</td><td class="num">{{ n(l.inputTokens) }} / {{ n(l.outputTokens) }}</td><td class="num">{{ n(l.unknown) }}</td></tr> }
      </table>
    }
    <p class="soft">{{ t.usageOutcomes(u.byOutcome.gespeichert, u.byOutcome.verworfen, u.byOutcome.ohneAntwort, u.byOutcome.abgebrochen) }}
      @if (u.backfilled > 0) { {{ t.usageBackfilled(u.backfilled) }} }
      @if (u.since) { {{ t.usageSince(date(u.since)) }} }
      {{ note }}</p>
  `,
  styles: `
    :host { display: block; padding: 6px 10px 10px; border-bottom: 1px solid var(--line); font-size: 12.5px; }
    h4 { margin: 2px 0 4px; font-size: 13px; }
    p { margin: 2px 0 6px; }
    .soft { color: var(--soft); }
    table { border-collapse: collapse; margin: 2px 0 6px; }
    th, td { text-align: left; padding: 2px 12px 2px 0; border-bottom: 1px solid var(--line); vertical-align: top; }
    th { font-weight: 600; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
  `,
})
export class UsageComponent {
  readonly usage = input.required<UsageTotals>();
  readonly t = T().report;
  readonly note = T().shell.bottom.usageNote;
  readonly n = num;
  readonly date = dateText;
  readonly model = usageModel;
}
