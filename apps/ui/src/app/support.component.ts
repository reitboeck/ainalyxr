import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from "@angular/core";
import { queryReview, type Summary, type QuestionOutput, type SupportDetails } from "./api.js";
import { T } from "./i18n/index.js";
import { materialNames, targetRef } from "./interview.js";
import { dateText } from "./review.js";

/** Only the narrow output contract crosses into the printable component. */
@Component({
  selector: "av-support-output", changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `:host { overflow-wrap: anywhere; } p { white-space: pre-wrap; }`,
  template: `
    @if (data().error) { <p role="alert">{{ data().error }}</p> }
    @for (group of [data().current, data().cycle]; track $index; let past = $last) {
      @if (group.length) {
        <h3>{{ historical() ? x.history : past ? x.past : x.current }}</h3>
        @for (q of group; track $index) {
          <p>@if (!historical()) { {{ q.wording ?? x.hidden }} }
            @for (target of q.targets; track $index) {
              @if (!$first || !historical()) { <br> }{{ x.target[target.kind] }} {{ targetRef(target.id) }} · {{ target.decisive ? x.decisive : x.info }} · {{ x.status[target.status] }}
            }
          </p>
        }
      }
    }
  `,
})
export class SupportOutputComponent {
  readonly x = T().support;
  readonly data = input.required<QuestionOutput>();
  readonly targetRef = targetRef;
  readonly historical = input(false);
}

function request(s: Summary) {
  if (!s.support || !s.history) return null;
  const { project, revision, basis } = s.history;
  return { project, revision, basis };
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

@Component({
  selector: "av-support-sheet", changeDetection: ChangeDetectionStrategy.OnPush, imports: [SupportOutputComponent],
  template: `
    @if (key(); as k) {
      @if (answer(); as result) {
        @if (result.key === k) { <av-support-output [data]="result.data" /> }
      } @else { <p role="status">{{ loading }}</p> }
    }
  `,
})
export class SupportSheetComponent {
  readonly loading = T().support.loading;
  readonly summary = input.required<Summary>();
  readonly key = computed(() => {
    const s = this.summary(), body = request(s);
    return body && { ...body, cycle: s.cycleReport?.cycle.id ?? null };
  }, { equal: same });
  readonly answer = signal<{ key: object; data: QuestionOutput } | null>(null);
  constructor() {
    effect(onCleanup => {
      const key = this.key();
      this.answer.set(null);
      if (!key) return;
      let active = true;
      onCleanup(() => { active = false; });
      void queryReview("/api/support/output", key).then(data => {
        if (active) this.answer.set({ key, data });
      }, () => {
        if (active) this.answer.set({ key, data: { error: T().cycles.changed, current: [], cycle: [] } });
      });
    });
  }
}

@Component({
  selector: "av-support-history", changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `ol { max-height: 28rem; overflow: auto; } li { margin: 10px 0; overflow-wrap: anywhere; white-space: pre-wrap; }`,
  template: `
    @if (summary().support; as s) {
      <h2>{{ x.title }}</h2>
      <p>{{ x.count(s.statements, s.questions, s.open, s.targets, s.decisive) }}<br>{{ x.other(s.restrictions, s.tests, s.results) }}</p>
      <p>{{ x.hint }}</p>
      @if (opened() && opened() === key()) {
        <button (click)="close()">{{ x.hide }}</button>
        @if (failed()) { <p role="alert">{{ changed }}</p> }
        @else if (details(); as d) {
          <ol>
            @for (row of d.records.slice(0, visible()); track row.revision) {
              @let c = row.change;
              <li><b>{{ x.kind[c.kind] }}</b> · {{ date(row.at) }} · #{{ row.revision }}
                @if ('version' in c) { · {{ c.id }} v{{ c.version }} }
                @else { · {{ c.question.id }} v{{ c.question.version }} }
                @switch (c.kind) {
                  @case ("statement") { <div>{{ c.subject }} · {{ x.certainty[c.certainty] }} · {{ c.origin }}</div>{{ c.text }} }
                  @case ("question") {
                    <div>{{ c.text }}</div><div>{{ x.occasion }} · {{ c.occasion }}</div>
                    <div>{{ x.expertise }} · {{ c.expertise }}</div><div>{{ x.expected }} · {{ c.expected }}</div>
                    @for (t of c.targets; track t.key) { <div>{{ x.target[t.kind] }} {{ targetRef(t.id) }} · {{ t.key }} · {{ t.decisive ? x.decisive : x.info }}</div> }
                  }
                  @case ("release") { <div>{{ c.wording ?? x.withdrawn }}</div> }
                  @case ("confirmation") { <div>{{ c.target }} · {{ x.basis }} · {{ c.basis }}</div> }
                  @case ("clarification") {
                    <div>{{ c.target }} · {{ x.status[c.status] }}</div><div>{{ x.reason }} · {{ c.reason }}</div>
                    @if (c.source) { <div>{{ x.source }} · {{ c.source }}</div> }
                    @if (c.basis) { <div>{{ x.basis }} · {{ c.basis }}</div> }
                    @if (c.scope; as scope) {
                      <div>{{ i.basis[scope.mode] }} {{ scope.files.join(", ") }} · {{ scope.statements.join(", ") }}</div>
                    }
                    @if (c.proof) { <div>{{ x.proof }} · {{ c.proof.id }} v{{ c.proof.version }}</div> }
                  }
                  @case ("restriction") {
                    <div>{{ x.state[c.state] }} · {{ c.recipient?.provider ?? x.all }} {{ c.recipient?.access }} · {{ materialNames(c.materials) }}</div>
                    <div>{{ x.reason }} · {{ c.reason }}</div>
                  }
                  @case ("test") { <div>{{ x.basis }} · {{ c.basis }}</div> }
                  @case ("result") {
                    <div>{{ c.test.id }} v{{ c.test.version }} · {{ targetRef(c.target) }} · {{ x.outcome[c.outcome] }} · {{ c.sufficient ? x.sufficient : x.insufficient }}</div>
                    <div>{{ x.basis }} · {{ c.basis }}</div>
                  }
                }
              </li>
            }
          </ol>
          @if (d.records.length > visible()) {
            <button (click)="visible.set(visible() + 40)">{{ more }} · {{ visible() }}/{{ d.records.length }}</button>
          }
        } @else { <p role="status">{{ x.loading }}</p> }
      } @else { <button (click)="load()">{{ x.show }}</button> }
    }
  `,
})
export class SupportHistoryComponent {
  readonly targetRef = targetRef;
  readonly x = T().support;
  readonly changed = T().cycles.changed;
  readonly materialNames = materialNames;
  readonly i = T().interview;
  readonly date = dateText;
  readonly more = T().cycles.more;
  readonly visible = signal(40);
  readonly summary = input.required<Summary>();
  readonly key = computed(() => request(this.summary()), { equal: same });
  readonly opened = signal<object | null>(null);
  readonly details = signal<SupportDetails | null>(null);
  readonly failed = signal(false);
  private generation = 0;
  close() {
    this.generation++;
    this.visible.set(40);
    this.opened.set(null);
    this.details.set(null);
    this.failed.set(false);
  }
  async load() {
    this.close();
    const key = this.key(), generation = this.generation;
    if (!key) return;
    this.opened.set(key);
    try {
      const data = await queryReview("/api/support/details", key);
      if (generation === this.generation && key === this.key()) this.details.set(data);
    } catch {
      if (generation === this.generation) this.failed.set(true);
    }
  }
}
