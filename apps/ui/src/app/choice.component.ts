import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import type { Choice, Provider, Summary } from "./api.js";
import { T } from "./i18n/index.js";
import { effortText, firstOf, offered, providerNames, withModel } from "./choice.js";

/** Provider, model and effort side by side; used for the project's default and for a single call. */
@Component({
  selector: "av-choice",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let c = choice();
    <label>{{ t.agents.provider }}
      <select (change)="pickProvider(value($event))">
        @for (p of providers(); track p) { <option [value]="p" [selected]="p === c.provider">{{ names[p] }}</option> }
      </select>
    </label>
    <label>{{ t.agents.model }}
      <select (change)="changed.emit(withModel(c, value($event), models()))">
        @if (!current()) { <option [value]="c.model" selected>{{ t.agents.unavailableOption(c.model) }}</option> }
        @for (m of own(); track m.id) { <option [value]="m.id" [selected]="m.id === c.model">{{ m.label }}</option> }
      </select>
    </label>
    <label>{{ t.agents.effort }}
      <select (change)="changed.emit({ provider: c.provider, model: c.model, effort: value($event) || null })">
        <option value="" [selected]="c.effort === null">{{ effortText(null, c.provider) }}</option>
        @for (e of current()?.efforts ?? []; track e) { <option [value]="e" [selected]="e === c.effort">{{ e }}</option> }
      </select>
    </label>
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; gap: 14px; }
    label { display: flex; gap: 6px; align-items: center; font-size: 12.5px; color: var(--soft); }
    select { max-width: 260px; }
  `,
})
export class ChoiceComponent {
  readonly t = T();
  readonly choice = input.required<Choice>();
  readonly models = input.required<Summary["models"]>();
  readonly changed = output<Choice>();

  readonly own = computed(() => this.models().filter((m) => m.provider === this.choice().provider));
  readonly current = computed(() => offered(this.choice(), this.models()));
  /** Providers that offer a model now, and the chosen one even if it offers none. */
  readonly providers = computed(() => [...new Set([...this.models().map((m) => m.provider), this.choice().provider])]);

  pickProvider(value: string): void {
    const next = firstOf(value as Provider, this.models());
    if (next) this.changed.emit(next);
  }
  value(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }
  names = providerNames;
  effortText = effortText;
  withModel = withModel;
}
