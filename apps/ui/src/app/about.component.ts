import { InlineActionDirective } from "./inline-action.directive.js";
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import { tokens, type FileView, type FollowUpAnchor, type ReviewView } from "./api.js";
import { hintRows } from "./hints.js";
import { commentAnchors } from "./followups.js";
import { FollowUpsComponent } from "./followups.component.js";
import { runText, substituted } from "./choice.js";
import { rangesText } from "./gaps.js";
import { T } from "./i18n/index.js";
import { explainState, type Break } from "./layout.js";

/** What is known about the open file, beside the code: the model's statements and the facts read, kept apart. */
@Component({
  selector: "av-about",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InlineActionDirective, FollowUpsComponent],
  styles: `
    :host { display: block; padding: 4px 12px 24px; font-size: 13px; }
    h2 { margin: 12px 0 5px; font-size: 11px; letter-spacing: .09em; text-transform: uppercase; color: var(--soft); display: flex; gap: 8px; align-items: center; }
    p { margin: 0 0 7px; } ul { margin: 0 0 7px; padding-left: 18px; }
    .sub { font-weight: 650; margin-bottom: 2px; }
    .tag { padding: 0 7px; border-radius: 99px; font-size: 10.5px; font-weight: 650; letter-spacing: .03em; text-transform: none; }
    .tag.ai { color: var(--ai-edge); border: 1px solid var(--ai-rule); background: var(--ai); }
    .tag.fact { color: var(--fact-edge); border: 1px solid var(--fact-rule); background: var(--fact); }
    dl { margin: 0 0 7px; display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 3px 12px; }
    dt { color: var(--soft); } dd { margin: 0; overflow-wrap: anywhere; }
    dd a { margin-right: 8px; font-family: var(--mono); font-size: 12px; display: inline-block; }
    a { color: var(--link); cursor: pointer; } a:hover { text-decoration: underline; }
    .soft { color: var(--soft); } .small { font-size: 12px; } .mono { font-family: var(--mono); }
    .hint { margin-bottom: 6px; }
    .take { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 4px 0 2px; }
    .take select { max-width: 100%; min-width: 0; flex: 1 1 220px; font-size: 12px; }
    .take button, button.link { font-size: 12px; padding: 1px 9px; }
    button.link { border: none; background: none; padding: 0; color: var(--link); text-decoration: underline; cursor: pointer; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); border-radius: 0 8px 8px 0; padding: 5px 10px; }
  `,
  template: `
    @let v = view();
    @let state = explain();
    @let x = t.shell.about;
    <h2>{{ x.commented }} <span class="tag ai">{{ t.shell.tags.ai }}</span></h2>
    @if (v.explanation?.info; as info) {
      <p>{{ info.zweck }}</p>
      <p>{{ info.rolle }}</p>
      <ul>@for (k of info.kernpunkte ?? []; track $index) { <li>{{ k }}</li> }</ul>
      @if ((info.hinsehen ?? []).length > 0) {
        <p class="sub">{{ x.look }}</p>
        <ul>
          @for (h of hints(); track h.index) {
            <li class="hint">@if (inFile(h.line ?? undefined)) { <a avAction class="mono" (click)="reveal.emit(h.line!)">{{ h.line }}</a> } @else { <span class="soft">{{ h.check === "not_found" ? x.quoteNotNear : x.noLine }}</span> } {{ h.text }}
              @if (h.check === "line_only") { <span class="soft">({{ x.lineOnly }})</span> }
              @for (k of h.taken; track k.n) { <div class="soft small">{{ x.taken(k.n, k.point) }}</div> }
              @if (choosing() === h.index) {
                <div class="take">
                  <select [attr.aria-label]="x.choosePoint" (change)="chosen.set(value($event))">
                    <option value="" [selected]="chosen() === ''">{{ x.choosePoint }}</option>
                    @for (p of h.points; track p.id) { <option [value]="p.id" [selected]="chosen() === p.id">{{ p.id }} – {{ p.question }}</option> }
                  </select>
                  <button class="primary" [disabled]="chosen() === ''" (click)="takeOver(h.index)">{{ x.takeOver }}</button>
                  <button (click)="choosing.set(null)">{{ x.cancel }}</button>
                </div>
                <div class="soft small">{{ x.takeNote }}</div>
              } @else if (h.why === "unplaced") {
                <div class="soft small">{{ x.notTakeable }}</div>
              } @else if (h.why === null && h.points.length > 0) {
                <div><button class="link" (click)="choose(h.index)">{{ x.asFinding }}</button></div>
              }
            </li>
          }
        </ul>
        @if (review() === null) { <p class="soft small">{{ x.takeLater }}</p> }
      }
      @if (substituted(v.explanation!.run)) { <p class="warn">{{ x.substituted }}</p> }
      @if (v.explanation!.open.length > 0) { <p class="warn">{{ x.uncommented(ranges(v.explanation!.open)) }}</p> }
      <p class="soft small">
        {{ x.sections(v.explanation!.sections.length, runText(v.explanation!.run), v.explanation!.sections.length - v.explanation!.moved, v.explanation!.moved, v.explanation!.dropped) }}
      </p>
    } @else {
      @if (v.explanation?.stale) { <p class="warn">{{ v.explanation.reason === "unbelegt" ? x.unverified : v.explanation.reason === "kontext" ? x.contextChanged : x.stale }}</p> }
      @switch (state) {
        @case ("binary") { <p class="soft">{{ x.binary }}</p> }
        @case ("out") { <p class="soft">{{ x.out }}</p> }
        @case ("too_long") { <p class="soft">{{ x.tooLong(fmt(v.estimate.outputTokens)) }}</p> }
        @default {
          @if (state === "can") { <p class="soft">{{ x.none }}</p> }
          <p class="soft">{{ busy() ? x.busy : x.offer }}</p>
          <p class="soft small">{{ x.estimate(fmt(v.estimate.inputTokens), fmt(v.estimate.outputTokens)) }}</p>
        }
      }
    }

    @if (followOptions().length > 0 || (v.followUps ?? []).length > 0 || v.followUpsError) {
      <h2>{{ t.followups.title }} <span class="tag ai">{{ t.shell.tags.ai }}</span></h2>
      <av-followups [options]="followOptions()" [items]="v.followUps ?? []" [running]="followUpRunning()" [error]="v.followUpsError ?? null"
        [blocked]="v.explanation?.stale ? t.followups.commentStale : null" (ask)="askFollowUp.emit($event)" (open)="openAt.emit($event)" />
    }

    <h2>{{ x.read }} <span class="tag fact">{{ t.shell.tags.fact }}</span></h2>
    <dl>
      <dt>{{ x.uses }}</dt><dd>@for (u of v.uses; track u) { <a avAction (click)="open.emit(u)">{{ u }}</a> } @empty { – }</dd>
      <dt>{{ x.usedBy }}</dt><dd>@for (u of v.usedBy; track u) { <a avAction (click)="open.emit(u)">{{ u }}</a> } @empty { – }</dd>
      @for (k of effectKinds(); track k.kind) {
        <dt>{{ k.kind }}</dt><dd>@for (l of k.lines; track l) { <a avAction (click)="reveal.emit(l)">{{ l }}</a> }</dd>
      }
    </dl>
    <p class="soft small">{{ x.effects }}</p>
    @if (breaks().length > 0) {
      <p class="sub">{{ x.breaks }}</p>
      <ul>@for (b of breaks(); track $index) { <li><a avAction class="mono" (click)="reveal.emit(b.line)">{{ x.line(b.line) }}</a>{{ x.breakUses(b.fromLayer, b.toLayer) }}<a avAction class="mono" (click)="open.emit(b.to)">{{ b.to }}</a>)</li> }</ul>
      <p class="soft small">{{ x.breakNote }}</p>
    }

    @if (v.claims.length > 0) {
      <h2>{{ x.claims }} <span class="tag ai">{{ t.shell.tags.ai }}</span></h2>
      <ul>@for (c of v.claims; track $index) { <li>{{ c }}</li> }</ul>
      <p class="soft small">{{ x.claimsGo }}</p>
    }
  `,
})
export class AboutComponent {
  readonly t = T();
  readonly view = input.required<FileView>();
  readonly breaks = input.required<readonly Break[]>();
  readonly busy = input<boolean>(false);
  /** The check points and findings once the classification is laid down; null before. */
  readonly review = input<Pick<ReviewView, "points" | "findings"> | null>(null);
  /** A hint taken over as a finding at the point the user chose (decision 77). */
  readonly take = output<{ path: string; index: number; point: string }>();
  readonly hints = computed(() => hintRows(this.view(), this.review()));
  readonly choosing = signal<number | null>(null);
  readonly chosen = signal("");
  /** The service refuses every call before this; the button must not suggest otherwise. */
  readonly open = output<string>();
  readonly reveal = output<number>();
  readonly explain = computed(() => explainState(this.view()));
  /** Follow-up questions to the comment (decision 91): where one can ask, which are running, and asking. */
  readonly followOptions = computed(() => commentAnchors(this.view()));
  readonly followUpRunning = input<readonly string[]>([]);
  readonly askFollowUp = output<{ anchor: FollowUpAnchor; question: string; label: string }>();
  readonly openAt = output<{ path: string; line: number }>();

  choose(index: number): void {
    this.chosen.set("");
    this.choosing.set(index);
  }
  takeOver(index: number): void {
    const point = this.chosen();
    if (point === "") return;
    this.take.emit({ path: this.view().entry.path, index, point });
    this.choosing.set(null);
  }
  value(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }

  effectKinds(): { kind: string; lines: number[] }[] {
    const map = new Map<string, number[]>();
    for (const e of this.view().effects) map.set(e.kind, [...(map.get(e.kind) ?? []), e.line]);
    return [...map.entries()].map(([kind, lines]) => ({ kind, lines: [...new Set(lines)] }));
  }
  /** A line the model names without quoting it can only be checked for being in the file. */
  inFile(line: number | undefined): boolean {
    return Number.isInteger(line) && line! >= 1 && line! <= this.view().entry.lines;
  }
  readonly ranges = rangesText;
  readonly fmt = tokens;
  readonly runText = runText;
  readonly substituted = substituted;
}
