import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from "@angular/core";
import type { ReviewView, Summary } from "./api.js";
import { sameReportBasis } from "./cycle-report.js";
import { T } from "./i18n/index.js";
import { options, subjectLabel, publicChange, reasonLimit, reasonText, VerdictDrafts, type Choice, type Draft, type Subject } from "./verdict-help.js";

@Component({
  selector: "av-verdict-help",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display:block; margin-top:8px; overflow-wrap:anywhere }
    @media print { :host { display:none !important } }
    section { border-left:3px solid var(--accent-rule); padding:6px 12px; background:var(--panel); max-width:76ch }
    p { margin:6px 0 } .hint { color:var(--soft); font-size:12.5px } .warn { color:var(--look-edge) }
    textarea { display:block; box-sizing:border-box; width:100%; padding:6px; border:1px solid var(--line); background:var(--panel); color:var(--ink); font:inherit; resize:vertical }
    label { display:block; margin:9px 0 } button { margin:4px 6px 4px 0 }
    button[aria-pressed=true] { border-color:var(--accent-rule); background:var(--sel); font-weight:600 }
    blockquote { margin:8px 0; padding:8px; background:var(--sel) }
  `,
  template: `
    @if (summary().history; as h) {
      <button type="button" class="help-toggle" [attr.aria-expanded]="expanded()" (click)="toggle()">{{ expanded() ? t.close : t.title }}</button>
      @if (hasDraft()) { <span class="hint">{{ t.draft }}</span> }
      @if (expanded()) {
        <section>
          <b>{{ label() }}</b> · {{ t.status(view().state, h.revision) }}
          @if (point(); as p) {
            <p>{{ p.question }} {{ p.met }}</p>
            <p>{{ t.source[p.source] }}</p>
          }
          <p>{{ t.reflect }}</p>
          <p>{{ t.choose }}</p>
          @for (item of choices(); track item.v) {
            <button type="button" [attr.aria-pressed]="choice() === item.v" [disabled]="book.saving()" (click)="choose(item.v)">{{ item.label }}{{ book.get(h, subject(), item.v) ? ' · ' + t.draft : '' }}</button>
          }
          @if (draft(); as d) {
            <p>{{ t.prompts[d.choice] }}</p>
            @if (changed()) {
              <p class="warn" role="status">{{ t.changed }} · {{ t.previous(d.basis.revision) }}</p>
              <button type="button" class="recheck" [disabled]="!!h.error || book.saving()" (click)="recheck(d)">{{ t.recheck }}</button>
            }
            <label>{{ t.notes }} · {{ t.private }}
              <textarea rows="3" class="private" autocomplete="off" spellcheck="false" [disabled]="book.saving()" [value]="d.notes" (input)="edit(d, {notes: value($event)})"></textarea>
            </label>
            @if (d.choice === "offen") {
              <p>{{ t.open }}</p>
            } @else if (preview() === d && allowed()) {
              <b>{{ label() }} · {{ selectedLabel() }}</b>
              <blockquote>{{ text() }}</blockquote>
              <p>{{ t.destination }}</p>
              @if (view().decision) { <p class="warn">{{ t.effect }}</p> }
              <button type="button" class="primary adopt" [disabled]="book.saving()" (click)="submit(d)">{{ t.confirm }}</button>
              <button type="button" [disabled]="book.saving()" (click)="preview.set(null)">{{ t.edit }}</button>
            } @else {
              <label>{{ t.reason }} · {{ text().length }}/{{ limit }}
                <textarea rows="3" class="public" autocomplete="off" spellcheck="false" [disabled]="book.saving()" [value]="d.reason" (input)="edit(d, {reason: value($event)})"></textarea>
              </label>
              @if (text().length > limit) { <p class="warn" role="alert">{{ t.limit }}</p> }
              @else if (text() && !allowed() && !changed()) { <p class="warn">{{ t.blocked }}</p> }
              <button type="button" class="preview" [disabled]="!allowed() || book.saving()" (click)="preview.set(d)">{{ t.review }}</button>
            }
            @if (d.notes || d.reason) {
              <button type="button" [disabled]="book.saving()" (click)="discard(d)">{{ t.discard }}</button>
            }
          }
          @if (saved()) { <p role="status">{{ t.saved }}</p> }
        </section>
      }
    }
  `,
})
export class VerdictHelpComponent {
  readonly summary = input.required<Summary>();
  readonly view = input.required<ReviewView>();
  readonly subject = input.required<Subject>();
  readonly covered = input(false);
  readonly book = inject(VerdictDrafts);
  readonly t = T().verdictHelp;
  readonly limit = reasonLimit;
  readonly identity = computed(() => JSON.stringify([this.summary().history?.project, this.subject()]));
  readonly expanded = linkedSignal(() => { this.identity(); return false; });
  readonly choice = linkedSignal<Choice | null>(() => { this.identity(); return null; });
  readonly saved = linkedSignal(() => { this.identity(); return false; });
  readonly preview = signal<Draft | null>(null);
  readonly choices = computed(() => options(this.subject()));
  readonly selectedLabel = computed(() => this.choices().find(o => o.v === this.choice())?.label);
  readonly point = computed(() => {
    const s = this.subject();
    return s.kind === "decision" ? null : this.view().points.find(p => p.id === (s.kind === "point" ? s.id : s.point));
  });
  readonly label = computed(() => subjectLabel(this.subject()));
  readonly hasDraft = computed(() => {
    const h = this.summary().history;
    return h && this.choices().some(({ v }) => this.book.get(h, this.subject(), v));
  });
  readonly draft = computed<Draft | null>(() => {
    const h = this.summary().history, choice = this.choice(), subject = this.subject();
    if (!h || !choice) return null;
    return this.book.get(h, subject, choice) ?? { basis: h, choice, subject, notes: "", reason: "" };
  });
  readonly text = computed(() => reasonText(this.draft()?.reason ?? ""));
  readonly changed = computed(() => {
    const d = this.draft();
    return !!d && !sameReportBasis(d.basis, this.summary().history);
  });
  readonly allowed = computed(() => {
    const d = this.draft();
    return !!d && !!publicChange(d, this.view(), this.summary(), this.covered());
  });

  value(e: Event) { return (e.target as HTMLTextAreaElement).value; }
  toggle() { this.preview.set(null); this.expanded.update(v => !v); }
  choose(v: Choice) { this.choice.set(v); this.preview.set(null); this.saved.set(false); }
  edit(d: Draft, change: Partial<Pick<Draft, "notes" | "reason">>) {
    this.preview.set(null);
    this.saved.set(false);
    this.book.update(d, change);
  }
  discard(d: Draft) {
    this.book.discard(d);
    this.preview.set(null);
  }
  recheck(d: Draft) {
    const h = this.summary().history;
    this.preview.set(null);
    if (h && !h.error) this.book.update(d, {}, h);
  }
  async submit(d: Draft) {
    if (this.preview() !== d || !this.allowed()) return;
    this.preview.set(null);
    const id = this.identity();
    if (await this.book.submit(d, this.view(), this.summary(), this.covered()) && this.identity() === id) {
      this.choice.set(null);
      this.saved.set(true);
    }
  }
}
