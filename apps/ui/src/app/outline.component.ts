import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import type { FileView } from "./api.js";
import { T } from "./i18n/index.js";
import { rangesText } from "./gaps.js";
import { outlineOf, type Break } from "./layout.js";

/** The open file from top to bottom, to jump by: sections of the explanation and contradictions at a line. */
@Component({
  selector: "av-outline",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: block; padding: 6px 0 20px; font-size: 12.5px; }
    .item { display: flex; gap: 6px; padding: 2px 10px; cursor: pointer; align-items: baseline; }
    .item:hover { background: var(--sel); }
    .item.l2 { padding-left: 24px; }
    .text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .n { margin-left: auto; color: var(--soft); font-family: var(--mono); font-size: 11px; }
    .mark { flex: none; width: 10px; }
    .look .mark { color: var(--look-edge); } .fact .mark { color: var(--fact-edge); }
    p { margin: 8px 12px; color: var(--soft); }
  `,
  template: `
    @let v = view();
    @for (item of items(); track $index) {
      <div class="item" [class.l2]="item.level === 2" [class.look]="item.kind === 'look'" [class.fact]="item.kind === 'fact'" (click)="reveal.emit(item.line)"
        [title]="item.kind === 'fact' ? t.shell.outline.fact : item.kind === 'look' ? t.shell.outline.look : t.shell.outline.ai">
        <span class="mark">{{ item.kind === "look" ? "▲" : item.kind === "fact" ? "●" : "" }}</span>
        <span class="text">{{ item.text }}</span><span class="n">{{ item.line }}</span>
      </div>
    }
    @if (v.explanation && !v.explanation.stale) {
      @if (v.explanation.open.length > 0) { <p>{{ t.shell.outline.uncommented(ranges(v.explanation.open)) }}</p> }
    } @else {
      <p>{{ t.shell.outline.from }}{{ v.explanation?.reason === "unbelegt" ? t.shell.about.unverified : v.explanation?.stale ? t.shell.outline.stale : t.shell.outline.none }}</p>
    }
  `,
})
export class OutlineComponent {
  readonly t = T();
  readonly view = input.required<FileView>();
  readonly breaks = input.required<readonly Break[]>();
  readonly reveal = output<number>();
  readonly items = computed(() => outlineOf(this.view(), this.breaks()));
  readonly ranges = rangesText;
}
