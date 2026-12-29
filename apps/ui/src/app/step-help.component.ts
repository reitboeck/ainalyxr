import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { T } from "./i18n/index.js";

export type Step = keyof ReturnType<typeof T>["help"]["steps"];

/** Local guidance only. The component has no write, navigation or model actions. */
@Component({
  selector: "av-step-help",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display:block; font-size:13px; font-weight:400; line-height:1.55; margin:6px 0; }
    summary { cursor:pointer; color:var(--link); }
    p { margin:6px 0; }
    details details { border-left:3px solid var(--accent-rule); padding:4px 12px; margin:6px 0; }
    .small { color:var(--soft); font-size:12px; }
    @media print { :host { display:none; } }
  `,
  template: `
    @if (entry(); as e) {
      <details [open]="expanded()" [attr.data-step]="step()">
        <summary>{{ t.understand }} · {{ e.name }}</summary>
        <p>{{ e.short }}</p>
        <details class="learn" [open]="expanded()">
          <summary>{{ t.learn }} · {{ t.example }}</summary>
          <p>{{ e.example }}</p>
          <p><b>{{ t.exercise }}</b> {{ e.exercise }}</p>
          <details class="solution"><summary>{{ t.solution }}</summary><p>{{ e.solution }}</p></details>
          <p class="small">{{ t.draft }}</p>
        </details>
        <details class="apply">
          <summary>{{ t.apply }}</summary>
          <p>{{ e.action }}</p><p><b>{{ t.check }}</b> {{ e.check }}</p>
          <p><b>{{ t.ask }}</b> {{ e.ask }}</p>
        </details>
      </details>
    }
  `,
})
export class StepHelpComponent {
  readonly t = T().help;
  readonly step = input.required<string>();
  readonly expanded = input(false);
  readonly entry = computed(() => Object.hasOwn(this.t.steps, this.step()) ? this.t.steps[this.step() as Step] : null);
}
