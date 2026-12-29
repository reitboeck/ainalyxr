import { ChangeDetectionStrategy, Component, computed, input, model } from "@angular/core";
import type { PromptKey, PromptTemplate } from "./api.js";
import { T } from "./i18n/index.js";
import { pieces } from "./prompts.js";

/**
 * The fixed prompts ainalyxr sends, read-only and as text. Material from the project stands as a
 * placeholder; the text around it is built by the functions that build the prompt that is sent.
 */
@Component({
  selector: "av-prompts",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (list(); as l) {
      <div class="tabs" role="tablist">
        @for (tpl of l; track tpl.key) {
          <button role="tab" [attr.aria-selected]="tpl.key === shown()?.key" [class.on]="tpl.key === shown()?.key" (click)="key.set(tpl.key)">{{ tpl.title }}</button>
        }
      </div>
      @if (shown(); as tpl) {
        @for (w of tpl.when; track $index) { <p class="when">{{ w }}</p> }
        <p class="soft">{{ t.prompts.slotBefore }} <span class="slot">‹ … ›</span> {{ t.prompts.slotAfter }}</p>
        <pre>@for (p of parts(); track $index) {<span [class.slot]="p.slot">{{ p.text }}</span>}</pre>
        @for (x of tpl.extras ?? []; track $index) {
          <p class="when extra">{{ x.when }}</p>
          <pre>@for (p of pieces(x.text); track $index) {<span [class.slot]="p.slot">{{ p.text }}</span>}</pre>
        }
      }
    } @else {
      <p class="soft">{{ t.prompts.reading }}</p>
    }
  `,
  styles: `
    :host { display: block; }
    .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
    .tabs button.on { border-color: var(--ink); font-weight: 600; }
    .when { margin: 0 0 6px; font-size: 13px; color: var(--ink); }
    .when.extra { margin-top: 14px; }
    .soft { color: var(--soft); font-size: 12.5px; margin: 8px 0 10px; }
    pre { margin: 0; padding: 10px 12px; max-height: 56vh; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere;
      font-family: var(--mono); font-size: 12px; line-height: 1.45; background: var(--bg); border: 1px solid var(--line); border-radius: 8px; color: var(--ink); }
    .slot { font-style: italic; color: var(--soft); border: 1px dashed var(--soft); border-radius: 4px; padding: 0 3px; }
  `,
})
export class PromptsComponent {
  readonly t = T();
  readonly list = input.required<PromptTemplate[] | null>();
  readonly key = model<PromptKey>("triage");
  readonly shown = computed(() => this.list()?.find((t) => t.key === this.key()) ?? null);
  readonly parts = computed(() => pieces(this.shown()?.text ?? ""));
  readonly pieces = pieces;
}
