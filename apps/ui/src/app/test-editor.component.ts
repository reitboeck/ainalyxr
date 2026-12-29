import { pointName } from "./names.js";
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import type { Summary, SupportDetails } from "./api.js";
import type { TestEdit } from "./test-evidence.js";
import { T } from "./i18n/index.js";

@Component({
  selector: "av-test-editor", changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./test-editor.component.html",
  styles: `
    :host { display:block; line-height:1.5; overflow-wrap:anywhere; }
    article { border-top:1px solid var(--line); margin:10px 0; padding-top:10px; }
    p { white-space: pre-wrap; margin:6px 0; }
    h3 { margin:8px 0; } button { margin:4px 8px 4px 0; }
    label { display:grid; gap:4px; font-weight:550; margin:12px 0; }
    label.option { display:block; font-weight:400; margin:6px 0; }
    select, input, textarea { font:inherit; font-weight:400; min-width:0; max-width:100%; box-sizing:border-box; }
    textarea { resize:vertical; } .files { max-height:175px; overflow:auto; }
    .note { background:var(--look); border-left:3px solid var(--look-edge); padding:9px; }
  `,
})
export class TestEditorComponent {
  readonly pointName = pointName;
  readonly names = T().names;
  readonly summary = input.required<Summary>();
  readonly details = input.required<SupportDetails>();
  readonly focus = input("");
  readonly edit = input<TestEdit | null>(null);
  readonly begin = output<TestEdit>();
  readonly t = T().tests;
  readonly y = T().support;
  readonly outcomes = ["passed", "failed", "gap", "contradiction"] as const;
  readonly points = computed(() => this.summary().review?.view?.points.filter(p => p.tests) ?? []);
  readonly files = computed(() => this.summary().files.filter(f => f.inScope));
  readonly reports = computed(() => {
    const book = this.details().tests;
    return book?.reports.map(report => ({ report, rows: book.results.filter(r => r.test.id === report.id).map(result => ({
      result, paths: Object.keys(result.files), status: this.points().find(p => p.id === result.target)?.tests?.results.find(r => r.id === result.id),
    })) })) ?? [];
  });
  copy(text: string, field: HTMLTextAreaElement) {
    if (field.value) return;
    field.value = text;
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
  readonly selected = signal("");
  readonly chosen = computed(() => {
    const e = this.edit();
    const id = this.selected() || (e?.kind === "result" && e.previous?.target) || this.focus();
    return this.points().find(p => p.id === id);
  });
  readonly scope = signal("");
  readonly outcome = signal("");
  readonly fixed = computed(() => !!this.summary().classification?.fixed);
}
