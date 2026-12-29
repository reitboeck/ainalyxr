import { InlineActionDirective } from "./inline-action.directive.js";
import { targetName } from "./interview.js";
import { pointName, pointRef } from "./names.js";
import { SupportHistoryComponent, SupportOutputComponent } from "./support.component.js";
import { ChallengeComponent } from "./challenge.component.js";
import { FindingDetailComponent } from "./finding-detail.component.js";
import { CycleReportComponent } from "./cycle-report.component.js";
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import { CyclesComponent } from "./cycles.component.js";
import { ComparisonComponent } from "./comparison.component.js";
import { PathComponent } from "./path.component.js";
import { placeSays } from "./places.js";
import { dateText, decisionLabel, findingLabel } from "./review.js";
import { readReview, type FindingHistory, type Summary } from "./api.js";
import { T } from "./i18n/index.js";
import { steps } from "./layout.js";
import type { Jump } from "./overview.component.js";
import { offers, sinceHead, sinceOf, staleNow, stillLacking, type Go } from "./status.js";

/**
 * The page "where you stand" (decision 81): what changed since the last opening, the steps with
 * what each says, what rests on changed files, what the release rule still lacks and what is on
 * offer. Every line leads to the page where the user acts; nothing here starts or judges. No
 * button here is highlighted: the one highlighted action stays in the bar (decision 23).
 */
@Component({
  selector: "av-status",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InlineActionDirective, SupportHistoryComponent, SupportOutputComponent, ChallengeComponent, FindingDetailComponent, CycleReportComponent, PathComponent, ComparisonComponent, CyclesComponent],
  styles: `
    :host { display: block; padding: 18px 28px 60px; }
    .box { padding: 14px 20px; background: var(--panel); border: 1px solid var(--line); border-radius: 10px; max-width: 86ch; }
    .box + .box { margin-top: 14px; }
    h1 { margin: 0 0 6px; font-size: 19px; } h2 { margin: 0 0 8px; font-size: 15px; }
    p { margin: 0 0 8px; } .intro { color: var(--soft); max-width: 86ch; margin-bottom: 14px; }
    .soft { color: var(--soft); } .small { font-size: 12.5px; }
    ul { list-style: none; margin: 0; padding: 0; }
    li { display: flex; gap: 10px; align-items: baseline; padding: 5px 0; border-top: 1px solid var(--line); }
    li:first-child { border-top: none; }
    li .what { flex: 1 1 auto; min-width: 0; }
    li .q { color: var(--soft); }
    li button { flex: 0 0 auto; white-space: nowrap; }
    .id { overflow-wrap: anywhere; font-size: 12.5px; font-weight: 650; }
    .tag { padding: 1px 7px; border-radius: 99px; font-size: 11px; font-weight: 650; margin-left: 6px; border: 1px solid var(--line); }
    .tick { width: 1.2em; flex: 0 0 auto; text-align: center; }
    .step b { display: inline-block; min-width: 7.5em; }
    .step.done .tick { color: var(--ok, var(--fact-edge)); } .step.stale .tick, .step.now .tick { color: var(--look-rule); }
    .paths { margin: 2px 0 8px 18px; font-size: 13px; }
    .paths a { color: var(--link); cursor: pointer; }
    .capture { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0; align-items: center; }
    .capture input { min-width: 10em; flex: 1; }
    .past { overflow-wrap: anywhere; }
    .past ol { padding-left: 0; max-height: 23rem; overflow: auto; }
    .group { margin: 4px 0; }
  `,
  template: `
    @let x = t.status;
    <h1>{{ x.title }}</h1>
    <p class="intro">{{ x.intro }}</p>

    @if (since(); as si) {
      <section class="box">
        <h2>{{ x.since }}</h2>
        <p>{{ head() }}</p>
        @if (summary().visit?.saveFailed) { <p role="alert">{{ x.saveFailed }}</p> }
        @if (summary().visit?.listingFailed) { <p role="alert">{{ x.listingFailed }}</p> }
        @for (g of si.groups; track g.kind) {
          <div class="group">{{ g.kind === "changed" ? x.changed(count(g.kind)) : g.kind === "added" ? x.added(count(g.kind)) : x.removed(count(g.kind)) }}</div>
          <div class="paths">
            @for (p of g.paths; track p; let last = $last) {
              @if (g.kind === "removed") { <span class="mono"><av-path [path]="p" /></span> } @else { <a avAction (click)="open.emit({ path: p, line: 1 })"><av-path [path]="p" /></a> }@if (!last) {, }
            }
            @if (g.more > 0) { <span class="soft"> {{ x.more(g.more) }}</span> }
          </div>
        }
        @if (si.groups.length > 0) { <p class="soft small">{{ x.sinceNote }}</p> }
      </section>
    }

    @if (summary().support) { <section class="box"><av-support-history [summary]="summary()" /></section> }
    @if (summary().history; as h) {
      <section class="box past">
        <h2>{{ x.states }}</h2>
        @if (h.error) { <p role="alert">{{ h.error }}</p> }
        @else {
          <p class="soft small">{{ x.stateHint }}</p>
          @if (h.legacy) { <p>{{ x.legacy }}</p> }
          <div class="capture">
            <label for="state-name">{{ x.stateName }}</label>
            <input id="state-name" #name maxlength="120" [disabled]="saving()" (input)="draft.set(name.value)"
              (keydown.enter)="save(name.value)" />
            <button [disabled]="saving() || !draft().trim()" (click)="save(name.value)">{{ x.save }}</button>
          </div>
          <div aria-live="polite">
            @if (h.states.length === 0) { <p class="soft">{{ x.noStates }}</p> }
            @else {
              <ol>
                @for (s of h.states; track s.id) {
                  <li>
                    <div class="what">
                      <b>{{ s.trigger === "manual" ? s.name : decision(s.trigger) }}</b>
                      <span class="soft small"> · {{ date(s.at) }} · {{ s.id.slice(0, 8) }}</span>
                      <div class="small">{{ x.counts(s.files, s.findings, s.gaps) }}</div>
                      @if (!s.overview) { <div>{{ x.noOverview }}</div> }
                      @if (!s.classified) { <div>{{ x.noPlan }}</div> }
                      @else { <div>{{ x.results(s.unjudged!, s.stale!, s.blocking!) }}</div> }
                      @if (s.pending) {
                        <div>{{ x.pending(s.pending) }}</div>
                        @for (check of s.pendingChecks; track $index) {
                          <div class="small">@if (check.challenge) { {{ t.cycles.challenge.title }} B{{ check.challenge }} · } {{ check.points.map(pointName).join(" · ") }} @if (check.group) { · {{ check.group }} }</div>
                        }
                      }
                    </div>
                    <button (click)="load(s.id, s.revision)">{{ x.until }}</button>
                  </li>
                }
              </ol>
            }
          </div>
          <button (click)="load('', h.revision)">{{ x.timeline }}</button>
          @if (problem()) { <p role="alert">{{ problem() }}</p> }
          @if (timeline(); as list) {
            @if (list.project === h.project && list.revision <= h.revision) {
              <p><b>{{ x.historyTitle(list.revision) }}</b> · <button (click)="close()">{{ x.hide }}</button></p>
              @if (list.effects; as effects) { <av-support-output [data]="{ current: effects, cycle: [] }" [historical]="true" /> }
              @if (!list.findings.length) { <p class="soft">{{ x.noFindings }}</p> }
              <ol>
                @for (row of list.findings.slice(0, visibleHistory()); track $index) {
                  @let f = row.finding;
                  <li>
                    <div class="what">
                      <b>B{{ f.n }} · {{ pointRef(f.point) }}</b> · {{ date(row.at) }} ·
                      {{ row.removed ? (row.kind === "withdraw" ? x.withdrawn : x.replaced) : row.kind === "late" ? x.late : label(f.v) }}
                      @if (row.kind === "legacy") { <div>{{ x.legacyFinding }}</div> }
                      <div class="small">{{ f.from ? x.comment : x.answer }} {{ f.group ?? "" }} · {{ date(f.answerAt) }}</div>
                      <div>{{ f.text }}</div>
                      <av-finding-detail [detail]="f.detail" />
                      @if (row.challenge; as attempt) { <av-challenge [attempt]="attempt" /> }
                      @if (f.reason) { <div>{{ t.cycles.reason }} · {{ f.reason }}</div> }
                      @for (p of f.places; track $index) {
                        <div class="mono small"><av-path [path]="p.path" /> {{ p.lines?.join("–") }} {{ p.quote }}</div>
                        @if (place(p, 'finding'); as note) { <div class="small">{{ note.what }}</div> }
                      }
                    </div>
                  </li>
                }
              </ol>
              @if (list.findings.length > visibleHistory()) {
                <button (click)="visibleHistory.set(visibleHistory() + 40)">{{ t.cycles.more }} · {{ visibleHistory() }}/{{ list.findings.length }}</button>
              }
            }
          }
        }
      </section>
      @if (!h.error && h.states.length) {
        <section class="box">
          @if (summary().cycleReport) {
            <av-cycle-report [summary]="summary()" (choose)="choose.emit($event)" (point)="go.emit({ kind: 'point', id: $event })" />
          }
          @if (summary().cycleReport?.end) { <h3>{{ t.cycles.current }}</h3> }
          <av-cycles [summary]="summary()" [saving]="saving()" (action)="cycle.emit($event)"
            (point)="go.emit({ kind: 'point', id: $event })" (open)="open.emit($event)" />
        </section>
        <section class="box">
          <av-comparison [history]="h" (point)="go.emit({ kind: 'point', id: $event })" />
        </section>
      }
    }

    <section class="box">
      <h2>{{ x.steps }}</h2>
      <ul>
        @for (st of stepRows(); track st.key) {
          <li class="step" [class]="st.state">
            <span class="tick" aria-hidden="true">{{ st.state === "done" ? "✓" : st.state === "skipped" ? "–" : st.state === "stale" ? "!" : "○" }}</span>
            <span class="what"><b>{{ st.label }}</b>{{ st.mark }} <span class="soft">{{ st.note }}</span></span>
            <button (click)="go.emit({ kind: 'step', key: st.key })">{{ x.view }}</button>
          </li>
        }
      </ul>
    </section>

    <section class="box">
      <h2>{{ x.staleTitle }}</h2>
      @if (stale().length === 0) { <p class="soft">{{ x.staleNone }}</p> }
      <ul>
        @for (l of stale(); track $index) {
          <li><span class="what">{{ l.text }}</span>@if (l.go; as g) { <button (click)="go.emit(g)">{{ l.label }}</button> }</li>
        }
      </ul>
    </section>

    <section class="box">
      <h2>{{ x.lackTitle }}</h2>
      @if (lacking(); as list) {
        @if (list.length === 0) { <p class="soft">{{ x.lackNone }}</p> }
        <ul>
          @for (l of list; track $index) {
            <li>
              <span class="what">
                @if (l.id) { <span class="id">{{ targetName(l.id) }}</span>@if (l.must) { <span class="tag">{{ x.must }}</span> } <span class="q">{{ l.question }}</span><br /> }
                {{ l.text }}
              </span>
              @if (l.go; as g) { <button (click)="go.emit(g)">{{ l.label }}</button> }
            </li>
          }
        </ul>
      } @else {
        <p class="soft">{{ x.lackBefore }}</p>
      }
    </section>

    <section class="box">
      <h2>{{ x.offersTitle }}</h2>
      @if (offered().length === 0) { <p class="soft">{{ x.offersNone }}</p> }
      <ul>
        @for (l of offered(); track $index) {
          <li><span class="what">{{ l.text }}</span>@if (l.go; as g) { <button (click)="go.emit(g)">{{ l.label }}</button> }</li>
        }
      </ul>
    </section>
  `,
})
export class StatusComponent {
  readonly pointName = pointName;
  readonly pointRef = pointRef;
  readonly targetName = targetName;
  readonly choose = output<string>();
  readonly summary = input.required<Summary>();
  /** How many files are offered for a closer look; 0 without an overview. */
  readonly proposals = input(0);
  readonly saving = input(false);
  readonly cycle = output<import("./api.js").CycleAction>();
  readonly saveState = output<string>();
  readonly draft = signal("");
  readonly visibleHistory = signal(40);
  readonly timeline = signal<FindingHistory | null>(null);
  readonly problem = signal("");
  readonly date = dateText;
  readonly label = findingLabel;
  readonly place = placeSays;
  readonly decision = decisionLabel;
  private sequence = 0;

  save(name: string): void {
    if (name.trim() && !this.saving()) this.saveState.emit(name.trim());
  }

  close(): void {
    ++this.sequence;
    this.timeline.set(null);
    this.visibleHistory.set(40);
    this.problem.set("");
  }

  async load(id: string, revision: number): Promise<void> {
    this.close();
    const sequence = this.sequence;
    const project = this.summary().history?.project;
    try {
      const result = await readReview("/api/history", id ? new URLSearchParams({ state: id }) : undefined);
      if (sequence !== this.sequence || project !== this.summary().history?.project) return;
      if (result.project === project && result.revision === revision) this.timeline.set(result);
      else this.problem.set(this.t.status.historyChanged);
    } catch (e) {
      if (sequence === this.sequence && project === this.summary().history?.project) this.problem.set((e as Error).message);
    }
  }

  readonly go = output<Go>();
  readonly open = output<Jump>();
  readonly t = T();

  readonly since = computed(() => sinceOf(this.summary().visit));
  readonly head = computed(() => { const si = this.since(); return si ? sinceHead(si) : ""; });
  readonly stepRows = computed(() => steps(this.summary()));
  readonly stale = computed(() => staleNow(this.summary()));
  readonly lacking = computed(() => stillLacking(this.summary()));
  readonly offered = computed(() => offers(this.summary(), this.proposals()));

  count(kind: "changed" | "added" | "removed"): number {
    return this.summary().visit?.[kind].length ?? 0;
  }
}
