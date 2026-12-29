import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { FindingView } from "./api.js";
import { T } from "./i18n/index.js";

@Component({
  selector: "av-finding-detail",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (detail(); as d) {
      <dl>
        @for (key of keys; track key) {
          <dt>{{ labels[key] }}</dt><dd>{{ d[key] }}</dd>
        }
      </dl>
    }
  `,
  styles: `
    dl { display: grid; grid-template-columns: minmax(6em, 23%) 1fr; gap: .3em 1em; margin: .6em 0; }
    dt { font-weight: 600; } dd { margin: 0; min-width: 0; overflow-wrap: anywhere; }
  `,
})
export class FindingDetailComponent {
  readonly detail = input<FindingView["detail"]>();
  readonly labels = T().cycles.detail;
  readonly keys = ["einstieg", "weg", "schutz", "wirkung", "annahmen"] as const;
}
