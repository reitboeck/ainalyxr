import { topicName } from "./names.js";
import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { DocumentComponent } from "./document.component.js";
import { LESSONS } from "./handbook-content.js";
import { T, language } from "./i18n/index.js";
import { evidenceHint, type Topic } from "./point-help.js";

@Component({
  selector: "av-lesson",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DocumentComponent],
  styles: `
    :host { display: block; line-height: 1.55; font-size: 13.5px; }
    summary { cursor: pointer; font-weight: 600; padding: 6px 0; color: var(--link); }
    details { background: var(--sel); padding: 4px 12px; margin: 12px 0; border-radius: 6px; }
    h3 { margin: 14px 0 6px; font-size: 15px; }
  `,
  template: `
    @let entry = t.topic[topic()];
    <p>{{ t.draft }}</p>
    <p>{{ t.actual }}</p>
    @if (evidenceHint(topic()); as key) { <p class="evidence">{{ t[key] }}</p> }
    @if ("exercise" in entry) {
      <h3 [attr.data-topic]="topic()">{{ t.example }} · {{ topicName(topic()) }}</h3>
      <p>{{ t.workshop }}</p>
      <p><b>{{ t.variant }}</b> {{ entry.example }}</p>
      <h3>{{ t.project }}</h3>
      <p>{{ entry.action }}</p>
      <p><b>{{ t.check }}</b> {{ entry.check }}</p>
      <p><b>{{ t.ask }}</b> {{ entry.ask }}</p>
      <h3>{{ t.exercise }}</h3>
      <p>{{ entry.exercise }}</p>
      <details class="solution"><summary>{{ t.solution }}</summary><p>{{ entry.solution }}</p></details>
    } @else if (lesson(); as l) {
      <h3 [attr.data-topic]="topic()">{{ t.example }} · {{ topicName(topic()) }}</h3>
      <details><summary>{{ t.assignment }}</summary><av-document [blocks]="l.assignment" /></details>
      <av-document [blocks]="l.example" />
      <details class="solution"><summary>{{ t.solution }}</summary><p>{{ l.solution }}</p></details>
    } @else { <p role="alert">{{ t.unavailable }}</p> }
  `,
})
export class LessonComponent {
  readonly topicName = topicName;
  readonly evidenceHint = evidenceHint;
  readonly t = T().help;
  readonly topic = input.required<Topic>();
  readonly lang = input(language());
  readonly lesson = computed(() => LESSONS[this.lang()].get(this.topic()));
}
