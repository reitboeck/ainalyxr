import { InlineActionDirective } from "./inline-action.directive.js";
import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal, untracked } from "@angular/core";
import { joinItems } from "./sentences.js";
import type { FollowUpAnchor, FollowUpView } from "./api.js";
import { runText } from "./choice.js";
import { commentThreads, itemsAt, type AnchorOption } from "./followups.js";
import { T } from "./i18n/index.js";
import { PathComponent } from "./path.component.js";
import { placeIsOk, placeSays, type PlaceCheck } from "./places.js";
import { dateText, placeStatus } from "./review.js";

/**
 * Follow-up questions at a comment or a finding (decision 91): what was asked with its answer, and
 * a box to ask. The answer is a statement of an AI and is shown as one, with its cited places and
 * what their check found. Asking opens the question before the call; nothing is sent from here.
 */
@Component({
  selector: "av-followups",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InlineActionDirective, PathComponent],
  styles: `
    :host { display: block; font-size: 12.5px; }
    .item { border-left: 3px solid var(--ai-rule); padding: 3px 0 3px 9px; margin: 6px 0; }
    .item.old { opacity: .75; }
    .lbl { color: var(--soft); font-size: 11px; letter-spacing: .04em; text-transform: uppercase; margin-right: 6px; }
    .q { margin-bottom: 4px; white-space: pre-wrap; }
    .a { white-space: pre-wrap; }
    .tag { padding: 0 7px; border-radius: 99px; font-size: 10.5px; font-weight: 650; }
    .tag.ai { color: var(--ai-edge); border: 1px solid var(--ai-rule); background: var(--ai); }
    .tag.fact { color: var(--fact-edge); border: 1px solid var(--fact-rule); background: var(--fact); }
    .tag.bad { color: var(--look-edge, inherit); border: 1px solid var(--look-rule); background: var(--look); }
    .place { margin: 2px 0 0; }
    .mono { font-family: var(--mono); font-size: 12px; }
    a { color: var(--link); cursor: pointer; } a:hover { text-decoration: underline; }
    .soft { color: var(--soft); } .small { font-size: 12px; }
    .look { background: var(--look); border-left: 3px solid var(--look-rule); border-radius: 0 8px 8px 0; padding: 3px 8px; margin-top: 3px; }
    h4 { margin: 10px 0 2px; font-size: 12px; }
    .askbox { display: grid; gap: 5px; margin: 8px 0 4px; }
    .askbox select, .askbox textarea { width: 100%; box-sizing: border-box; font: inherit; }
    .askbox textarea { min-height: 54px; resize: vertical; }
    .row { display: flex; gap: 8px; align-items: center; }
    .row button { font-size: 12px; padding: 1px 9px; }
  `,
  template: `
    @let x = t.followups;
    @if (error(); as e) { <p class="look">{{ x.unreadable(e) }}</p> }
    @for (g of threads(); track g.key + g.label) {
      @if (options().length > 1) { <h4>{{ g.label }}</h4> }
      @for (f of g.items; track f.id) {
        <div class="item" [class.old]="f.earlier || f.stale.length > 0">
          <div class="q"><span class="lbl">{{ x.question }}</span>{{ f.question }}</div>
          <div class="a"><span class="lbl">{{ x.answer }}</span><span class="tag ai">{{ t.shell.tags.ai }}</span> {{ f.answer.text }}</div>
          @for (p of f.answer.places; track $index) {
            <div class="place">
              @if (p.lines) { <a avAction class="mono" (click)="open.emit({ path: p.path, line: p.lines[0] })"><av-path [path]="p.path" />:{{ p.lines[0] }}{{ p.lines[1] !== p.lines[0] ? "–" + p.lines[1] : "" }}</a> }
              @else { <span class="mono"><av-path [path]="p.path" /></span> }
              <span class="soft"> {{ p.quote }} </span>
              <span class="tag" [class.fact]="ok(p.status)" [class.bad]="!ok(p.status)">{{ status(p.status) }}</span>
              @if (says(p); as s) {
                <div class="look">{{ s.what }} {{ s.todo }}@if (s.found; as at) { · <a avAction (click)="open.emit({ path: p.path, line: at[0] })">{{ t.places.open(t.places.span(at)) }}</a> }</div>
              }
            </div>
          } @empty { <div class="soft small">{{ x.noPlaces }}</div> }
          @if (f.answer.unseen.length > 0) { <div class="soft small">{{ x.unseen(joinItems(f.answer.unseen)) }}</div> }
          @if (f.stale.length > 0) { <div class="look small">{{ x.stale(f.stale.join(", ")) }}</div> }
          <div class="soft small">{{ x.at(date(f.at), runText(f.run)) }}</div>
        </div>
      }
    }
    @if (blocked(); as why) {
      <p class="soft small">{{ why }}</p>
    } @else if (options().length > 0 && asking()) {
      <div class="askbox">
        @if (options().length > 1) {
          <select [attr.aria-label]="x.where" (change)="where.set(value($event))">
            @for (o of options(); track o.key) { <option [value]="o.key" [selected]="o.key === chosen()?.key">{{ o.label }}</option> }
          </select>
        }
        <textarea [value]="question()" (input)="question.set(value($event))" [attr.maxlength]="max" [placeholder]="x.placeholder" [attr.aria-label]="x.placeholder"></textarea>
        <div class="row">
          <button class="primary" [disabled]="question().trim() === '' || isRunning()" (click)="send()">{{ x.ask }}</button>
          @if (isRunning()) { <span class="soft small">{{ x.running }}</span> }
          @else if (question().length > max - 200) { <span class="soft small">{{ x.left(max - question().length) }}</span> }
        </div>
      </div>
    }
    @if (threads().length > 0 || (options().length > 0 && asking())) { <p class="soft small">{{ x.note }}</p> }
  `,
})
export class FollowUpsComponent {
  readonly joinItems = joinItems;
  readonly t = T();
  /** The places one can ask at; one for a finding, several for a comment. */
  readonly options = input.required<readonly AnchorOption[]>();
  /** The follow-ups to show: at a finding those of the finding, at a comment those of the file's comments. */
  readonly items = input.required<readonly FollowUpView[]>();
  /** Keys of the places a follow-up is running at. */
  readonly running = input<readonly string[]>([]);
  /** Why one cannot ask now, or null. */
  readonly blocked = input<string | null>(null);
  readonly error = input<string | null>(null);
  /** Whether the box to ask is shown; at a finding only once the user opens it. */
  readonly asking = input<boolean>(true);
  readonly ask = output<{ anchor: FollowUpAnchor; question: string; label: string }>();
  readonly open = output<{ path: string; line: number }>();

  readonly max = 2000;
  readonly question = signal("");
  readonly where = signal<string | null>(null);
  readonly chosen = computed(() => this.options().find((o) => o.key === this.where()) ?? this.options()[0] ?? null);
  readonly isRunning = computed(() => { const c = this.chosen(); return c !== null && this.running().includes(c.key); });
  readonly threads = computed(() => this.options().length === 1 && this.options()[0]!.anchor.kind === "befund"
    ? [{ label: "", key: this.options()[0]!.key, items: itemsAt(this.items(), this.options()[0]!.key) }].filter((g) => g.items.length > 0)
    : commentThreads(this.items(), this.options()));

  send(): void {
    const c = this.chosen();
    const q = this.question().trim();
    if (!c || q === "") return;
    this.ask.emit({ anchor: c.anchor, question: q, label: c.label });
  }
  constructor() {
    // The typed question stays through the question before the call, and goes once its answer is there.
    let seen = -1;
    effect(() => {
      const n = this.items().length;
      if (seen >= 0 && n > seen) untracked(() => this.question.set(""));
      seen = n;
    });
  }
  value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
  readonly date = dateText;
  readonly ok = placeIsOk;
  readonly status = placeStatus;
  readonly says = (p: PlaceCheck) => placeSays(p, "followup");
  readonly runText = runText;
}
