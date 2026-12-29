import { topicName, pointName, groupName, planQuestion } from "./names.js";
import { StepHelpComponent, type Step } from "./step-help.component.js";
import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output, signal } from "@angular/core";
import { DocumentComponent } from "./document.component.js";
import { LessonComponent } from "./lesson.component.js";
import { TOPICS, topicOf, type Topic } from "./point-help.js";
import { HANDBOOK } from "./handbook-content.js";
import { T, type Lang } from "./i18n/index.js";
import { contents, parse, plain } from "./markdown.js";
import type { ReviewView, Classification } from "./api.js";

@Component({
  selector: "av-handbook",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepHelpComponent, DocumentComponent, LessonComponent],
  styles: `
    :host { display: grid; grid-template-columns: minmax(180px, 240px) minmax(0, 1fr); gap: 20px; min-height: 0; height: 100%; }
    nav { overflow: auto; border-right: 1px solid var(--line); padding-right: 12px; font-size: 12.5px; }
    nav details { margin: 4px 0; }
    nav summary { padding: 4px 0; font-weight: 550; }
    nav label { display: grid; gap: 5px; margin-bottom: 12px; }
    nav input { min-width: 0; width: 100%; box-sizing: border-box; }
    nav h3 { margin: 0 0 6px; font-size: 11px; letter-spacing: .09em; text-transform: uppercase; color: var(--soft); }
    nav a { display: block; padding: 2px 0; color: var(--link); cursor: pointer; }
    nav a.sub { padding-left: 12px; color: var(--soft); }
    nav a:hover { text-decoration: underline; }
    .doc { overflow: auto; padding-right: 8px; font-size: 13.5px; line-height: 1.55; max-width: 820px; }
    nav button { display: block; text-align: left; width: 100%; padding: 5px; font-size: inherit; margin-bottom: 4px; }
    nav button[aria-pressed=true] { background: var(--sel); border-color: var(--accent-rule); }
    nav h3 + button, nav button + h3 { margin-top: 12px; }
    summary { cursor: pointer; color: var(--link); }
    .top { margin-top: 24px; }
    @media (max-width: 700px) {
      :host { grid-template-columns: minmax(0, 1fr); grid-template-rows: 24% minmax(0, 1fr); gap: 8px; }
      nav { border: 0; border-bottom: 1px solid var(--line); }
    }
  `,
  template: `
    <nav [attr.aria-label]="t.contents">
      <label>{{ help.search }}<input type="search" #query (input)="filter.set(query.value)" /></label>
      @if (!topics().length && !steps().length && !toc().length) { <p role="status">{{ help.noMatch }}</p> }
      @if (steps().length) {
        <details [open]="!!filter().trim()" class="steps">
          <summary>{{ help.workflow }}</summary>
          @for (id of steps(); track id) {
            <button [attr.data-step]="id" [attr.aria-pressed]="step() === id" (click)="showStep(id, $event)">
              {{ help.steps[id].name }}
            </button>
          }
        </details>
      }
      @if (topics().length) { <h3>{{ help.topics }}</h3> }
      @for (group of groups(); track group.key) {
        <details [open]="!!filter().trim()" [attr.data-group]="group.key">
          <summary>{{ group.name }}</summary>
          @for (id of group.items; track id) {
            <button [attr.data-topic]="id" [attr.aria-pressed]="topic() === id" (click)="show(id, $event)">{{ topicName(id) }}</button>
          }
        </details>
      }
      @if (toc().length) { <h3>{{ t.contents }}</h3> }
      @for (c of toc(); track c.id) {
        <a [class.sub]="c.level === 3" [href]="'#hb-' + c.id" (click)="$event.preventDefault(); go(c.id)">{{ c.text }}</a>
      }
    </nav>
    <div class="doc" [hidden]="!!topic() || !!step()" #doc>
      <av-document [blocks]="blocks()" [anchors]="true" (go)="go($event)" />
      <button class="top" (click)="doc.scrollTo({ top: 0 })">{{ t.top }}</button>
    </div>
    @for (id of selectedStep(); track id) {
      <div class="doc lesson" tabindex="-1">
        <button (click)="back()">{{ help.book }}</button>
        <h2>{{ help.steps[id].name }}</h2>
        <av-step-help [step]="id" [expanded]="true" />
      </div>
    }
    @for (id of selected(); track id) {
      <div class="doc lesson" tabindex="-1">
        <button (click)="back()">{{ help.book }}</button>
        <h2>{{ topicName(id) }}</h2>
        <p>{{ help.topic[id].short }}</p>
        <p>{{ term }} · {{ groupTerm(id) }}</p>
        @if (matchesInPlan().length) {
          <b>{{ help.match }}</b>
          @for (point of matchesInPlan(); track point.id) {
            @if (current() === point.id) {
              <button (click)="navigate.emit(point.id)">{{ help.atPoint }}</button>
            } @else {
              <details class="leave">
                <summary>{{ help.atPoint }} · {{ pointName(point.id) }}</summary>
                <p>{{ point.question }}</p>
                <p>{{ help.leave }}</p>
                <button (click)="navigate.emit(point.id)">{{ help.atPoint }} · {{ pointName(point.id) }}</button>
              </details>
            }
          }
        } @else if (classification()) {
          @if (review()) { <p>{{ help.absent }}</p> }
          @if (condition(); as c) { <p>{{ c.when }} {{ c.whenHint }}</p> }
          @if (id !== "GD") {
            <details class="leave">
              <summary>{{ help.classify }}</summary><p>{{ help.leave }}</p>
              <button (click)="navigate.emit(null)">{{ help.classify }}</button>
            </details>
          } @else { <p>{{ help.guidance }}</p> }
        } @else { <p>{{ help.prepare }}</p> }
        <av-lesson [topic]="id" [lang]="lang()" />
      </div>
    }
  `,
})
export class HandbookComponent {
  readonly topicName = topicName;
  readonly pointName = pointName;
  readonly groupName = groupName;
  readonly planQuestion = planQuestion;
  readonly help = T().help;
  readonly filter = signal("");
  readonly terms = computed(() => this.filter().toLowerCase().trim().split(/\s+/));
  private matches(text: string) {
    return this.terms().every(term => text.toLowerCase().includes(term));
  }
  readonly topics = computed(() => TOPICS.filter(id => {
    const entry = this.help.topic[id];
    const label = this.filter().trim().toUpperCase();
    return topicOf(label) === id || this.matches([id, this.group(id), groupName(id.slice(0, 2)), topicName(id), entry.name, entry.short, entry.action, entry.check,
      ...("exercise" in entry ? [entry.example, entry.ask, entry.exercise] : [])].join(" "));
  }));
  readonly term = T().names.term;
  groupTerm(id: string) { return this.group(id); }
  private group(id: string) {
    const groups = T().review.groups;
    return groups[id.slice(0, 2) as keyof typeof groups];
  }
  readonly groups = computed(() => {
    const groups = new Map<string, Topic[]>();
    for (const id of this.topics()) {
      const key = id.slice(0, 2);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(id);
    }
    return [...groups].map(([key, items]) => ({ key, items, name: groupName(key) }));
  });
  readonly step = signal<Step | null>(null);
  readonly selectedStep = computed(() => { const id = this.step(); return id ? [id] : []; });
  prefix(id: Step) { return /^S\d+$/.test(id) ? id + " · " : ""; }
  readonly steps = computed(() => (Object.keys(this.help.steps) as Step[]).filter(id => {
    const { name, short, action, check, example, ask, exercise } = this.help.steps[id];
    return this.matches([this.prefix(id), planQuestion(id, name), name, short, action, check, example, ask, exercise].join(" "));
  }));
  readonly topic = signal<Topic | null>(null);
  readonly selected = computed(() => { const id = this.topic(); return id ? [id] : []; });
  readonly review = input<ReviewView | null>(null);
  readonly current = input<string | null>(null);
  readonly classification = input<Classification | null>(null);
  readonly condition = computed(() => this.classification()?.points.find(p => p.id === this.topic()));
  readonly matchesInPlan = computed(() => this.review()?.points.filter(p => topicOf(p.id) === this.topic()) ?? []);
  readonly navigate = output<string | null>();
  private trigger?: HTMLElement;
  readonly lang = input.required<Lang>();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly t = T().shell.handbook;
  // The line "English | Deutsch" switches files on GitHub; in the app the language switch does that.
  readonly blocks = computed(() => parse(HANDBOOK[this.lang()]).filter((b) => !(b.kind === "para" && plain(b.inlines) === "English | Deutsch")));
  readonly toc = computed(() => contents(this.blocks()).filter(c => this.matches(c.text)));

  showStep(id: Step, event: Event): void {
    this.step.set(id);
    this.show(null, event);
  }

  show(id: Topic | null, event: Event): void {
    if (id) this.step.set(null);
    this.trigger = event.currentTarget as HTMLElement;
    this.topic.set(id);
    requestAnimationFrame(() => this.host.nativeElement.querySelector<HTMLElement>(".lesson")?.focus());
  }

  back(): void {
    this.topic.set(null);
    this.step.set(null);
    // Restore after the reading pane has left the DOM, even if the search
    // removed the original button or its group was collapsed manually.
    requestAnimationFrame(() => {
      if (this.topic() || this.step()) return;
      if (this.trigger?.isConnected) {
        const group = this.trigger.closest("details");
        if (group) group.open = true;
        this.trigger.focus();
      } else this.host.nativeElement.querySelector<HTMLInputElement>("nav input")?.focus();
    });
  }

  go(id: string): void {
    this.topic.set(null);
    this.step.set(null);
    requestAnimationFrame(() => {
      const el = this.host.nativeElement.querySelector<HTMLElement>(`[id="hb-${CSS.escape(id)}"]`);
      if (el) {
        el.tabIndex = -1;
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: "start" });
      }
    });
  }
}
