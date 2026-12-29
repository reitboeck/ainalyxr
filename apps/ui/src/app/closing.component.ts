import { InlineActionDirective } from "./inline-action.directive.js";
import { VerdictDrafts, options, subjectLabel, type Subject, type Choice } from "./verdict-help.js";
import { closingCheck } from "./closing-check.js";
import { VerdictHelpComponent } from "./verdict-help.component.js";
import { StepHelpComponent } from "./step-help.component.js";
import { TestStatusComponent } from "./test-status.component.js";
import { targetName } from "./interview.js";
import { SupportSheetComponent } from "./support.component.js";
import { CycleReportComponent } from "./cycle-report.component.js";
import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal, viewChild } from "@angular/core";
import type { Classification, ReviewChange, ReviewView, Summary } from "./api.js";
import { HandoverComponent, type MakeHandover } from "./handover.component.js";
import { T } from "./i18n/index.js";
import { dateText, decisionLabel, guidanceState, roleText, ruleLimits, ruleLines, ruleText, sheetOf, verdictLabel, type GuidanceState } from "./review.js";

/**
 * The closing: the state of the release rule, the user's own decision and the check sheet. ainalyxr
 * shows whether the rule holds and never decides; "darf" is only to be had when it holds, and
 * "darf nicht" always. The decision is bound to the state it was taken on; a change of a file or
 * a verdict marks it stale, and nothing resets it.
 */
@Component({
  selector: "av-closing",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InlineActionDirective, VerdictHelpComponent, StepHelpComponent, TestStatusComponent, SupportSheetComponent, CycleReportComponent, HandoverComponent],
  styles: `
    :host { display: block; padding: 16px 26px 70px; font-size: 13.5px; }
    @media print { .detached { display:none !important } }
    .detached { overflow-wrap:anywhere; max-width:76ch }
    .detached p { white-space:pre-wrap }
    .check { margin:12px 0; max-width:96ch; overflow-wrap:anywhere }
    .check summary { cursor:pointer; font-weight:600 }
    .check li { margin:5px 0 } .check button { margin:0 6px 2px 0 }
    .wrap { max-width: 1040px; }
    h1 { font-size: 19px; margin: 0 0 6px; }
    h2 { font-size: 15px; margin: 24px 0 6px; display: flex; gap: 12px; align-items: baseline; flex-wrap: wrap; }
    p { margin: 0 0 8px; max-width: 96ch; }
    a { color: var(--link); cursor: pointer; } a:hover { text-decoration: underline; }
    .soft { color: var(--soft); } .small { font-size: 12.5px; } .mono { font-family: var(--mono); font-size: 12px; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); border-radius: 0 8px 8px 0; padding: 8px 12px; margin: 10px 0; max-width: 96ch; }
    .ok { background: var(--fact); border-left: 3px solid var(--fact-rule); border-radius: 0 8px 8px 0; padding: 8px 12px; margin: 10px 0; max-width: 96ch; }
    .rule { font-weight: 700; font-size: 15px; margin-bottom: 3px; }
    .you { background: var(--panel); border: 1px solid var(--ink); border-radius: 9px; padding: 10px 14px; margin: 10px 0; max-width: 96ch; }
    .past { font-size: 12.5px; color: var(--soft); margin-top: 5px; }
    .past.look { color: var(--look-edge); }
    .decide { display: flex; gap: 8px; flex-wrap: wrap; margin: 8px 0; }
    .decide button { padding: 4px 16px; }
    button[aria-pressed="true"] { border-color: var(--accent-rule); background: var(--sel); color: var(--ink); font-weight: 600; }
    textarea { display: block; width: 100%; max-width: 96ch; font: inherit; font-size: 13px; padding: 6px 9px; border-radius: 7px; border: 1px solid var(--line); background: var(--panel); color: var(--ink); resize: vertical; }
    ol.sheet { padding-left: 20px; max-width: 96ch; }
    ol.sheet > li { margin: 8px 0; }
    ol.sheet ul { margin: 3px 0 0; padding-left: 18px; font-size: 12.5px; }
    ol.sheet ul li { margin: 2px 0; overflow-wrap: anywhere; }
  `,
  template: `
    <div class="wrap">
      <h1>{{ t.closing.title }}</h1>
      <av-step-help step="close" />
      @if (summary().cycle) { <p class="past">{{ cycleNotice }}</p> }
      @let r = view().rule;
      @let d = view().decision;
      <div [class]="r.holds ? 'ok' : 'warn'">
        <div class="rule">{{ r.holds ? t.closing.holds : t.closing.notHolds }}</div>
        @if (r.holds) {
          {{ t.closing.holdsText }} @if (!d) { <b>{{ names.pending }}</b> }
        } @else {
          @if (waiting().length) { {{ t.closing.waiting }} @for (id of waiting(); track id) {<a avAction class="mono" (click)="point.emit(id)">{{ targetName(id) }}</a>@if (!$last) {<span>, </span>}}. }
          @if (r.stale.length) { {{ t.closing.staleLead }} @for (id of r.stale; track id) {<a avAction class="mono" (click)="point.emit(id)">{{ targetName(id) }}</a>@if (!$last) {<span>, </span>}}{{ t.closing.staleTail }} }
          @if (pointBlocked()) { {{ t.closing.riskHint }} }
        }
        <div class="past">{{ t.closing.mustCounts(r.must, lines().counts) }}</div>
      </div>
      @if (deviations().length) {
        <div class="warn small">{{ t.newDeviation }}
          @for (id of deviations(); track id) { <a avAction class="mono" (click)="point.emit(id)">{{ targetName(id) }}</a>@if (!$last) {<span>, </span>} }
        </div>
      }
      @if (r.roles === "nicht belegt") { <p class="warn small">{{ t.closing.rolesHigh }}</p> }

      @if (detached().length) {
        <details class="detached">
          <summary>{{ help.detached }} ({{ detached().length }})</summary>
          @for (d of detached(); track d) {
            <b>{{ subjectLabel(d.subject) }} · {{ optionLabel(d.subject, d.choice) }} · {{ help.previous(d.basis.revision) }}</b>
            @if (d.notes) { <p>{{ help.notes }} · {{ d.notes }}</p> }
            @if (d.reason) { <p>{{ help.reason }} · {{ d.reason }}</p> }
            <button type="button" (click)="book.discard(d)">{{ help.discard }}</button>
          }
        </details>
      }
      <details class="check">
        <summary>{{ help.check }} · {{ help.now }}</summary>
        @for (group of checks(); track group.kind) {
          <h3>{{ group.title }} ({{ group.rows.length }})</h3>
          <ul>
            @for (row of group.rows; track $index) {
              <li>
                @for (link of row.links; track $index) {
                  <button type="button" (click)="follow(link.kind, link.id)">{{ link.label }}</button>
                }
                {{ row.text }}
              </li>
            } @empty { <li class="soft">{{ help.none }}</li> }
          </ul>
        }
      </details>
      <h2>{{ t.closing.yourDecision }}</h2>
      @if (d) {
        <div class="you"><b>{{ decision(d.v) }}</b> · {{ dateText(d.at) }} · {{ t.closing.state(d.state) }} · {{ role() }}
          <div class="past">{{ t.closing.reason(d.reason) }}</div>
          <div class="past">{{ t.closing.ruleWas(d.ruleHeld) }}</div>
          @if (d.stale.length) {
            <div class="past look">{{ t.closing.decisionStale(d.stale.join("; "), d.state) }}</div>
          }
          <div class="decide"><button (click)="alter.emit({ decide: { v: null } })">{{ t.closing.withdraw }}</button></div>
        </div>
      } @else {
        <p>{{ t.closing.asked(view().state) }}</p>
        <div class="decide">
          <button [attr.aria-pressed]="picked() === 'darf'" [disabled]="!r.holds" [title]="r.holds ? '' : t.closing.onlyWhenHolds" (click)="picked.set('darf')">{{ t.closing.may }}</button>
          <button [attr.aria-pressed]="picked() === 'darfnicht'" (click)="picked.set('darfnicht')">{{ t.closing.mayNot }}</button>
          <button [attr.aria-pressed]="picked() === null" (click)="picked.set(null)">{{ t.closing.undecided }}</button>
        </div>
        @if (!r.holds) { <p class="soft small">{{ t.closing.mayHint }}</p> }
        @if (picked(); as v) {
          <textarea rows="3" maxlength="1000" [value]="reason()" (input)="reason.set(val($event))" [placeholder]="t.closing.reasonPlaceholder" [attr.aria-label]="t.closing.reasonLabel"></textarea>
          <div class="decide"><button class="primary" [disabled]="reason().trim() === '' || (v === 'darf' && !r.holds)" (click)="decide(v)">{{ t.closing.record(decision(v)) }}</button></div>
        }
      }

      <av-verdict-help [view]="view()" [summary]="summary()" [subject]="{kind:'decision', id:summary().cycle?.active.id ?? ''}" />
      <h2>{{ t.closing.sheet }} <button (click)="report.emit()">{{ t.closing.report }}</button></h2>
      <av-support-sheet [summary]="summary()" />
      <av-step-help step="report" />
      @if (summary().cycleReport) { <b>{{ current }}</b> }
      @for (p of view().points; track p.id) {
        @if (p.tests; as status) { <av-test-status [point]="p.id" [status]="status" /> }
      }
      <ol class="sheet">
        @for (part of sheet(); track part.title) {
          <li><b>{{ part.title }}</b><ul>@for (l of part.lines; track $index) { <li>{{ l }}</li> }</ul></li>
        }
      </ol>
      <p class="soft small">{{ ruleText }} {{ ruleLimits() }}</p>

      <av-cycle-report [summary]="summary()" (choose)="choose.emit($event)" (point)="point.emit($event)" />

      <h2>{{ t.handover.title }}</h2>
      <av-handover [findings]="view().findings" [make]="handover()" />
    </div>
  `,
})
export class ClosingComponent {
  readonly names = T().names;
  readonly view = input.required<ReviewView>();
  readonly current = T().cycles.current;
  readonly cycleNotice = T().cycles.active;
  readonly choose = output<string>();
  readonly summary = input.required<Summary>();
  readonly classification = input.required<Classification>();
  readonly alter = output<ReviewChange>();
  readonly targetName = targetName;
  readonly point = output<string>();
  readonly report = output<void>();
  /** Builds the text for the agent; given by the app, which talks to the service. */
  readonly handover = input.required<MakeHandover>();

  readonly t = T().review;
  readonly help = T().verdictHelp;
  readonly book = inject(VerdictDrafts);
  readonly subjectLabel = subjectLabel;
  readonly optionLabel = (subject: Subject, choice: Choice) => options(subject).find(o => o.v === choice)?.label;
  readonly detached = computed(() => this.book.detached(this.summary().history?.project ?? "", this.view(), this.summary().cycle?.active.id ?? ""));
  readonly questions = output<string>();
  readonly scope = output<void>();
  readonly support = viewChild(SupportSheetComponent);
  readonly checks = computed(() => {
    const sheet = this.support(), answer = sheet?.answer();
    const current = answer && answer.key === sheet?.key() && !answer.data.error ? answer.data.current : undefined;
    return closingCheck(this.view(), this.summary(), current);
  });
  follow(kind: "point" | "question" | "scope", id: string) {
    if (kind === "question") this.questions.emit(id);
    else if (kind === "scope") this.scope.emit();
    else this.point.emit(id);
  }
  readonly picked = signal<"darf" | "darfnicht" | null>(null);
  readonly reason = signal("");
  readonly dateText = dateText;
  readonly decision = decisionLabel;
  readonly ruleText = ruleText();
  readonly ruleLimits = computed(() => ruleLimits(guidanceState(this.summary().split)));
  readonly lines = computed(() => ruleLines(this.view()));
  readonly deviations = computed(() => this.view().points.filter((p) => p.newDeviation).map((p) => p.id));
  /** Mandatory points that block the rule for another reason than a stale verdict; the stale ones are named apart. */
  readonly pointBlocked = computed(() => this.view().points.some(p => this.view().rule.blocking.includes(p.id)));
  readonly waiting = computed(() => { const r = this.view().rule; return r.blocking.filter((id) => !r.stale.includes(id)); });
  readonly role = computed(() => roleText(this.view().need));
  readonly sheet = computed(() => sheetOf(this.view(), this.summary(), this.classification()));

  decide(v: "darf" | "darfnicht"): void {
    const reason = this.reason().trim();
    if (reason === "") return;
    this.alter.emit({ decide: { v, reason } });
    this.picked.set(null);
    this.reason.set("");
  }
  val(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
  }
}

/** The side window beside the check points: the state of the release rule and what blocks it. */
@Component({
  imports: [InlineActionDirective],
  selector: "av-rule",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: block; padding: 10px 12px 30px; font-size: 13px; }
    .big { font-size: 20px; font-weight: 700; line-height: 1.2; }
    p { margin: 6px 0 0; }
    .soft { color: var(--soft); } .small { font-size: 12.5px; }
    a { color: var(--link); cursor: pointer; font-family: var(--mono); font-size: 12px; } a:hover { text-decoration: underline; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); border-radius: 0 8px 8px 0; padding: 5px 10px; margin-top: 8px; }
    h4 { margin: 14px 0 4px; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--soft); }
    .pt { display: flex; gap: 8px; align-items: baseline; padding: 1px 0; font-size: 12.5px; }
  `,
  template: `
    @let r = view().rule;
    <div class="big">{{ lines().head }}</div>
    <p class="small">{{ ruleText }}</p>
    @if (r.stale.length) { <div class="warn small">{{ t.side.staleVerdicts }} @for (id of r.stale; track id) {<a avAction (click)="point.emit(id)">{{ targetName(id) }}</a>@if (!$last) {<span>, </span>}}{{ t.side.staleVerdictsTail }}</div> }
    @if (view().decision?.stale?.length) { <div class="warn small">{{ t.side.decisionStale(view().decision!.stale.join("; ")) }}</div> }
    <h4>{{ t.side.must(r.must) }}</h4>
    <div class="small">{{ lines().counts }}</div>
    @if (r.blocking.length) {
      <h4>{{ t.side.waiting }}</h4>
      @for (id of r.blocking; track id) { <div class="pt"><a avAction (click)="point.emit(id)">{{ targetName(id) }}</a> <span class="soft">{{ verdictOf(id) }}</span></div> }
    }
    <h4>{{ t.side.decision }}</h4>
    <div class="small">{{ view().decision ? decision(view().decision!.v) + (view().decision!.stale.length ? t.side.decisionStaleMark : "") : t.side.undecided }}</div>
    <h4>{{ t.side.notCovered }}</h4>
    <p class="soft small">{{ ruleLimits() }} @if (r.roles === "nicht belegt") { {{ t.side.rolesHigh }} }</p>
  `,
})
export class RuleComponent {
  readonly names = T().names;
  readonly view = input.required<ReviewView>();
  /** Whether the guidance is split and accepted; it changes what the rule does not cover. */
  readonly guidance = input<GuidanceState>("keine");
  readonly targetName = targetName;
  readonly point = output<string>();
  readonly t = T().review;
  readonly lines = computed(() => ruleLines(this.view()));
  readonly ruleText = ruleText();
  readonly ruleLimits = computed(() => ruleLimits(this.guidance()));
  readonly decision = decisionLabel;
  verdictOf(id: string): string {
    const p = this.view().points.find((x) => x.id === id);
    return p ? verdictLabel(p.verdict) + (p.stale.length ? this.t.side.verdictStale : "") : T().interview.settings;
  }
}
