import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import { PathComponent } from "./path.component.js";
import { heldGroups, heldHits, heldTitle, patternText, type Held, type HeldGroup } from "./held.js";
import { T } from "./i18n/index.js";
import type { Jump } from "./overview.component.js";

/** What was not sent because of possible secrets: look at the places, send anyway, or leave it. */
@Component({
  selector: "av-held",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PathComponent],
  styles: [`
    .held { background: var(--look); border-bottom: 1px solid var(--look-rule); padding: 8px 16px; font-size: 13.5px; display: flex; gap: 14px; align-items: flex-start; justify-content: space-between; }
    .text { min-width: 0; overflow-wrap: anywhere; }
    .places { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 5px 0 0; padding: 0; list-style: none; max-height: 22vh; overflow: auto; font-size: 12.5px; }
    .link { border: 0; background: none; padding: 0; color: var(--link, inherit); text-decoration: underline; font-family: var(--mono); font-size: 12.5px; cursor: pointer; text-align: left; overflow-wrap: anywhere; }
    .kind { color: var(--soft); }
    .buttons { display: flex; gap: 8px; flex: none; }
  `],
  template: `
    @for (g of groups(); track $index) {
      <div class="held" role="alert">
        <div class="text">{{ title(g) }}
          <ul class="places">
            @for (h of shown(g); track $index) {
              <li>
                @if (files().has(h.file)) { <button class="link" (click)="look.emit({ path: h.file, line: h.line })"><av-path [path]="h.file" />:{{ h.line }}</button> }
                @else { <span class="place"><av-path [path]="h.file" /></span> }
                <span class="kind"> {{ kind(h.pattern) }}</span>
              </li>
            }
            @if (more(g); as n) { <li><button class="link" (click)="all.set(true)">{{ t.held.more(n) }}</button></li> }
          </ul>
        </div>
        <div class="buttons">
          <button (click)="release.emit(g)">{{ t.held.sendAnyway }}</button>
          <button (click)="dismiss.emit(g)">{{ t.held.close }}</button>
        </div>
      </div>
    }
  `,
})
export class HeldComponent {
  readonly t = T();
  readonly held = input.required<readonly Held[]>();
  /** Paths that can be opened; a place may also lie in an answer of a model. */
  readonly files = input.required<ReadonlySet<string>>();
  readonly look = output<Jump>();
  readonly release = output<HeldGroup>();
  readonly dismiss = output<HeldGroup>();
  readonly groups = computed(() => heldGroups(this.held()));
  readonly all = signal(false);
  readonly title = heldTitle;
  readonly kind = patternText;
  shown(group: HeldGroup) { return this.all() ? heldHits(group) : heldHits(group).slice(0, 8); }
  more(group: HeldGroup) { return heldHits(group).length - this.shown(group).length; }
}
