import { InlineActionDirective } from "./inline-action.directive.js";
import { StepHelpComponent } from "./step-help.component.js";
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import { PlanExclusionsComponent } from "./plan-exclusions.component.js";
import { PathComponent } from "./path.component.js";
import { dirLabel, partName, tokens, type HeldRunView, type Summary } from "./api.js";
import { answerLangText, providerNames, releasedText } from "./choice.js";
import { heldRunLines } from "./run-limit.js";
import { T } from "./i18n/index.js";
import type { Proposals } from "./next.js";
import type { Jump } from "./overview.component.js";

/**
 * The start page: what was read, the plan with its parts, and, once there is an overview,
 * the files offered for a closer look. How the review goes on is said in the bar above
 * the work area and only there; this page keeps what belongs to a single part and repeats.
 */
@Component({
  selector: "av-start",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InlineActionDirective, StepHelpComponent, PlanExclusionsComponent, PathComponent],
  styles: `
    :host { display: block; padding: 18px 28px 60px; }
    .held-run { border-left: 3px solid var(--look-rule); padding: 2px 0 2px 12px; margin: 8px 0; }
    .held-run p { margin: 2px 0; }
    .held-run .soft { color: var(--soft); font-size: 12.5px; }
    .read { color: var(--soft); margin: 0 0 12px; max-width: 86ch; }
    .start { padding: 16px 20px; background: var(--panel); border: 1px solid var(--line); border-radius: 10px; max-width: 86ch; }
    .start.plan { max-width: 1120px; }
    h2 { margin: 0 0 8px; font-size: 17px; } h3 { font-size: 14px; margin: 16px 0 6px; }
    p { margin: 0 0 10px; }
    .soft { color: var(--soft); } .small { font-size: 12.5px; } .mono { font-family: var(--mono); font-size: 12.5px; } .nowrap { white-space: nowrap; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); border-radius: 0 8px 8px 0; padding: 7px 12px; max-width: 86ch; margin-bottom: 12px; }
    table { border-collapse: collapse; width: 100%; font-size: 13.5px; margin-bottom: 8px; }
    th { text-align: left; font-size: 11px; letter-spacing: .07em; text-transform: uppercase; color: var(--soft); padding: 4px 12px 5px 0; }
    td { vertical-align: top; padding: 5px 12px 5px 0; border-top: 1px solid var(--line); }
    tr.off td { color: var(--soft); }
    .num { text-align: right; font-family: var(--mono); font-size: 12.5px; white-space: nowrap; }
    .alt { margin-top: 14px; }
    .hints { margin: 4px 0 8px; padding-left: 18px; font-size: 13.5px; }
    .actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin: 12px 0 0; }
    .tag { padding: 1px 8px; border-radius: 99px; font-size: 11px; font-weight: 650; margin-left: 8px; color: var(--ai-edge); border: 1px solid var(--ai-rule); background: var(--ai); }
    .running { color: var(--accent); font-size: 12.5px; }
    .start + .start { margin-top: 16px; }
    .fact { color: var(--fact-edge); border-color: var(--fact-rule); background: var(--fact); }
    .tag.zu { color: var(--env-edge); border-color: var(--env-rule); background: var(--env); }
    .reason { display: block; } .reason .tag { margin: 0 6px 0 0; }
    a { color: var(--link); cursor: pointer; }
    tr.done td { color: var(--soft); }
  `,
  template: `
    @let s = summary();
    @let x = t.start;
    <av-step-help step="scope" />
    <p class="read">{{ x.read(s.totals.files, s.totals.scoped, s.totals.scopedLines.toLocaleString(t.common.locale)) }}
      @if (s.gaps.length > 0) { {{ x.gaps(s.gaps.length) }} }</p>
    @if (s.threat === null || s.frame.choice === null) { <p class="warn">{{ x.frameFirst }}</p> }

    @if (proposals(); as pr) {
      <div class="start plan">
        <h2>{{ x.proposals }}</h2>
        <p>{{ x.proposalsLead }}</p>
        @if (pr.list.length === 0) {
          <p class="soft">{{ x.noProposal }}</p>
        } @else {
          <p class="soft small">{{ x.order }}</p>
          <table>
            <thead><tr><th>{{ x.file }}</th><th>{{ x.why }}</th><th>{{ x.state }}</th></tr></thead>
            <tbody>
              @for (p of shownProposals(); track p.path) {
                <tr [class.done]="p.explained === 'aktuell'">
                  <td class="mono"><a avAction class="place" (click)="open.emit({ path: p.path, line: p.line })"><av-path [path]="p.path" /></a></td>
                  <td>@for (r of p.reasons; track $index) { <span class="reason"><span class="tag" [class.fact]="r.kind === 'fact'" [class.zu]="r.kind === 'zu'">{{ r.kind === "fact" ? t.shell.tags.fact : r.kind === "zu" ? t.shell.tags.env : t.shell.tags.ai }}</span>{{ r.text }}</span> }</td>
                  <td class="nowrap">{{ p.explained === "aktuell" ? x.commented : p.explained === "veraltet" ? x.commentStale : p.explained === "unbelegt" ? x.unverified : x.notCommented }}</td>
                </tr>
              }
            </tbody>
          </table>
          @if (pr.list.length > shownProposals().length) { <p><button (click)="allProposals.set(true)">{{ x.showAll(pr.list.length) }}</button></p> }
        }
        @if (pr.outOfScope.length > 0) { <p class="soft small">{{ x.outOfScope(some(pr.outOfScope)) }}</p> }
        @if (pr.unknown.length > 0) { <p class="soft small">{{ x.unknown(some(pr.unknown)) }}</p> }
        <p class="soft small">{{ x.effectsOnly }}
          @if (s.frame.environment) { {{ x.threePlaces }} }</p>
      </div>
    }

    @if (!s.plan) {
      @if (!proposals()) {
        <div class="start">
          <h2>{{ x.triage }}</h2>
          <p>{{ x.triageLead }}</p>
          <p class="soft">{{ x.estimate(fmt(s.triage.estimate.inputTokens), fmt(s.triage.estimate.outputTokens)) }}</p>
          @if (s.overview.fit === "fits") {
            <p class="soft">{{ x.withoutTriage(s.totals.scoped, fmt(s.overview.estimate.inputTokens)) }}</p>
          }
          <!-- Started here as well as in the bar (decision 82); the question before the call follows either way. -->
          <p class="actions"><button [disabled]="!canTriage()" (click)="triage.emit()">{{ triageRunning() ? x.triageRunning : x.startTriage }}</button>
            @if (s.threat === null || s.frame.choice === null) { <span class="soft small">{{ x.afterFrame }}</span> }</p>
        </div>
      } @else {
        <div class="start">
          <h2>{{ x.triage }}</h2>
          <p class="soft">{{ x.noTriage }}</p>
          <p class="actions"><button [disabled]="!canTriage()" (click)="triage.emit()">{{ triageRunning() ? x.triageRunning : x.startTriage }}</button></p>
        </div>
      }
    } @else {
      <div class="start plan">
        <h2>{{ x.plan }} <span class="tag">{{ t.shell.tags.ai }}</span></h2>
        @if (s.plan.validity !== "aktuell") {
          <p class="warn">{{ s.plan.validity === "unbelegt" ? x.unverifiedPlan : x.stalePlan }} {{ x.partsUsable }}</p>
        }
        <p>{{ s.plan.project }}</p>
        @if (released(s.plan.run); as text) { <p class="soft small">{{ x.released(text) }}</p> }
        @if (answerLang(s.plan.run); as text) { <p class="soft small">{{ text }}</p> }
        <table>
          <thead><tr><th>{{ x.folder }}</th><th>{{ x.kind }}</th><th>{{ x.send }}</th><th>{{ x.reason }}</th></tr></thead>
          <tbody>
            @for (a of s.plan.areas; track a.path) {
              <tr [class.off]="!a.send"><td class="mono">{{ dirLabel(a.path) }}</td><td>{{ a.kind }}</td><td>{{ a.send ? x.yes : x.no }}</td><td class="soft">{{ a.reason }}</td></tr>
            }
          </tbody>
        </table>
        @if (s.plan.hints.length > 0) { <ul class="hints">@for (h of s.plan.hints; track $index) { <li>{{ h }}</li> }</ul> }
        @if (s.plan.unseen?.length) { <p class="small">{{ x.unseen(s.plan.unseen!.join(" · ")) }}</p> }
        @if (s.plan.omittedBuilds.length) { <p class="small">{{ x.omittedBuilds(s.plan.omittedBuilds.join(" · ")) }}</p> }
        <av-plan-exclusions [items]="s.plan.exclusions" />
        @if (s.plan.deferred) {
          <p class="warn">{{ x.deferred }}
            <button [disabled]="triageRunning()" (click)="applyPlan.emit()">{{ t.shell.next.scopeByPlan }}</button>
          </p>
        }
        <p class="soft small">{{ x.planScope }}</p>

        <h3>{{ x.parts }}</h3>
        <table>
          <thead><tr><th>{{ x.part }}</th><th>{{ x.content }}</th><th class="num">{{ x.files }}</th><th class="num">{{ x.lines }}</th><th class="num">{{ x.inputTokens }}</th><th>{{ x.overview }}</th></tr></thead>
          <tbody>
            @for (p of s.plan.parts; track p.name) {
              <tr>
                <td><b>{{ partName(p.name) }}</b>@if (p.note) { <br /><span class="soft small">{{ p.note }}</span> }</td>
                <td class="soft">{{ p.content }}</td>
                <td class="num">{{ p.files }}</td><td class="num">{{ p.lines.toLocaleString(t.common.locale) }}</td><td class="num">{{ fmt(p.inputTokens) }}</td>
                <td class="nowrap">
                  @if (runningParts().has(p.name)) { <span class="running">{{ x.running }}</span> }
                  @else if (!p.fits) { <span class="soft">{{ x.tooLarge }}</span> }
                  @else if (p.status === "aktuell") { <button (click)="showPart.emit(p.name)">{{ x.view }}</button> }
                  @else {
                    @if (p.status === "unvollständig") { <button (click)="showPart.emit(p.name)">{{ x.incomplete }}</button> }
                    <button [disabled]="s.threat === null || triageRunning()" (click)="parts.emit([p.name])">{{ p.status === "offen" ? x.make : x.renew }}</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
        <p class="actions">
          <button [disabled]="s.threat === null || triageRunning()" (click)="triage.emit()">{{ triageRunning() ? x.triageRunning : x.repeatTriage }}</button>
          @if (s.plan.synthesis.needed && s.overview.from) {
            <button [disabled]="!s.plan.synthesis.ready || synthesisRunning() || triageRunning()" (click)="synthesis.emit()">
              {{ synthesisRunning() ? x.synthesisRunning : x.repeatSynthesis }}</button>
          }
          @if (s.plan.synthesis.needed && !s.plan.synthesis.ready) { <span class="soft small">{{ x.synthesisNeeds }}</span> }
        </p>
        @if (s.runs.held.length > 0 || s.runs.unreadable) {
          <!-- Runs the limit stopped (decision 89): taken up only for the same state, model and prompt. -->
          <h3>{{ t.runs.heldTitle }}</h3>
          @if (s.runs.unreadable) { <p class="warn">{{ t.runs.unreadable }}</p> }
          @for (r of s.runs.held; track r.id) {
            <div class="held-run">
              @for (l of heldLines(r); track $index) { <p [class.soft]="$index > 0">{{ l }}</p> }
              <p class="actions">
                @if (r.resumable) { <button [disabled]="s.threat === null || triageRunning()" (click)="resumeRun.emit(r.id)">{{ t.runs.resume }}</button> }
                <button [title]="t.runs.dismissTitle" (click)="dismissRun.emit(r.id)">{{ t.runs.dismiss }}</button>
              </p>
            </div>
          }
        }
      </div>
    }
  `,
})
export class StartComponent {
  readonly t = T();
  readonly partName = partName;
  readonly summary = input.required<Summary>();
  /** Null until there is an overview of the whole project. */
  readonly proposals = input.required<Proposals | null>();
  readonly triageRunning = input.required<boolean>();
  readonly synthesisRunning = input.required<boolean>();
  readonly runningParts = input.required<ReadonlySet<string>>();
  readonly triage = output<void>();
  readonly applyPlan = output<void>();
  /** Nothing is asked before the frame is set (28); one triage at a time. */
  readonly canTriage = computed(() => this.summary().threat !== null && this.summary().frame.choice !== null && !this.triageRunning());
  readonly parts = output<string[]>();
  readonly synthesis = output<void>();
  readonly resumeRun = output<string>();
  readonly dismissRun = output<string>();
  readonly showPart = output<string>();
  readonly open = output<Jump>();
  readonly allProposals = signal(false);
  readonly shownProposals = computed(() => { const list = this.proposals()?.list ?? []; return this.allProposals() ? list : list.slice(0, 15); });
  readonly fmt = tokens;
  readonly dirLabel = dirLabel;
  readonly released = releasedText;
  readonly answerLang = answerLangText;

  /** A stopped run in lines; a group of a summary is named as the list of calls names it. */
  heldLines(run: HeldRunView): string[] {
    const s = this.summary();
    const model = s.models.find((m) => m.provider === run.choice.provider && m.id === run.choice.model);
    const label = (name: string) => (run.kind === "part" ? partName(name) : this.t.progress.jobs.synthesis(name));
    return heldRunLines(run, model ? `${providerNames[model.provider]} ${model.label}` : run.choice.model, label);
  }

  some(paths: readonly string[]): string {
    return this.t.start.some(paths.slice(0, 5).join(", "), Math.max(0, paths.length - 5));
  }
}
