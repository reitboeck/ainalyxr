import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type { Quota } from "./api.js";
import { T } from "./i18n/index.js";
import { LOW, moment, quotaWarning, windowStates } from "./quota.js";

/** The allowance in full: every window, how old the word is and what it does not say. */
@Component({
  selector: "av-quota",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>{{ codex() ? t.quota.titleCodex : t.quota.title }}</h2>
    @let q = quota();
    @if (q === null) {
      <p class="soft">{{ codex() ? t.quota.notYetCodex : t.quota.notYet }}</p>
    } @else if (q.status === "silent") {
      <p class="soft">{{ t.quota.silent(at(q.at)) }}</p>
    } @else {
      <ul>
        @for (w of states(); track w.id) {
          <li>
            <b>{{ w.label }}</b>
            @if (w.over) { <span class="soft">{{ t.quota.overSince }}</span> }
            @else {
              @if (w.left === null) { <span class="soft">{{ t.quota.notNamed }}</span> }
              @else {
                <span class="meter" [class.low]="w.left <= low" aria-hidden="true"><i [style.width.%]="w.left"></i></span>
                <span>{{ t.quota.left(w.left) }}</span>
              }
              @if (w.resets) { <span class="soft">{{ t.quota.resets(at(w.resets)) }}</span> }
            }
          </li>
        } @empty { <li class="soft">{{ t.quota.noWindow }}</li> }
      </ul>
      @if (warning(); as text) { <p class="warn">{{ text }}</p> }
      <p class="soft small">{{ codex() ? t.quota.noteCodex(at(q.at)) : t.quota.note(at(q.at)) }}</p>
    }
  `,
  styles: `
    :host { display: block; }
    h2 { font-size: 14px; margin: 6px 0 8px; }
    ul { list-style: none; margin: 0; padding: 0; }
    li { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: center; font-size: 13px; padding: 3px 0; }
    li b { min-width: 9em; }
    .meter { width: 160px; height: 8px; border-radius: 99px; background: var(--line); overflow: hidden; }
    .meter i { display: block; height: 100%; background: var(--accent); }
    .meter.low i { background: var(--look-edge); }
    .soft { color: var(--soft); }
    .small { font-size: 12.5px; margin: 8px 0; max-width: 100ch; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); padding: 7px 12px; font-size: 13px; margin: 8px 0; }
  `,
})
export class QuotaComponent {
  readonly t = T();
  readonly quota = input.required<Quota | null>();
  readonly now = input.required<number>();
  /** Codex is asked by ainalyxr; Claude says it only with a call (section 61). */
  readonly codex = input(false);
  readonly low = LOW;
  readonly states = computed(() => { const q = this.quota(); return q ? windowStates(q, this.now()) : []; });
  readonly warning = computed(() => quotaWarning(this.quota(), this.now()));
  at(iso: string): string { return moment(iso, this.now()); }
}
