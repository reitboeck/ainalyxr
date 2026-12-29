import { InlineActionDirective } from "./inline-action.directive.js";
import { pointName, pointRef } from "./names.js";
import { canMeet } from "./verdict-help.js";
import { VerdictHelpComponent } from "./verdict-help.component.js";
import { StepHelpComponent } from "./step-help.component.js";
import { TestStatusComponent } from "./test-status.component.js";
import { PointHelpComponent } from "./point-help.component.js";
import { topicOf } from "./point-help.js";
import { ChallengeComponent } from "./challenge.component.js";
import { FindingDetailComponent } from "./finding-detail.component.js";
import { ChangeDetectionStrategy, Component, computed, input, output, signal, viewChild } from "@angular/core";
import { joinItems } from "./sentences.js";
import { PathComponent } from "./path.component.js";
import { tokens, type Classification, type DocsNow, type FindingView, type FollowUpAnchor, type FollowUpView, type GroupRow, type NoteView, type Overview, type ReviewChange, type ReviewPoint, type ReviewView, type SplitChange, type Summary, type UserVerdict } from "./api.js";
import type { Jump } from "./overview.component.js";
import { NotesComponent, type SaveNote } from "./notes.component.js";
import { SplitComponent } from "./split.component.js";
import type { NotePlace } from "./notes.js";
import { runText } from "./choice.js";
import { T } from "./i18n/index.js";
import { placeSays, type PlaceCheck } from "./places.js";
import { anchorKeyOf, itemsAt, type AnchorOption } from "./followups.js";
import { FollowUpsComponent } from "./followups.component.js";
import {
  answeredNow, askEstimate, chunks, citedFiles, DOC_POINTS, dateText, deviationText, FINDING_ORDER, findingLabel, findingStatus, fitOf, groupCalls, groupEndKey, grouped, groupsToAsk, groupTitle, guidanceState, needText, perCall, placeOk, placeStatus,
  pointGroups, pointRounds, roleText, verdictLabel, type AskCosts, type GroupEnd,
} from "./review.js";

/** What a question to a model costs, as the service estimates it; in groups, each group's question too (decision 90). */
export type AskCost = AskCosts;

/**
 * The check points: the plan by group, and a single point with what ainalyxr read, what a model
 * said, the findings and the user's verdict. Nothing is stored here; every click is a change the
 * service accepts or refuses, and a question to a model is only asked for here: the app's
 * question with the estimate and the prompt follows before anything is sent.
 */
@Component({
  selector: "av-review",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InlineActionDirective, VerdictHelpComponent, StepHelpComponent, TestStatusComponent, PointHelpComponent, ChallengeComponent, FindingDetailComponent, NotesComponent, SplitComponent, PathComponent, FollowUpsComponent],
  styles: `
    :host { display: block; padding: 16px 26px 70px; font-size: 13.5px; }
    .wrap { max-width: 1040px; }
    :host { container-type: inline-size; }
    @container (min-width: 930px) {
      .wrap:has(av-point-help.reading) { position: relative; max-width: 1480px; padding-right: 43%; }
    }
    h1 { font-size: 19px; margin: 0 0 6px; }
    h2 { font-size: 15px; margin: 24px 0 6px; display: flex; gap: 12px; align-items: baseline; flex-wrap: wrap; }
    h2 span { font-weight: 400; }
    h3 { font-size: 13.5px; margin: 0 0 6px; display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; }
    p { margin: 0 0 8px; max-width: 96ch; }
    a { color: var(--link); cursor: pointer; } a:hover { text-decoration: underline; }
    .soft { color: var(--soft); } .small { font-size: 12.5px; } .mono { font-family: var(--mono); font-size: 12px; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); border-radius: 0 8px 8px 0; padding: 7px 12px; margin: 10px 0; max-width: 96ch; }
    .crumbs { font-size: 12.5px; margin-bottom: 6px; }
    .row { width: 100%; text-align: left; white-space: normal; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: baseline; padding: 6px 10px; border: 1px solid var(--line); border-radius: 8px; margin: 4px 0; background: var(--panel); cursor: pointer; }
    .row:hover { border-color: var(--accent-rule); }
    .row span { min-width: 0; overflow-wrap: anywhere; }
    .row .state { max-width: 20ch; white-space: normal; }
    .bulk button { max-width: 100%; white-space: normal; overflow-wrap: anywhere; }
    .bulk { display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; margin: 2px 0 6px; font-size: 12.5px; }
    .bulk button, .verdicts button, .ask button, .round button { font-size: 12.5px; padding: 2px 10px; }
    .rounds { margin: 10px 0 4px; }
    .round { display: grid; grid-template-columns: minmax(170px, 220px) 1fr; gap: 4px 14px; padding: 6px 0; border-top: 1px solid var(--line, #e3e3e3); }
    .round .acts { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; }
    .box { background: var(--panel); border: 1px solid var(--line); border-radius: 9px; padding: 10px 14px; margin: 10px 0; }
    .you { border-color: var(--ink); }
    .ev { margin: 0; padding: 0; list-style: none; font-size: 12.5px; }
    .ev li { margin: 3px 0; display: flex; gap: 8px; align-items: baseline; overflow-wrap: anywhere; }
    .ev a { margin-left: 6px; white-space: nowrap; }
    .tag { flex: none; display: inline-block; padding: 0 7px; border-radius: 99px; font-size: 10.5px; font-weight: 650; white-space: nowrap; }
    .tag.ai { color: var(--ai-edge); border: 1px solid var(--ai-rule); background: var(--ai); }
    .tag.fact { color: var(--fact-edge); border: 1px solid var(--fact-rule); background: var(--fact); }
    .tag.vg { color: var(--soft); border: 1px dashed var(--soft); }
    .tag.you { color: var(--ink); border: 1px solid var(--ink); }
    .tag.zu { color: var(--env-edge); border: 1px solid var(--env-rule); background: var(--env); }
    .tag.must { color: var(--look-edge); border: 1px solid var(--look-rule); background: var(--look); }
    .tag.bad { color: var(--look-edge); border: 1px dashed var(--look-rule); }
    .state { display: inline-block; padding: 0 8px; border-radius: 99px; font-size: 11.5px; border: 1px solid var(--line); white-space: nowrap; }
    .state.erfuellt { color: var(--fact-edge); border-color: var(--fact-rule); background: var(--fact); }
    .state.auto { color: var(--fact-edge); border: 1px dashed var(--fact-rule); }
    .state.nicht { color: var(--look-edge); border-color: var(--look-rule); background: var(--look); font-weight: 600; }
    .state.risiko { color: var(--ink); border-color: var(--ink); }
    /* The space between the heading and its badge is dropped by the template compiler; the margin keeps them apart. */
    .you > b + .state { margin-left: 8px; }
    .state.na { color: var(--soft); border-style: dashed; }
    .state.old { text-decoration: line-through dotted; }
    .verdicts { display: flex; gap: 6px; flex-wrap: wrap; align-items: baseline; margin-top: 6px; }
    .verdicts .lead { font-size: 12.5px; color: var(--soft); }
    button[aria-pressed="true"] { border-color: var(--accent-rule); background: var(--sel); color: var(--ink); font-weight: 600; }
    .past { font-size: 12.5px; color: var(--soft); margin-top: 5px; }
    .past.look { color: var(--look-edge); }
    /* GD0 cannot be met; how one gets on from it has to be seen without help (section 67). */
    .way { margin-top: 8px; padding: 7px 12px; background: var(--look); border-left: 3px solid var(--look-rule); font-size: 13px; }
    .why { display: flex; gap: 8px; margin-top: 6px; flex-wrap: wrap; }
    .why input { flex: 1 1 300px; font-size: 12.5px; padding: 3px 8px; background: var(--bg); }
    .why button { font-size: 12.5px; padding: 2px 10px; }
    .finding { border: 1px solid var(--line); border-radius: 8px; padding: 8px 12px; margin: 6px 0; background: var(--panel); }
    .group { border-top: 1px solid var(--line); padding: 6px 0 2px; margin-top: 6px; }
    .group p { margin: 3px 0; }
    .finding.holds { border-color: var(--look-rule); box-shadow: inset 3px 0 0 var(--look-rule); }
    .stations { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 6px 12px; margin: 10px 0; font-size: .92em; }
    .stations dt { font-weight: 600; }
    .stations dd { margin: 3px 0 0; }
    .finding.earlier { opacity: .75; }
    .quote { font-family: var(--mono); font-size: 12px; background: var(--bg); border-radius: 4px; padding: 0 5px; white-space: pre-wrap; overflow-wrap: anywhere; }
    .place { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; font-size: 12.5px; margin-top: 4px; }
  `,
  template: `
    <div class="wrap">
      @if (current(); as p) {
        <div class="crumbs"><a avAction (click)="select.emit(null)">{{ t.point.crumbs }}</a> › {{ title(p.group) }}</div>
        <h1 [attr.data-point]="p.id">{{ p.question }} @if (p.must) { <span class="tag must">{{ t.point.must }}</span> }</h1>
        <details class="soft small"><summary>{{ names.details }}</summary>{{ pointRef(p.id) }} · {{ terms[p.group] }}</details>
        <button class="question-local" (click)="clarify.emit(p.id)">{{ helpText.newQuestion }}</button>
        @if (p.questionOpen) {
          <p class="warn">{{ helpText.blocker }} <button (click)="resolve.emit()">{{ helpText.title }}</button></p>
        }
        @for (item of topics(); track item.id) {
          <av-point-help [overview]="overview()" [topic]="item.topic" [point]="p" [summary]="summary()" />
        }
        <p class="soft small">{{ p.why ? t.point.applies(p.why) : "" }}{{ p.must ? t.point.mustAt(need(view().need)) : t.point.informs }} {{ t.sources[p.source] }}</p>
        <div class="box"><h3>{{ t.point.metMeans }}</h3><p>{{ p.met }}</p>
          @if (p.text !== p.question) { <p class="soft small">{{ statement(p) ? t.point.inGuidance : t.point.inCatalogue }} {{ p.text }}</p> }</div>
        @if (p.newDeviation) { <div class="warn" role="status">{{ t.newDeviation }}</div> }
        @if (p.id === "GD0") {
          @if (guidance() !== "angenommen") { <div class="warn">{{ t.point.vg0 }}</div> }
          @if (split(); as sp) {
            <av-split [split]="sp" [running]="splitRunning()" [overview]="overview()" (alter)="alterSplit.emit($event)" (ask)="askSplit.emit($event)" (askSort)="askSort.emit()" (open)="open.emit($event)" (prompt)="splitPrompt.emit($event)" />
          }
        }

        <div class="box"><h3><span class="tag fact">{{ t.point.tagFact }}</span> {{ t.point.read }}</h3>
          @if (p.facts.length) {
            <ul class="ev">@for (e of p.facts; track $index) {
              <li><span class="tag" [class]="e.kind">{{ tag(e.kind) }}</span><span>{{ e.text }}@for (x of e.places; track $index) { <button class="mono place" (click)="visit(x)"><av-path [path]="x.path" />:{{ x.line }}</button> }</span></li>
            }</ul>
          } @else { <p class="soft small">{{ t.point.readNothing }}</p> }
        </div>
        @if (isDoc(p.id) && docs(); as d) {
          <div class="box"><h3><span class="tag you">{{ t.point.tagNote }}</span> {{ t.docs.title }}</h3>
            <p class="soft small">{{ t.docs.intro }}</p>
            @if (d.files.length) {
              <ul class="ev">@for (f of d.files; track f) {
                <li><span><a avAction class="mono place" (click)="open.emit({ path: f, line: 1 })"><av-path [path]="f" /></a>
                  @if (docOut()?.path !== f) { <a avAction class="small" (click)="docOut.set({ path: f, reason: '' })">{{ t.docs.takeOut }}</a> }</span></li>
                @if (docOut()?.path === f) {
                  <li class="why"><input [value]="docOut()!.reason" (input)="docOut.set({ path: f, reason: val($event) })" (keydown.enter)="takeDocOut()" maxlength="1000" [placeholder]="t.docs.reasonPlaceholder" [attr.aria-label]="t.docs.reasonLabel" />
                    <button [disabled]="docOut()!.reason.trim() === ''" (click)="takeDocOut()">{{ t.docs.confirm }}</button>
                    <button (click)="docOut.set(null)">{{ t.point.cancel }}</button></li>
                }
              }</ul>
            } @else { <p class="soft small">{{ t.docs.none }}</p> }
            @if (d.out.length) {
              <p class="small"><b>{{ t.docs.outTitle }}</b></p>
              <ul class="ev">@for (o of d.out; track o.path) {
                <li><span class="mono">{{ o.path }}</span> <span class="soft small">{{ o.reason }}</span> <a avAction class="small" (click)="alter.emit({ docs: { path: o.path, reason: null } })">{{ t.docs.takeBack }}</a></li>
              }</ul>
            }
          </div>
        }
        @if (p.claims.length) {
          <div class="box"><h3><span class="tag ai">{{ t.point.tagAi }}</span> {{ t.point.claims }}</h3>
            <ul class="ev">@for (c of p.claims; track $index) { <li><span>{{ c }}</span></li> }</ul>
            <p class="soft small">{{ t.point.claimsHint }}</p></div>
        }
        <div class="box"><h3><span class="tag you">{{ t.point.tagNote }}</span> {{ t.point.yourNotes }}</h3>
          <av-notes [notes]="reviewNotes()" [place]="placeOf(p.id)" [save]="saveNote()" [addLabel]="t.point.addNote" />
          @for (path of notedFiles(); track path) { <av-notes [notes]="reviewNotes()" [place]="fileOf(path)" [showPlace]="true" addLabel="" /> }
          @if (notedFiles().length) { <p class="soft small">{{ t.point.notesHint }}</p> }
        </div>

        @if (p.notAsked) {
          <div class="box"><h3><span class="tag ai">{{ t.point.tagAiShort }}</span> {{ t.point.noQuestion }}</h3><p>{{ p.notAsked }}</p></div>
        } @else {
          <div class="box">
            <h3><span class="tag ai">{{ t.point.tagAiShort }}</span> {{ hasAnswer(p) ? (p.groups?.division.length ? t.point.groupsTitle(pointName(p.id)) : t.point.answerTo(pointName(p.id))) : t.point.askAbout(p.id) }}</h3>
            @if (p.answer; as a) {
              <p><b>{{ t.point.deviation }}</b> {{ dev(a.deviation) }}. {{ a.reason }}</p>
              <p class="soft small">{{ t.point.tagAi }} · {{ dateText(a.at) }}{{ a.run ? " · " + runText(a.run) : "" }}{{ a.with.length > 0 ? t.point.together(others(a.with, p.id)) : "" }}</p>
              @if (a.unseen.length) { <p class="soft small">{{ t.point.unseen(joinItems(a.unseen)) }}</p> }
              @if (a.stale.length) { <p class="past look">{{ t.point.changedSinceAnswer(a.stale.join(", ")) }}</p> }
            }
            @if (p.groups; as gs) {
              @if (gs.division.length) { <p class="soft small">{{ t.point.groupsIntro(gs.division.length) }}</p> }
              @if (gs.wholeBefore; as w) { <p class="past">{{ t.point.wholeBefore(dev(w.deviation), dateText(w.at)) }}</p> }
              @for (row of gs.division; track row.name) {
                <div class="group">
                  <b>{{ t.point.groupLine(row.name, row.files, lines(row.lines)) }}</b>
                  @if (row.answer; as a) {
                    <p><b>{{ t.point.deviation }}</b> {{ dev(a.deviation) }}. {{ a.reason }}</p>
                    <p class="soft small">{{ t.point.tagAi }} · {{ dateText(a.at) }}{{ a.run ? " · " + runText(a.run) : "" }}{{ a.with.length > 0 ? t.point.together(others(a.with, p.id)) : "" }}</p>
                    @if (a.unseen.length) { <p class="soft small">{{ t.point.unseen(joinItems(a.unseen)) }}</p> }
                    @if (a.stale.length) { <p class="past look">{{ t.point.changedSinceAnswer(a.stale.join(", ")) }}</p> }
                  } @else if (!row.fits) { <p class="past look">{{ t.point.groupTooLarge }}</p> }
                  @else { <p class="soft small">{{ t.point.groupNone }}</p> }
                  @if (ended(p.id, row); as e) { <p class="past look">{{ t.point.groupEnded(e.status === "stopped" || e.status === "cancelled" ? e.status : "failed", e.error) }}</p> }
                </div>
              }
              @if (gs.division.length && gs.open.length) { <p class="past">{{ t.point.groupsOpen(gs.open.join(", ")) }}</p> }
              @if (gs.former.length) {
                <p class="soft small">{{ t.point.groupsFormer }}</p>
                @for (a of gs.former; track a.group + a.at) {
                  <div class="group"><b>{{ a.group }}</b>
                    <p><b>{{ t.point.deviation }}</b> {{ dev(a.deviation) }}. {{ a.reason }}</p>
                    <p class="soft small">{{ t.point.tagAi }} · {{ dateText(a.at) }}</p>
                    @if (a.stale.length) { <p class="past look">{{ t.point.changedSinceAnswer(a.stale.join(", ")) }}</p> }
                  </div>
                }
              }
              @if (gs.older.length) {
                <p class="soft small">{{ t.point.groupsOlder }}</p>
                <ul class="ev">@for (a of gs.older; track a.group + a.at) { <li><span>{{ a.group }}: {{ dev(a.deviation) }}, {{ dateText(a.at) }}</span></li> }</ul>
              }
            }
            @if (!p.answer && !hasAnswer(p)) {
              <p class="small">{{ isDoc(p.id) ? t.point.whatGoesDocs : inGroups(p.id) ? t.point.whatGoesGroups : t.point.whatGoes }}</p>
            }
            <div class="ask verdicts">
              <button [class.primary]="!answered(p)" [disabled]="busy(p.id) || !fits(1, isDoc(p.id))" (click)="askPoints.emit({ ids: [p.id], again: answered(p) })">{{ busy(p.id) ? t.point.asking : (hasAnswer(p) && answered(p) ? t.point.askAgain : t.point.ask) }}</button>
              <span class="soft small">{{ costOf([p.id], answered(p)) }}</span>
              <a avAction class="small" (click)="prompt.emit()">{{ t.point.seePrompt }}</a>
              @if (roundAsk(p); as ids) { @if (ids.length > 1) { <a avAction class="small" (click)="askPoints.emit({ ids })">{{ t.point.askRound(p.round!.title, ids.length) }}</a> } }
            </div>
            @if (!fits(1, isDoc(p.id))) { <p class="past look">{{ t.point.tooLarge }}</p> }
            @if (p.answer) { <p class="past">{{ t.point.replaces }}</p> }
          </div>
        }

        @if (p.findings.length) {
          <h2>{{ t.point.findingsAt(pointName(p.id)) }} <span class="soft small">{{ t.point.findingsHint }}</span></h2>
          <av-step-help step="finding" />
          @for (f of p.findings.slice(0, visibleFindings()); track f.id) {
            <div class="finding" [class.holds]="f.v === 'stimmt' && !f.fixed" [class.earlier]="f.earlier">
              <b>B{{ f.n }}</b> <span class="tag ai">{{ t.point.tagAi }}</span> {{ f.text }}
              @let state = stations(f, observations().get(f.id));
              <dl class="stations">
                <div><dt>{{ tc.challenge.execution }}</dt><dd>{{ state.execution }}</dd></div>
                <div><dt>{{ tc.stations.evidence }}</dt><dd>{{ state.evidence }}</dd></div>
                <div><dt>{{ tc.stations.work }}</dt><dd>{{ state.work }}</dd></div>
                <div><dt>{{ tc.stations.judgement }}</dt><dd>{{ state.judgement }}</dd></div>
              </dl>
              <av-finding-detail [detail]="f.detail" />
              @for (x of f.places; track $index) {
                <div class="place">
                  @if (x.lines) { <button class="mono place" (click)="visit({ path: x.path, line: x.lines[0] })"><av-path [path]="x.path" />:{{ x.lines[0] }}{{ x.lines[1] !== x.lines[0] ? "–" + x.lines[1] : "" }}</button> }
                  @else { <span class="mono place"><av-path [path]="x.path" /></span> }
                  <span class="quote">{{ x.quote }}</span>
                  <span class="tag" [class.fact]="ok(x.status)" [class.bad]="!ok(x.status)">{{ status(x.status) }}</span>
                  @if (says(x); as s) {
                    <div class="past look">{{ s.what }} {{ s.todo }}@if (s.found; as at) { · <button (click)="visit({ path: x.path, line: at[0] })">{{ tp.open(tp.span(at)) }}</button> }</div>
                  }
                </div>
              }
              @if (f.places.length === 0) { <div class="past">{{ t.point.noPlace }}</div> }
              @if (f.from; as o) { <div class="past">{{ t.point.fromComment(o.path) }}@if (f.v === "offen") { · <a avAction (click)="alter.emit({ withdraw: { id: f.id } })">{{ t.point.withdraw }}</a> }</div> }
              @if (f.group) { <div class="past">{{ t.point.fromGroup(f.group) }}</div> }
              @if (f.earlier) { <div class="past">{{ t.point.earlier }}</div> }
              @if (f.stale) { <div class="past look">{{ f.from ? t.point.findingStaleFrom : t.point.findingStale }}</div> }
              <div class="verdicts"><span class="lead">{{ t.point.yourVerdict }}</span>
                @for (k of findingOrder; track k) { <button [attr.aria-pressed]="f.v === k" (click)="judgeFinding(f, k)">{{ findingLabel(k) }}</button> }
              </div>
              <av-verdict-help [view]="view()" [summary]="summary()" [subject]="{kind:'finding', id:f.id, point:p.id, n:f.n}" />
              @if (f.reason) { <p>{{ tc.reason }} · {{ f.reason }}</p> }
              @else if (f.v === "stimmtnicht" || f.v === "unerheblich") { <p class="past">{{ tc.challenge.legacy }}</p> }
              @if (judging(); as draft) {
                @if (draft.id === f.id) {
                  <div class="box you">
                    <label><b>{{ findingLabel(draft.v) }}</b> · {{ tc.needReason }}
                      <textarea #why maxlength="1000" rows="2" [value]="draftText()" (input)="draftText.set(why.value)"></textarea>
                    </label>
                    <button [disabled]="!draftText().trim()" (click)="submitJudgement()">{{ tc.save }}</button>
                    <button (click)="judging.set(null)">{{ tc.cancel }}</button>
                  </div>
                }
              }
              @if (f.recurrence; as recurrence) { <div class="past look">{{ tc[recurrence] }}</div> }
              @if (f.repair; as repair) {
                <div class="past" [class.look]="!f.fixed"><b>{{ f.fixed ? tc.fixed : tc.stale }}</b> · {{ repair.reason }}</div>
              }
              @if (f.v === "test") { <div class="past">{{ t.point.needsTest }}</div> }
              @if (f.v === "stimmt" && !f.fixed) { <div class="past look">{{ t.point.holdsMakes(f.point) }}</div> }
              @for (attempt of f.challenges; track attempt.revision) {
                <av-challenge [attempt]="attempt" [interactive]="true" (open)="visit($event)" />
              }
              @let busy = checking().includes("B" + f.n);
              <button class="challenge" [disabled]="busy || f.stale" (click)="challenge.emit(f.id)">{{ busy ? tc.challenge.running : tc.challenge.ask }}</button>
              @let fu = followUpsAt(f.id);
              @if (fu.length > 0 || followingUp() === f.id) {
                <av-followups [options]="findingAnchor(f)" [items]="fu" [running]="followUpRunning()" [error]="followUpsError()" [asking]="followingUp() === f.id"
                  [blocked]="followingUp() === f.id && f.stale ? tf.findingStale : null" (ask)="askFollowUp.emit($event)" (open)="visit($event)" />
              }
              @if (followingUp() !== f.id) { <div class="past"><a avAction (click)="followingUp.set(f.id)">{{ tf.ask }}</a>@if (fu.length > 0) { · {{ tf.count(fu.length) }} } </div> }
            </div>
          }
          @if (p.findings.length > visibleFindings()) {
            <button (click)="visibleFindings.set(visibleFindings() + 40)">{{ tc.more }} · {{ visibleFindings() }}/{{ p.findings.length }}</button>
          }
          <p class="soft small">{{ t.point.quoteOnly }}</p>
        }

        @if (p.tests; as tests) {
          <div class="box tests">
            <av-test-status [compact]="true" [point]="p.id" [status]="tests" />
            <button type="button" class="manage" (click)="evidence.emit(p.id)">{{ testText.manage }}</button>
            @if (tests.ready) {
              <p><label><input type="checkbox" class="coverage" [checked]="confirmed() === coverKey(p)"
                (change)="confirmed.set($any($event.target).checked ? coverKey(p) : '')"> {{ testText.coverage }}</label></p>
            }
          </div>
        }
        @if (p.source === "T" || p.source === "M" || p.outside) {
          <div class="box"><h3><span class="tag you">{{ t.point.tagYours }}</span> {{ t.point.outside }}</h3>
            @if (p.outside && (p.stored || view().decision)) { <p class="past look">{{ t.point.outsideEffect }}</p> }
            @if (p.outside && outsideDraft()?.id !== p.id) {
              <p>{{ p.outside.text }}</p>
              <p class="soft small">{{ dateText(p.outside.at) }}
                <button (click)="outsideDraft.set({ id: p.id, text: p.outside.text })">{{ t.point.editOutside }}</button>
                <button (click)="alter.emit({ outside: { id: p.id, text: null } })">{{ t.point.remove }}</button>
              </p>
            } @else {
              <p class="soft small">{{ t.point.outsideHint }}</p>
              <div class="why"><input [value]="outsideText()" (input)="outsideDraft.set({ id: p.id, text: val($event) })" maxlength="1000" [placeholder]="t.point.outsidePlaceholder" [attr.aria-label]="t.point.outside" />
                <button [disabled]="outsideText().trim() === ''" (click)="saveOutside(p)">{{ t.point.take }}</button>
                @if (p.outside) { <button (click)="outsideDraft.set(null)">{{ t.point.cancel }}</button> }
              </div>
            }
          </div>
        }

        <div class="box you">
          <b>{{ t.point.verdictOn(pointName(p.id)) }}</b> <span class="state" [class]="p.verdict" [class.old]="p.stale.length > 0">{{ label(p.verdict) }}</span>
          @if (p.stored?.prev; as prev) { @if (p.verdict === "risiko") { <span class="soft small">{{ t.point.before(label(prev.v)) }}</span> } }
          @if (p.because) { <div class="past">{{ p.because }}</div> }
          @if (p.stored; as st) {
            <div class="past">@if (p.verdict !== st.v) { {{ t.point.before(label(st.v)) }} · }{{ st.reason ? t.point.reasonIs(st.reason) : "" }}{{ dateText(st.at) }} · {{ role() }}</div>
          }
          <av-step-help step="verdict" />
          <div class="verdicts"><span class="lead">{{ t.point.set }}</span>
            <button [attr.aria-pressed]="p.verdict === 'erfuellt'" [disabled]="!canMeet(p, summary(), !!p.tests && confirmed() === coverKey(p))" (click)="set(p, 'erfuellt')">{{ t.point.setMet }}</button>
            <button [attr.aria-pressed]="p.stored?.v === 'nicht'" (click)="set(p, 'nicht')">{{ t.point.setNotMet }}</button>
            <button [attr.aria-pressed]="p.stored?.v === 'na'" (click)="draftFor(p, 'na')">{{ t.point.setNa }}</button>
            <button [attr.aria-pressed]="p.stored?.v === 'risiko'" (click)="draftFor(p, 'risiko')">{{ t.point.setRisk }}</button>
            @if (p.stored) { <button (click)="set(p, 'offen')">{{ t.point.setOpen }}</button> }
          </div>
          <av-verdict-help [view]="view()" [summary]="summary()" [subject]="{kind:'point', id:p.id}" [covered]="!!p.tests && confirmed() === coverKey(p)" />
          @if (holds(p)) { <div class="past">{{ t.point.cannotMeet }}</div> }
          @if (p.id === "GD0") {
            @if (guidance() === "angenommen") { @if (p.verdict !== "erfuellt") { <div class="past">{{ t.point.vg0Accepted }}</div> } }
            @else if (p.verdict === "risiko") { <div class="past">{{ t.point.vg0Met }}</div> }
            @else { <div class="way">{{ t.point.vg0Way }}</div> }
          }
          @if (drafting()?.id === p.id) {
            <div class="why"><input [value]="reason()" (input)="reason.set(val($event))" (keydown.enter)="saveDraft(p)" maxlength="1000" [placeholder]="t.point.reasonPlaceholder" [attr.aria-label]="t.point.reasonLabel" />
              <button [disabled]="reason().trim() === ''" (click)="saveDraft(p)">{{ drafting()!.v === "risiko" ? t.point.acceptRisk : t.point.notApplicable }}</button>
              <button (click)="drafting.set(null)">{{ t.point.cancel }}</button></div>
          }
          @if (p.stale.length) { <div class="past look">{{ t.point.changedSinceVerdict(p.stale.join(", ")) }}</div> }
          @if (p.missing) { <div class="past">{{ t.point.missing(p.missing) }}</div> }
        </div>
      } @else {
        <h1>{{ t.plan.title }}</h1>
        <p>{{ t.plan.follow(counts().catalogue, counts().env, counts().statements) }}
          <span class="tag must">{{ t.point.must }}</span> {{ t.plan.mustAre(counts().must) }}
          {{ t.plan.howToJudge }}</p>
        <div [class.warn]="guidance() !== 'angenommen'" [class.soft]="guidance() === 'angenommen'"><p>{{ t.plan.vg0(guidance()) }}</p></div>
        @if (view().hostile) { <div class="warn">{{ t.plan.hostile }}</div> }
        @if (view().former.length) { <p class="soft small">{{ t.plan.former(formerText()) }}</p> }
        @if (rounds().length) {
          <div class="rounds">
            <h2>{{ t.rounds.title }}</h2>
            <p class="soft small">{{ t.rounds.intro }}</p>
            @if (inGroups()) { <p class="soft small">{{ t.rounds.groups(groupCount()) }}</p> }
            @if (max() === 0) { <p class="past look">{{ t.point.tooLarge }}</p> }
            @for (r of rounds(); track r.key) {
              <div class="round">
                <div><b>{{ r.title }}</b><br><span class="soft small">{{ t.rounds.points(r.points.length + r.running.length, idList(r.points.concat(r.running))) }}</span></div>
                <div class="acts">
                  @for (c of calls(r.open); track $index; let i = $index, n = $count) {
                    <button class="primary" (click)="askPoints.emit({ ids: c })">{{ t.rounds.ask(c.length, i + 1, n) }}</button>
                    <span class="soft small">{{ costOf(c, false) }}</span>
                  }
                  @if (r.open.length === 0 && r.points.length) { <span class="soft small">{{ t.rounds.allAnswered }}</span> }
                  @if (r.open.length < r.points.length) {
                    @for (c of calls(r.points); track $index; let i = $index, n = $count) {
                      <a avAction class="small" (click)="askPoints.emit({ ids: c, again: true })">{{ t.rounds.again(c.length, i + 1, n) }}</a>
                    }
                  }
                  @if (r.running.length) { <span class="soft small">{{ t.rounds.running(r.running.map(pointName).join(" · ")) }}</span> }
                </div>
              </div>
            }
          </div>
        }
        @for (g of groups(); track g.key) {
          <h2>{{ g.title }} <span class="soft small">{{ t.plan.applying(g.points.length, g.skipped.map(pointName).join(" · ")) }}</span></h2>
          @if (g.quiet.length) {
            <div class="bulk"><button (click)="alter.emit({ bulk: g.quiet })">{{ t.plan.bulk(g.quiet.length, g.quiet.map(pointName).join(" · ")) }}</button>
              <span class="soft">{{ t.plan.bulkWhy }}</span></div>
          }
          @for (p of g.points; track p.id) {
            <button type="button" class="row" [attr.data-point]="p.id" (click)="select.emit(p.id)">

              <span>{{ statement(p) || p.group === "EN" ? short(p.text) + " (" + p.id + ")" : pointName(p.id) }} @if (p.must) { <span class="tag must">{{ t.point.must }}</span> }
                @if (p.newDeviation) { <span class="tag ai">{{ t.deviationTag }}</span> }
                @if (openFindings(p); as n) { <span class="soft small">{{ t.plan.openFindings(n) }}</span> }
                @if (hasAnswer(p) && !p.findings.length) { <span class="soft small">{{ t.plan.asked }}</span> }
                @if (p.groups; as gs) { @if (gs.division.length && gs.open.length) { <span class="soft small">{{ t.plan.groupsOpen(gs.open.length) }}</span> } }
                @if (busy(p.id)) { <span class="soft small">{{ t.plan.running }}</span> }</span>
              <span class="state" [class]="p.verdict" [class.old]="p.stale.length > 0">{{ label(p.verdict) }}{{ p.stale.length ? t.plan.stale : "" }}</span>
            </button>
          }
        }
      }
    </div>
  `,
})
export class ReviewComponent {
  readonly pointName = pointName;
  readonly pointRef = pointRef;
  readonly names = T().names;
  readonly terms: Readonly<Record<string, string>> = T().review.groups;
  readonly joinItems = joinItems;
  readonly summary = input.required<Summary>();
  readonly topics = computed(() => {
    const id = this.point() ?? "";
    const topic = topicOf(id);
    return topic ? [{ id, topic }] : [];
  });
  private readonly help = viewChild(PointHelpComponent);
  applyTopic(id: string): void {
    if (this.point() === id) this.help()?.apply();
  }
  visit(place: Jump): void {
    const help = this.help();
    if (help?.applying()) void help.inspect(place);
    else this.open.emit(place);
  }

  readonly view = input.required<ReviewView>();
  readonly runText = runText;
  readonly classification = input.required<Classification>();
  /** The point shown; null shows the plan. */
  readonly point = input<string | null>(null);
  readonly costs = input.required<AskCost>();
  /** What a round about the documentation costs (decision 88); null from an older service. */
  readonly docsCosts = input<AskCost | null>(null);
  /** The documentation as it counts now, and what the user took out. */
  readonly docs = input<DocsNow | null>(null);
  /** The context and output of the chosen model, to say whether a question fits. */
  readonly limits = input<{ context: number; output: number } | null>(null);
  /** Points a question is running for. */
  readonly asking = input<ReadonlySet<string>>(new Set());
  /** How the latest call about a point in a group ended (decision 90). */
  readonly groupEnds = input<ReadonlyMap<string, GroupEnd>>(new Map());
  readonly reviewNotes = input<readonly NoteView[]>([]);
  readonly saveNote = input<SaveNote | null>(null);
  /** The guidance split into statements (stage 2); shown at GD0. Undefined from an older service. */
  readonly split = input<Summary["split"]>(undefined);
  readonly splitRunning = input(false);
  /** Passed on to the split, for the contradictions the overview names at a statement. */
  readonly overview = input<Overview | null>(null);

  readonly select = output<string | null>();
  /** Not named "change", like the classification: native change events would arrive here too. */
  readonly alter = output<ReviewChange>();
  readonly clarify = output<string>();
  readonly resolve = output<void>();
  readonly testText = T().tests;
  readonly evidence = output<string>();
  readonly confirmed = signal("");
  coverKey(p: ReviewPoint) {
    const h = this.summary().history;
    return JSON.stringify([h?.project, h?.revision, h?.basis, p.id, p.tests]);
  }
  readonly helpText = T().interview;
  /** `again`: asked anew, so in groups every group that fits, not only those without a current answer (decision 90). */
  readonly askPoints = output<{ ids: string[]; again?: boolean }>();
  readonly open = output<Jump>();
  /** Follow-up questions to findings (decision 91). */
  readonly followUps = input<readonly FollowUpView[]>([]);
  readonly followUpsError = input<string | null>(null);
  readonly followUpRunning = input<readonly string[]>([]);
  readonly challenge = output<string>();
  readonly stations = findingStatus;
  readonly visibleFindings = signal(40);
  readonly cycle = input<Summary["cycle"]>();
  readonly observations = computed(() => new Map(this.cycle()?.findings.map((row) => [row.finding.id, row])));
  readonly checking = input<readonly string[]>([]);
  readonly askFollowUp = output<{ anchor: FollowUpAnchor; question: string; label: string }>();
  /** The finding whose box to ask is open. */
  readonly followingUp = signal<string | null>(null);
  readonly tf = T().followups;
  followUpsAt(id: string): FollowUpView[] {
    return itemsAt(this.followUps(), anchorKeyOf({ kind: "befund", finding: id }));
  }
  findingAnchor(f: FindingView): AnchorOption[] {
    const anchor = { kind: "befund", finding: f.id } as const;
    return [{ anchor, key: anchorKeyOf(anchor), label: this.tf.findingWhere(f.n) }];
  }
  readonly prompt = output<void>();
  readonly alterSplit = output<SplitChange>();
  readonly askSplit = output<string | null>();
  readonly askSort = output<void>();
  readonly splitPrompt = output<"sort" | "split">();

  readonly t = T().review;
  readonly tc = T().cycles;
  readonly canMeet = canMeet;
  readonly label = verdictLabel;
  readonly findingLabel = findingLabel;
  readonly findingOrder = FINDING_ORDER;
  readonly need = needText;
  readonly dateText = dateText;
  readonly title = groupTitle;
  readonly status = placeStatus;
  readonly ok = placeOk;
  readonly tp = T().places;
  readonly says = (x: PlaceCheck) => placeSays(x, "finding");

  readonly guidance = computed(() => guidanceState(this.split()));
  readonly groups = computed(() => pointGroups(this.view(), this.classification()));
  readonly rounds = computed(() => pointRounds(this.view(), (id) => this.busy(id)));
  /** How many points one call of the chosen model takes by the estimate. */
  readonly max = computed(() => perCall(this.costs(), this.limits(), this.view().points.length));
  readonly current = computed(() => this.view().points.find((p) => p.id === this.point()) ?? null);
  readonly counts = computed(() => {
    const ps = this.view().points;
    return { catalogue: ps.filter((p) => p.group !== "GD" && p.group !== "EN").length, env: ps.filter((p) => p.group === "EN").length, statements: ps.filter((p) => p.group === "GD" && p.id !== "GD0").length, must: ps.filter((p) => p.must).length };
  });
  readonly formerText = computed(() => this.view().former.map((f) => `${pointRef(f.id)} (${verdictLabel(f.verdict.v)})`).join(", "));
  readonly role = computed(() => roleText(this.view().need));
  /** Files the point cites that carry notes. */
  readonly notedFiles = computed(() => {
    const p = this.current();
    if (!p) return [];
    const noted = new Set(this.reviewNotes().flatMap((n) => (n.anchor.kind === "file" ? [n.anchor.path] : [])));
    return citedFiles(p).filter((path) => noted.has(path));
  });

  readonly drafting = signal<{ id: string; v: "na" | "risiko" } | null>(null);
  readonly reason = signal("");
  /** The documentation file being taken out, with the reason typed so far. */
  readonly docOut = signal<{ path: string; reason: string } | null>(null);
  readonly outsideDraft = signal<{ id: string; text: string } | null>(null);
  readonly outsideText = computed(() => {
    const draft = this.outsideDraft();
    return draft && draft.id === this.point() ? draft.text : "";
  });

  private readonly places = new Map<string, NotePlace>();
  placeOf(id: string): NotePlace {
    return this.cached(`p ${id}`, () => ({ kind: "point", id }));
  }
  fileOf(path: string): NotePlace {
    return this.cached(`f ${path}`, () => ({ kind: "file", path }));
  }
  private cached(key: string, make: () => NotePlace): NotePlace {
    let place = this.places.get(key);
    if (!place) this.places.set(key, (place = make()));
    return place;
  }

  tag(kind: string): string {
    const t = this.t.point;
    return kind === "fact" ? t.tagFact : kind === "ai" ? t.tagAi : kind === "vg" ? t.tagGuidance : kind === "zu" ? t.tagEnvironment : t.tagYours;
  }
  dev(d: string): string {
    return deviationText(d);
  }
  others(ids: readonly string[], id: string): string {
    return ids.filter((x) => x !== id).map(pointName).join(" · ");
  }
  /** A statement of the accepted guidance (GD1 …): its row shows the quote, the question is the same for most. */
  statement(p: ReviewPoint): boolean {
    return p.group === "GD" && p.id !== "GD0";
  }
  short(text: string): string {
    const one = text.replace(/\s+/g, " ").trim();
    return one.length > 180 ? one.slice(0, 179) + "…" : one;
  }
  busy(id: string): boolean {
    return this.asking().has(id);
  }
  holds(p: ReviewPoint): boolean {
    return p.findings.some((f) => f.v === "stimmt" && !f.fixed);
  }
  openFindings(p: ReviewPoint): number {
    return p.findings.filter((f) => !f.earlier && f.v === "offen").length;
  }
  /** Points cut into calls the chosen model takes. */
  calls(ids: readonly string[]): string[][] {
    if (ids.length > 0 && ids.every((id) => this.isDoc(id))) return chunks(ids, perCall(this.costsFor(true), this.limits(), ids.length));
    return chunks(ids, this.max());
  }
  isDoc(id: string): boolean {
    return DOC_POINTS.includes(id);
  }
  costsFor(docs: boolean): AskCost {
    return docs ? this.docsCosts() ?? this.costs() : this.costs();
  }
  takeDocOut(): void {
    const d = this.docOut();
    if (!d || d.reason.trim() === "") return;
    this.alter.emit({ docs: { path: d.path, reason: d.reason.trim() } });
    this.docOut.set(null);
  }
  idList(ids: readonly string[]): string {
    return ids.length > 14 ? this.t.rounds.more(ids.slice(0, 12).map(pointName).join(" · "), ids.length - 12) : ids.map(pointName).join(" · ");
  }
  /**
   * At a point: its round's points without a current answer, with this one, cut like in the plan;
   * the call that holds this point.
   */
  roundAsk(p: ReviewPoint): string[] {
    const r = p.round ? this.rounds().find((x) => x.key === p.round!.key) : undefined;
    if (!r || this.busy(p.id)) return [];
    const ids = r.points.filter((id) => id === p.id || r.open.includes(id));
    return this.calls(ids).find((c) => c.includes(p.id)) ?? [];
  }
  /** What a question about these points costs; in groups, the calls to the groups it goes to together (decision 90). */
  costOf(ids: readonly string[], again: boolean): string {
    const docs = ids.length > 0 && ids.every((id) => this.isDoc(id));
    if (docs || !grouped(this.costs())) {
      const e = askEstimate(this.costsFor(docs), ids.length);
      return this.t.point.about(this.t.point.cost(tokens(e.inputTokens), tokens(e.outputTokens)));
    }
    const { calls, sum } = groupCalls(this.costs(), groupsToAsk(this.view(), this.costs(), ids, again), ids.length);
    return this.t.point.aboutGroups(calls.length, this.t.point.cost(tokens(sum.inputTokens), tokens(sum.outputTokens)));
  }
  fits(n: number, docs = false): boolean {
    if (!docs && grouped(this.costs())) return perCall(this.costs(), this.limits(), n) >= n;
    return fitOf(askEstimate(this.costsFor(docs), n), this.limits()) === "fits";
  }
  /** Whether the code is asked in groups (decision 90); for a point, not one about the documentation. */
  inGroups(id?: string): boolean {
    return (id === undefined || !this.isDoc(id)) && grouped(this.costs());
  }
  groupCount(): number {
    return (this.costs().groups ?? []).length;
  }
  /** Some answer is in force: the whole project's, or one of a group. */
  hasAnswer(p: ReviewPoint): boolean {
    return p.answer !== null || (p.groups?.division ?? []).some((r) => r.answer !== null) || (p.groups?.former.length ?? 0) > 0;
  }
  answered(p: ReviewPoint): boolean {
    return answeredNow(p);
  }
  /** The latest call about this point in this group, where it ended without an answer newer than it. */
  ended(id: string, row: GroupRow): GroupEnd | null {
    const e = this.groupEnds().get(groupEndKey(id, row.name));
    return e && e.status !== "done" && (!row.answer || row.answer.at < e.at) ? e : null;
  }
  lines(n: number): string {
    return n.toLocaleString(T().common.locale);
  }

  set(p: ReviewPoint, v: UserVerdict): void {
    this.drafting.set(null);
    const covered = v === "erfuellt" && !!p.tests && this.confirmed() === this.coverKey(p);
    this.confirmed.set("");
    this.alter.emit({ verdict: { id: p.id, v, ...(p.stored?.v === v && p.stored.reason && !p.stored.bulk ? { reason: p.stored.reason } : {}), ...(covered ? { covered: true as const } : {}) } });
  }
  draftFor(p: ReviewPoint, v: "na" | "risiko"): void {
    this.reason.set(p.stored?.v === v ? p.stored.reason : "");
    this.drafting.set({ id: p.id, v });
  }
  saveDraft(p: ReviewPoint): void {
    const d = this.drafting();
    const reason = this.reason().trim();
    if (!d || reason === "") return;
    this.drafting.set(null);
    this.alter.emit({ verdict: { id: p.id, v: d.v, reason } });
  }
  saveOutside(p: ReviewPoint): void {
    const text = this.outsideText().trim();
    if (text === "") return;
    this.outsideDraft.set(null);
    this.alter.emit({ outside: { id: p.id, text } });
  }
  readonly judging = signal<{ id: string; v: FindingView["v"] } | null>(null);
  readonly draftText = signal("");
  judgeFinding(f: FindingView, v: FindingView["v"]): void {
    this.judging.set(null);
    this.draftText.set("");
    if (f.v === v && f.reason) return;
    if (v === "stimmtnicht" || v === "unerheblich") this.judging.set({ id: f.id, v });
    else if (f.v !== v) this.alter.emit({ finding: { id: f.id, v } });
  }
  submitJudgement() {
    const draft = this.judging(), reason = this.draftText().trim();
    if (!draft || !reason) return;
    this.alter.emit({ finding: { ...draft, reason } });
    this.judging.set(null);
  }
  val(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
