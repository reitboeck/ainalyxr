import { InlineActionDirective } from "./inline-action.directive.js";
import { pointRef } from "./names.js";
import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from "@angular/core";
import type { FindingView, Handover } from "./api.js";
import { firstChosen, inOrder } from "./handover.js";
import { T } from "./i18n/index.js";
import { PathComponent } from "./path.component.js";
import { findingLabel } from "./review.js";

/** Builds the text for the agent from the findings chosen; null when the service refused. */
export type MakeHandover = (ids: string[], verdicts: boolean) => Promise<Handover | null>;

/**
 * Findings as text to hand to the agent that wrote the code (decision 75). Only on the user's
 * click; which findings and whether the verdicts go along is the user's choice. The text is shown
 * before it is copied, and a text shown for another choice is never copied.
 */
@Component({
  selector: "av-handover",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InlineActionDirective, PathComponent],
  styles: `
    :host { display: block; max-width: 96ch; }
    ul { list-style: none; padding: 0; margin: 6px 0; }
    li { margin: 4px 0; }
    label { display: flex; gap: 8px; align-items: baseline; }
    .soft { color: var(--soft); } .small { font-size: 12.5px; }
    .places { font-family: var(--mono); font-size: 12px; color: var(--soft); }
    .row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin: 8px 0; }
    a { color: var(--link); cursor: pointer; }
    pre { white-space: pre-wrap; overflow-wrap: anywhere; font-family: var(--mono); font-size: 12px; background: var(--panel); border: 1px solid var(--line); border-radius: 7px; padding: 8px 10px; max-height: 40vh; overflow: auto; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); padding: 6px 10px; margin: 8px 0; }
  `,
  template: `
    <p class="soft small">{{ t.lead }}</p>
    @if (findings().length === 0) {
      <p class="soft">{{ t.none }}</p>
    } @else {
      <div class="row small"><span>{{ t.chosen(chosen().size, findings().length) }}</span>
        <a avAction (click)="pick(allIds())">{{ t.all }}</a> · <a avAction (click)="pick([])">{{ t.noneChosen }}</a></div>
      <ul>
        @for (f of findings(); track f.id) {
          <li><label><input type="checkbox" [checked]="chosen().has(f.id)" (change)="toggle(f.id, checked($event))" />
            <span><b>B{{ f.n }}</b> · {{ pointRef(f.point) }} · {{ label(f.v) }}@if (f.repair) { · {{ f.fixed ? tc.fixed : tc.stale }} }@if (f.earlier) { · <span class="soft">{{ t.earlier }}</span> }@if (f.stale) { · <span class="soft">{{ t.stale }}</span> }@if (f.from) { · <span class="soft">{{ t.fromComment }}</span> }
              — {{ f.text }}
              @if (f.places.length) { <span class="places">@for (p of f.places; track $index) { <span class="place"><av-path [path]="p.path" />{{ p.lines ? ":" + p.lines[0] : "" }}</span> } </span> }</span></label></li>
        }
      </ul>
      <label class="small"><input type="checkbox" [checked]="verdicts()" (change)="verdicts.set(checked($event))" /> {{ t.verdicts }}</label>
      <div class="row"><button [disabled]="chosen().size === 0 || busy()" (click)="show()">{{ t.show }}</button>
        @if (text(); as h) { <button class="primary" (click)="copy(h.text)">{{ copied() ? t.copied : t.copy }}</button> }</div>
      @if (text(); as h) {
        @if (h.held.length) { <p class="warn small">{{ t.held(heldList(h)) }}</p> }
        <pre>{{ h.text }}</pre>
      }
    }
  `,
})
export class HandoverComponent {
  readonly pointRef = pointRef;
  readonly findings = input.required<readonly FindingView[]>();
  readonly make = input.required<MakeHandover>();

  readonly t = T().review.handover;
  readonly tc = T().cycles;
  readonly label = findingLabel;
  readonly chosen = signal<ReadonlySet<string>>(new Set());
  readonly verdicts = signal(false);
  readonly busy = signal(false);
  /** The text for the choice as it is now; any change of the choice takes it away. */
  readonly text = signal<Handover | null>(null);
  readonly copied = signal(false);
  readonly allIds = computed(() => this.findings().map((f) => f.id));
  private seen = "";
  private asked = 0;

  constructor() {
    // The first choice once per set of findings; a choice of the user's stays while they are the same.
    effect(() => {
      const ids = this.allIds().join(",");
      if (ids === this.seen) return;
      this.seen = ids;
      this.chosen.set(new Set(firstChosen(this.findings())));
      this.text.set(null);
    });
    effect(() => { this.chosen(); this.verdicts(); this.text.set(null); this.copied.set(false); });
  }

  pick(ids: readonly string[]): void { this.chosen.set(new Set(ids)); }
  toggle(id: string, on: boolean): void {
    const next = new Set(this.chosen());
    if (on) next.add(id); else next.delete(id);
    this.chosen.set(next);
  }

  async show(): Promise<void> {
    const ids = inOrder(this.findings(), this.chosen());
    const verdicts = this.verdicts();
    const ask = ++this.asked;
    this.busy.set(true);
    try {
      const h = await this.make()(ids, verdicts);
      // A text for a choice that changed meanwhile is never shown.
      if (ask === this.asked && inOrder(this.findings(), this.chosen()).join(",") === ids.join(",") && this.verdicts() === verdicts) this.text.set(h);
    } finally {
      if (ask === this.asked) this.busy.set(false);
    }
  }

  copy(text: string): void {
    void navigator.clipboard.writeText(text).then(() => { this.copied.set(true); setTimeout(() => this.copied.set(false), 1500); }, () => undefined);
  }

  heldList(h: Handover): string { return h.held.map((x) => `${x.finding} (${x.pattern})`).join(", "); }
  checked(event: Event): boolean { return (event.target as HTMLInputElement).checked; }
}
