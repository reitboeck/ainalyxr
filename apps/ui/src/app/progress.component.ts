import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import type { Job } from "./api.js";
import { T } from "./i18n/index.js";
import { jobLabel } from "./notices.js";
import { detailText, duration, silenceText, stepText } from "./progress.js";

/** One line per running call, visible whatever tab is open; each can be cancelled. */
@Component({
  selector: "av-progress",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (job of jobs(); track job.id) {
      <div class="job">
        <div class="bar" aria-hidden="true"><i></i></div>
        <div class="line">
          <b>{{ label(job) }}</b>
          <span role="status">{{ step(job) }}</span>
          <span class="soft">{{ detail(job) }}</span>
          @if (silence(job); as text) { <span class="quiet">{{ text }}</span> }
          <span class="time" [attr.aria-label]="t.progress.elapsed">{{ time(job) }}</span>
          @if (!job.cancelling && job.progress?.phase !== "pruefen") {
            @if (asked() === job.id) {
              <span class="ask">{{ t.progress.askCancel }}
                <button class="yes" (click)="confirm([job.id])">{{ t.progress.yesCancel }}</button>
                <button (click)="asked.set(null)">{{ t.progress.keepRunning }}</button></span>
            } @else { <button [attr.aria-label]="t.progress.cancelLabel(label(job))" (click)="asked.set(job.id)">{{ t.progress.cancel }}</button> }
          }
        </div>
      </div>
    }
    @if (open().length > 1) {
      <div class="all">
        @if (asked() === "all") {
          <span class="ask">{{ t.progress.askCancelAll(open().length) }}
            <button class="yes" (click)="confirm(open())">{{ t.progress.yesCancelAll }}</button>
            <button (click)="asked.set(null)">{{ t.progress.keepRunning }}</button></span>
        } @else { <button (click)="asked.set('all')">{{ t.progress.cancelAll(open().length) }}</button> }
      </div>
    }
  `,
  styleUrl: "./progress.component.css",
})
export class ProgressComponent {
  readonly t = T();
  readonly jobs = input.required<Job[]>();
  readonly now = input.required<number>();
  readonly cancel = output<string[]>();

  /** A click may hit the wrong line, and what is lost cannot be brought back. */
  readonly asked = signal<string | null>(null);
  readonly open = computed(() => this.jobs().filter((j) => !j.cancelling && j.progress?.phase !== "pruefen").map((j) => j.id));

  confirm(ids: string[]): void {
    this.asked.set(null);
    this.cancel.emit(ids);
  }

  readonly label = jobLabel;
  readonly step = stepText;
  readonly detail = detailText;
  silence(job: Job): string { return silenceText(job, this.now()); }
  time(job: Job): string { return duration(job.startedAt, this.now()); }
}
