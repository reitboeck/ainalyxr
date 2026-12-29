import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import type { Jump } from "./overview.component.js";
import type { ChallengeView } from "./api.js";
import { T } from "./i18n/index.js";
import { dateText, placeOk, placeStatus } from "./review.js";
import { placeSays } from "./places.js";

/** Only claims and verified locations. The human verdict has its own controls and history. */
@Component({
  selector: "av-challenge", changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let check = attempt();
    <div [class.stale]="check.stale">
      <b>{{ t.title }} · {{ date(check.at) }}</b>
      <p>{{ t.execution }} · {{ t[check.status] }} @if (check.stale) { · {{ t.stale }} }</p>
      @if (check.answer; as a) {
        <p><strong>{{ t[a.result] }}</strong> · {{ a.text }}</p>
        @if (a.result === "widerspruch") {
          <p><b>{{ a.supported ? (check.stale ? t.historical : t.supported) : t.unsupported }}</b> · {{ t.limit }}</p>
        }
        @for (p of a.places; track $index) {
          <p>{{ p.path }} {{ p.lines?.join("–") }} · {{ status(p.status) }} · {{ p.quote }}</p>
          @if (says(p, 'followup'); as note) { <p>{{ note.what }}</p> }
          @if (interactive() && !check.stale && ok(p.status) && p.lines) {
            <button type="button" (click)="open.emit({ path: p.path, line: p.lines[0] })">{{ show }}</button>
          }
        }
        @if (a.unseen.length) { <p>{{ unseen }} · {{ a.unseen.join(" · ") }}</p> }
      }
    </div>
  `,
  styles: `
    div { border-left: 3px solid var(--ai, #777); padding: 4px 10px; margin: 8px 0; overflow-wrap: anywhere; }
    p { margin: 4px 0; } .stale { border-color: var(--look-edge); }
  `,
})
export class ChallengeComponent {
  readonly interactive = input(false);
  readonly open = output<Jump>();
  readonly show = T().cycles.show;
  readonly ok = placeOk;
  readonly attempt = input.required<ChallengeView>();
  readonly t = T().cycles.challenge;
  readonly unseen = T().cycles.unseen;
  readonly status = placeStatus;
  readonly date = dateText;
  readonly says = placeSays;
}
