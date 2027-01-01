import { pointRef, planQuestion, overviewRef } from "./names.js";
import { TestStatusComponent } from "./test-status.component.js";
import { SupportOutputComponent } from "./support.component.js";
import { fixGroups } from "./fixes.js";
import { ChallengeComponent } from "./challenge.component.js";
import { FindingDetailComponent } from "./finding-detail.component.js";
import { CycleReportComponent } from "./cycle-report.component.js";
import { NgTemplateOutlet } from "@angular/common";
import { joinItems } from "./sentences.js";
import { PlanExclusionsComponent } from "./plan-exclusions.component.js";
import { PathComponent } from "./path.component.js";
import { LogoComponent } from "./logo.component.js";
import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type { Contradiction, FindingView, FollowUpView, NoteView, ReportData } from "./api.js";
import { dateLine, isAt, linesText, noteGroups, nowText, placeText, sortedNotes, type NotePlace } from "./notes.js";
import { pieces } from "./prompts.js";
import { envName, frameLine, GROUPS, TAGS } from "./classification.js";
import { runText } from "./choice.js";
import { T } from "./i18n/index.js";
import { dirOut } from "./scope-rule.js";
import { usageModel } from "./usage.js";
import { callStatus, contradictionsText, dateText, filesText, guidanceReport, locationsText, locationText, notExamined, nowLabel, num, projectLabel, rangeText, rowStatus, ruleMeter, sectionNumber, valueText } from "./report.js";
import { placeSays, type PlaceCheck } from "./places.js";
import { anchorKeyOf, itemsAt } from "./followups.js";
import { decisionLabel, deviationText, findingLabel, onSheet, placeOk, placeStatus, guidanceState, roleText, ruleLimits, ruleLines, ruleText, sheetOf, verdictLabel } from "./review.js";

/**
 * The report of a review's state, laid out for paper. It is only rendered for printing; the
 * window shows its own views. Everything is interpolated as text, also the model's answers.
 *
 * The report has one fixed colour scheme of its own (user decision, 2026-12-05; decision 40
 * ): every report looks the same, whatever
 * scheme the app shows. Colour carries meaning: a section takes the colour of the kind it
 * reports (read without AI, sent to or said by an AI, decided by the user, notes, not examined),
 * and the user's verdicts and decision are coloured. The state of the release rule is not: ainalyxr
 * shows the rule and decides nothing, so a rule that holds is never drawn green.
 */
@Component({
  selector: "av-report",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let r = data();
    @let s = r.summary;
    @let f = frame();
    <section class="cover">
      <av-logo class="logo" [paper]="true" />
      <div class="band">
        <div class="brand">{{ t.brand }}</div>
        <h1>{{ label() }}</h1>
        <p class="path">{{ s.root }}</p>
      </div>
      <div class="stripe"><i class="s-fact"></i><i class="s-ai"></i><i class="s-you"></i><i class="s-note"></i></div>
      <table class="facts">
        <tr><th>{{ t.state }}</th><td>{{ s.state }}</td></tr>
        <tr><th>{{ t.made }}</th><td>{{ date(r.made) }}</td></tr>
        <tr><th>{{ t.environment }}</th><td>{{ f.env }}</td></tr>
        <tr><th>{{ t.threat }}</th><td>{{ f.threat }}</td></tr>
        @if (review(); as v) {
          <tr><th>{{ t.rule }}</th><td>{{ t.mustCounts(rule().head, v.rule.must, rule().counts) }}
            <div class="meter">@for (m of meter(); track m.kind) { <i [class]="m.kind" [style.width.%]="m.share"></i> }</div></td></tr>
          <tr><th>{{ t.decision }} <span class="tag you">{{ t.tagYours }}</span></th><td><span [class]="'v d-' + (v.decision?.v ?? 'keine')">{{ decision(v.decision?.v ?? null) }}</span>@if (v.decision; as d) {, {{ date(d.at) }}, {{ t.stateIs(d.state) }}}</td></tr>
        }
      </table>
      @if (review(); as v) {
        @if (v.decision; as d) {
          <div class="banner" [class]="d.stale.length ? 'banner look' : d.v === 'darf' ? 'banner go' : 'banner stop'">
            <b>{{ t.decidedBy(decision(d.v)) }}</b> {{ d.reason }}
            @if (d.stale.length) { <br /><b>{{ t.stale }}</b> {{ t.decisionStale(d.stale.join("; "), d.state) }} }
            <br /><span class="small">{{ t.ruleWas(d.ruleHeld) }}</span>
          </div>
        } @else {
          <div class="banner open">
            <b>{{ t.undecided }}</b> {{ t.undecidedText(rule().head) }}
          </div>
        }
      } @else {
        <div class="banner open">
          <b>{{ t.interim }}</b> {{ t.interimText }}
        </div>
      }
      <p class="small">{{ t.noSource }}</p>
      <div class="legend">
        <span class="tag fact">{{ t.tagRead }}</span> {{ t.legendRead }}
        <span class="tag ai">{{ t.tagAi }}</span> {{ t.legendAi }}
        <span class="tag you">{{ t.tagYours }}</span> {{ t.legendYours }}
        <span class="tag note">{{ t.tagNote }}</span> {{ t.legendNote }}
      </div>
      <h3>{{ t.contents }}</h3>
      <ol class="toc">
        <li>{{ t.toc.frame }}</li><li>{{ t.toc.read }}</li><li>{{ t.toc.ai }}</li><li>{{ t.toc.overview }}</li><li>{{ t.toc.classification }}</li><li>{{ t.toc.sheet }}</li>
        <li>{{ t.toc.comments }}</li><li>{{ t.toc.notes }}</li><li>{{ t.toc.gaps }}</li><li>{{ t.toc.files }}</li><li>{{ t.toc.prompts }}</li>
      </ol>
    </section>

    <section class="k-you">
      <h2>@if (no(t.frameTitle); as n) { <span class="no">{{ n }}</span> }{{ head(t.frameTitle) }} <span class="tag you">{{ t.tagYours }}</span></h2>
      <table class="facts">
        <tr><th>{{ t.environment }}</th><td>{{ f.env }}@if (s.frame.problem) {<br /><i>{{ s.frame.problem }}</i>}</td></tr>
        @if (s.frame.environment; as e) {
          <tr><th>{{ t.origin }}</th><td>{{ name(e) }}{{ e.builtIn ? t.builtIn : t.fromFile(e.file, e.hash.slice(0, 16)) }}</td></tr>
        }
        <tr><th>{{ t.threat }}</th><td>{{ f.threat }}</td></tr>
      </table>
      <p class="small">{{ t.environmentUse }}</p>
      <ng-container *ngTemplateOutlet="noteList; context: { list: at(projectPlace) }" />
    </section>

    <section class="k-fact">
      <h2>@if (no(t.readTitle); as n) { <span class="no">{{ n }}</span> }{{ head(t.readTitle) }} <span class="tag fact">{{ t.tagRead }}</span></h2>
      <table class="facts">
        <tr><th>{{ t.filesLabel }}</th><td>{{ t.filesValue(s.totals.files, s.totals.scoped, s.totals.scopedLines) }}</td></tr>
        <tr><th>{{ t.extensions }}</th><td>{{ extList(s.scope.extensions) || t.none }}</td></tr>
        <tr><th>{{ t.excluded }}</th><td>{{ s.scope.excludedDirs.join(", ") || t.none }}</td></tr>
        @if (s.scope.includedDirs?.length) { <tr><th>{{ t.included }}</th><td>{{ s.scope.includedDirs!.join(", ") }}</td></tr> }
        <tr><th>{{ t.tools }}</th><td>
          @for (x of s.tools; track $index) { {{ t.tool(x.what, x.paths.join(", "), x.mark) }}{{ x.out ? t.toolOut : x.by ? t.toolBy(x.by) : t.toolScoped(x.scoped) }}<br /> }
          @empty { {{ t.noTool(s.knownTools) }} }
        </td></tr>
        <tr><th>{{ t.notRead }}</th><td>@for (g of s.gaps; track $index) { <span class="place"><av-path [path]="g.path" />:</span> {{ g.reason }}<br /> } @empty { {{ t.noGap }} }</td></tr>
      </table>
      <h3>{{ t.dirs }}</h3>
      <table class="list dirs">
        <thead><tr><th>{{ t.dir }}</th><th class="num">{{ t.filesLabel }}</th><th>{{ t.inScope }}</th></tr></thead>
        @for (d of s.dirs; track d.dir) { <tr><td class="mono">{{ d.dir }}</td><td class="num">{{ n(d.files) }}</td><td>{{ dirOut(d.dir, s.scope) ? t.noSmall : t.yesSmall }}</td></tr> }
      </table>
    </section>

    <section class="k-ai">
      <h2>@if (no(t.aiTitle); as n) { <span class="no">{{ n }}</span> }{{ head(t.aiTitle) }}</h2>
      <p>{{ t.aiIntro }}</p>
      <table class="list calls">
        <thead><tr><th>{{ t.what }}</th><th>{{ t.model }}</th><th>{{ t.when }}</th><th class="num">{{ t.tokensHead }}<br />{{ t.tokensInOut }}</th><th>{{ t.filesLabel }}</th><th>{{ t.statusHead }}</th></tr></thead>
        @for (c of r.calls; track $index) {
          <tr>
            <td>{{ c.what }}<br /><span class="soft">{{ t.prompt(promptTitle(c.prompt)) }} · {{ t.promptVersion(c.run.promptVersion, c.promptNow) }}</span></td>
            <td>{{ run(c.run) }}</td>
            <td>{{ date(c.run.at) }}<br /><span class="soft">{{ t.seconds(n(c.run.seconds)) }}</span></td>
            <td class="num">{{ n(c.run.inputTokens) }} / {{ n(c.run.outputTokens) }}</td>
            <td>{{ files(c) }}</td>
            <td>{{ callStatus(c.status) }}</td>
          </tr>
          @if (c.run.released?.length) {
            <tr class="warn"><td colspan="6">{{ t.released }}
              @for (h of c.run.released; track $index) { <span class="place"><av-path [path]="h.file" />:{{ h.line }}</span> ({{ h.pattern }}){{ $last ? "" : "; " }} }</td></tr>
          }
        } @empty { <tr><td colspan="6">{{ t.noCall }}</td></tr> }
      </table>
      @if (r.usage; as u) {
        <h3>{{ t.usageTitle }}</h3>
        <p>{{ t.usageTotal(u.calls, n(u.inputTokens), n(u.outputTokens), u.unknown) }}</p>
        @if (u.byModel.length) {
          <table class="list usage">
            <thead><tr><th>{{ t.model }}</th><th class="num">{{ t.usageCalls }}</th><th class="num">{{ t.tokensHead }}<br />{{ t.tokensInOut }}</th><th class="num">{{ t.usageUnknownHead }}</th></tr></thead>
            @for (l of u.byModel; track $index) { <tr><td>{{ usageModel(l.provider, l.model) }}</td><td class="num">{{ n(l.calls) }}</td><td class="num">{{ n(l.inputTokens) }} / {{ n(l.outputTokens) }}</td><td class="num">{{ n(l.unknown) }}</td></tr> }
          </table>
        }
        <p class="small">{{ t.usageOutcomes(u.byOutcome.gespeichert, u.byOutcome.verworfen, u.byOutcome.ohneAntwort, u.byOutcome.abgebrochen) }}
          @if (u.backfilled > 0) { {{ t.usageBackfilled(u.backfilled) }} }
          @if (u.since) { {{ t.usageSince(date(u.since)) }} }</p>
      }
      @if (s.plan; as p) {
        <h3>{{ t.plan }} <span class="tag ai">{{ t.tagAi }}</span></h3>
        @if (p.validity !== "aktuell") { <p class="warn">{{ p.validity === "unbelegt" ? start.unverifiedPlan : start.stalePlan }}</p> }
        <p class="ai">{{ p.project }}</p>
        <table class="list areas">
          <thead><tr><th>{{ t.area }}</th><th>{{ t.kind }}</th><th>{{ t.send }}</th><th>{{ t.reason }}</th></tr></thead>
          @for (a of p.areas; track $index) { <tr><td class="mono"><span class="place"><av-path [path]="a.path" /></span></td><td>{{ a.kind }}</td><td>{{ a.send ? t.yesSmall : t.noSmall }}</td><td>{{ a.reason }}</td></tr> }
        </table>
        @if (p.hints.length) { <ul>@for (h of p.hints; track $index) { <li class="ai">{{ h }}</li> }</ul> }
        @if (p.unseen?.length) { <p class="ai">{{ t.unseenList(p.unseen!.join(" · ")) }}</p> }
        @if (p.omittedBuilds.length) { <p class="small">{{ start.omittedBuilds(p.omittedBuilds.join(" · ")) }}</p> }
        <av-plan-exclusions [items]="p.exclusions" [expanded]="true" />
        <p class="small">{{ t.planHint }} {{ t.triageFiles }}</p>
      }
    </section>

    <section class="page k-ai">
      <h2>@if (no(t.overviewTitle); as n) { <span class="no">{{ n }}</span> }{{ head(t.overviewTitle) }} <span class="tag ai">{{ t.tagAi }}</span></h2>
      @if (r.overview; as o) {
        <table class="facts">
          <tr><th>{{ t.origin4 }}</th><td>{{ s.overview.from ? t.fromParts(s.overview.from.length, s.overview.from.join(", ")) : t.oneCall }}{{ s.overview.stages?.length ? t.inStages(s.overview.stages) : "" }}, {{ run(o.run) }}, {{ date(o.run.at) }}</td></tr>
          <tr><th>{{ t.state }}</th><td>{{ o.state }}{{ o.staleFiles.length ? t.staleSince(o.staleFiles.length) : "" }}</td></tr>
          <tr><th>{{ t.locationsLabel }} <span class="tag fact">{{ t.tagRead }}</span></th><td>{{ locs(o.locations) }}</td></tr>
          <tr><th>{{ t.contradictions }} <span class="tag fact">{{ t.tagRead }}</span></th><td>{{ contra(o) }}@if (markedLayers(r); as n) { {{ " " + t.breaksMarked(n) }} }</td></tr>
          @if (o.answer.sicherheit; as k) { <tr><th>{{ t.confidence }}</th><td>{{ k.stufe }}: {{ k.grund }}</td></tr> }
        </table>
        @let a = o.answer;
        <h3>{{ t.q.L1 }}</h3>
        <p class="ai">{{ a.L1?.aussage }}</p>
        @if (a.L1?.vorgabe_sagt; as v) { <p><b>{{ t.guidanceSays }}</b> {{ v }}</p> }
        <p class="where">@for (l of a.L1?.fundstellen ?? []; track $index) { <span>{{ loc(l) }}@if (l.zitat) { {{ t.quote(l.zitat) }} }</span> }</p>
        <ng-container *ngTemplateOutlet="noteList; context: { list: at(places.L1) }" />
        <h3>{{ t.q.L2 }}</h3>
        <ul>@for (x of a.L2 ?? []; track $index) { <li class="ai">{{ x.funktion }}@if (x.einstieg) { <span class="where"> · {{ loc(x.einstieg) }}</span> }@if (x.vorgabe && x.vorgabe !== "keine") { <span class="soft">{{ t.guidance(x.vorgabe) }}</span> }</li> } @empty { <li class="soft">{{ t.namesNone }}</li> }</ul>
        <ng-container *ngTemplateOutlet="noteList; context: { list: at(places.L2) }" />
        <h3>{{ t.q.L3 }}</h3>
        <ul>@for (x of a.L3 ?? []; track $index) { <li class="ai"><b>{{ x.art }}:</b> {{ x.inhalt }} <span class="where">{{ (x.wo ?? []).join(", ") }}</span></li> } @empty { <li class="soft">{{ t.namesNothing }}</li> }</ul>
        <ng-container *ngTemplateOutlet="noteList; context: { list: at(places.L3) }" />
        <h3>{{ t.q.L4 }}</h3>
        <p class="ai">{{ a.L4?.aussage }}</p>
        @if (a.L4; as l4) { @if (l4.muster) { <p class="ai"><b>{{ t.pattern }}</b> {{ l4.muster }}. {{ l4.muster_grund }} <span class="soft">{{ t.guidanceAsks(l4.muster_vorgabe ?? "") }}</span></p> } }
        @if (o.layers; as ly) {
          <p><span class="tag fact">{{ t.tagRead }}</span> {{ t.heldAgainst(ly.breaks.length) }}</p>
          @if (ly.breaks.length) { <ul class="where">@for (b of ly.breaks.slice(0, 30); track $index) { <li>{{ b.from }}:{{ b.line }} ({{ b.fromLayer }}) → {{ b.to }} ({{ b.toLayer }})</li> }</ul>
            @if (ly.breaks.length > 30) { <p class="small">{{ t.more(ly.breaks.length - 30) }}</p> } }
        }
        <ng-container *ngTemplateOutlet="noteList; context: { list: at(places.L4) }" />
        <h3>{{ t.q.L5 }}</h3>
        <table class="list parts">
          <thead><tr><th>{{ t.component }}</th><th>{{ t.task }}</th><th class="num">{{ t.filesLabel }}</th></tr></thead>
          @for (k of a.L5 ?? []; track $index) {
            <tr><td><b>{{ k.komponente }}</b></td><td class="ai">{{ task(k.komponente) }}</td><td class="num">{{ (k.dateien ?? []).length }}</td></tr>
          }
        </table>
        @if (o.coverage.unassigned.length || o.coverage.twice.length || o.coverage.unknown.length) {
          <p><span class="tag fact">{{ t.tagRead }}</span> {{ t.assignment(o.coverage.unassigned.length, o.coverage.twice.length, o.coverage.unknown.length) }}</p>
        }
        <ng-container *ngTemplateOutlet="noteList; context: { list: at(places.L5) }" />
        <h3>{{ t.q.L7 }}</h3>
        <ul>@for (b of a.L7?.beziehungen ?? []; track $index) { <li class="ai"><b>{{ b.von }} → {{ b.nach }}:</b> {{ b.wozu }}</li> } @empty { <li class="soft">{{ t.noRelation }}</li> }</ul>
        @if (a.L7?.wege; as wege) { @if (wege.length) {
          <p><b>{{ t.routes }}</b></p>
          <ul>@for (w of wege; track $index) { <li class="ai"><b>{{ w.name }}:</b> {{ w.beschreibung }} <span class="where">{{ (w.stationen ?? []).join(" → ") }}</span></li> }</ul>
        } }
        <ng-container *ngTemplateOutlet="noteList; context: { list: at(places.L7) }" />
        <h3>{{ t.q.L8 }}</h3>
        <table class="list out">
          <thead><tr><th>{{ t.component }}</th><th>{{ t.kind }}</th><th>{{ t.counterpart }}</th><th>{{ t.locationsLabel }}</th></tr></thead>
          @for (x of a.L8 ?? []; track $index) {
            <tr class="ai"><td>{{ x.komponente }}</td><td>{{ x.art }}</td><td>{{ x.gegenstelle }}</td><td class="where">@for (l of x.fundstellen ?? []; track $index) { {{ loc(l) }} }</td></tr>
          } @empty { <tr><td colspan="4" class="soft">{{ t.noOutside }}</td></tr> }
        </table>
        <ng-container *ngTemplateOutlet="noteList; context: { list: at(places.L8) }" />
        @if (a.nicht_gesehen; as ng) { @if (ng.length) {
          <h3>{{ t.unseenTitle }}</h3>
          <ul>@for (x of ng; track $index) { <li class="ai">{{ x }}</li> }</ul>
        } }
        @if (o.limits.length) { <p class="small">{{ t.limits(o.limits.map(overviewRef).join(" · ")) }}</p> }
        <h3>{{ t.contradictionsTitle }}</h3>
        <p class="small">{{ t.contradictionsNote }}</p>
        <ul>@for (c of openContradictions(r); track $index) {
          <li [class.ai]="!c.byTool"><span class="tag" [class.fact]="c.byTool" [class.ai]="!c.byTool">{{ c.byTool ? t.tagRead : t.tagAi }}</span> {{ c.text }}
            @if (c.earlier; as m) { <br><span class="small">{{ markLabels.reopened(m.reason, m.reopened.join(" · ")) }}</span> }
            @if (c.blocked) { <br><span class="small">{{ c.blocked }}</span> }
          </li>
        } @empty { <li class="soft">{{ markedContradictions(r).length ? t.contradictionsAllMarked : t.contradictionsNone }}</li> }</ul>
        @if (markedContradictions(r); as marked) { @if (marked.length) {
          <h3>{{ t.contradictionsMarkedTitle(marked.length) }} <span class="tag you">{{ t.tagYours }}</span></h3>
          <p class="small">{{ t.contradictionsMarkedNote }}</p>
          <ul>@for (c of marked; track $index) {
            <li><span class="tag" [class.fact]="c.byTool" [class.ai]="!c.byTool">{{ c.byTool ? t.tagRead : t.tagAi }}</span> {{ c.text }}<br><span class="small">{{ t.markedReason(c.marked!.reason, date(c.marked!.at)) }}</span></li>
          }</ul>
        } }
        <h3>{{ t.fixesTitle }} <span class="tag ai">{{ t.tagAi }}</span></h3>
        @if (r.fixes; as f) {
          <p class="small">{{ t.fixesNote }} {{ run(f.run) }}, {{ date(f.run.at) }}.</p>
          @if (f.stale) { <p><b>{{ t.fixesStale }}</b></p> } @if (f.changed.length) { <p><b>{{ t.fixesChanged(f.changed.join(", ")) }}</b></p> }
          @if (f.context === "unbelegt") { <p><b>{{ fixLabels.fixUnverified }}</b></p> }
          @if (f.context === "veraltet") { <p><b>{{ fixLabels.fixGuidance }}</b></p> }
          @for (group of fixGroups(f); track group.earlier) {
            @if (group.earlier) { <h4>{{ fixLabels.fixEarlier }}</h4> }
            @for (item of group.items; track item.id) {
              <div class="fixitem">
                <p class="soft"><b>{{ item.id }}</b> {{ item.text }}</p>
                @if (item.marked; as m) { <p><span class="tag you">{{ markLabels.tag }}</span> {{ t.markedReason(m.reason, date(m.at)) }}</p> }
                @if (item.instruction; as x) {
                  <p class="ai"><b>{{ t.fixTask }}.</b> {{ x.task }}</p>
                  @if (x.places.length) { <p class="where">@for (pl of x.places; track $index) { <span class="place"><av-path [path]="pl.path" />:{{ pl.lines }}@if (pl.status !== "ok" && pl.status !== "ok_multiline") { ({{ t.fixPlaceBad }}) }</span> }</p> }
                  @if (x.verify) { <p class="ai"><b>{{ t.fixVerify }}.</b> {{ x.verify }}</p> }
                  @if (x.unsure) { <p class="ai"><b>{{ t.fixUnsure }}.</b> {{ x.unsure }}</p> }
                } @else if (item.skipped !== null) {
                  <p class="ai"><b>{{ t.fixSkipped }}.</b> {{ item.skipped }}</p>
                }
              </div>
            }
          }
          @if (f.notSent > 0) { <p>{{ t.fixesNotSent(f.notSent) }}</p> }
          @if (f.unseen.length) { <p class="small"><b>{{ t.unseenTitle }}:</b> {{ f.unseen.join(" · ") }}</p> }
        } @else {
          <p class="soft">{{ t.fixesNone }}</p>
        }
      } @else {
        <p>{{ t.noOverview }}</p>
      }
    </section>

    <section class="page k-you">
      <h2>@if (no(t.classTitle); as n) { <span class="no">{{ n }}</span> }{{ head(t.classTitle) }}</h2>
      @if (s.classification; as c) {
        <p>{{ c.fixed ? t.fixedAt(date(c.fixed.at)) : t.notFixed(c.confirmed, c.total) }}
          {{ t.preset }}</p>
        @for (g of groups; track g.key) {
          <h3>{{ g.title }}</h3>
          <!-- One block per question, not a table: an answer can be a paragraph (the
               environment's description), and a narrow column broke it into a word per line. -->
          @for (row of rowsOf(g.key); track row.id) {
            <div class="qa">
              <div class="q"><b>{{ planQuestion(row.id, row.title) }}</b> ({{ row.id }}) <span class="st">{{ status(row) }}</span></div>
              <div class="a"><span class="lbl">{{ t.answer }}</span><span class="val">{{ value(row) }}</span></div>
              @if (row.changed) { <div class="a soft"><span class="lbl">{{ t.changed }}</span><span class="val">{{ row.reason }}</span></div> }
              @for (e of row.evidence; track $index) { <div class="ev"><span class="tag" [class]="e.kind">{{ tag(e.kind) }}</span> {{ e.text }}</div> }
              @if (at(classPlace(row.id)); as here) { @if (here.length) {
                <ng-container *ngTemplateOutlet="noteList; context: { list: here }" />
              } }
            </div>
          }
        }
        <h3>{{ t.following }}</h3>
        <p>{{ review() ? t.followingWithReview : t.followingNoReview }}</p>
        <table class="list points">
          <thead><tr><th>{{ t.point }}</th><th>{{ t.must }}</th>@if (anyWhy()) {<th>{{ t.why }}</th>}</tr></thead>
          @for (p of applying(); track p.id) { <tr><td>{{ p.text }} ({{ p.id }})</td><td>{{ p.must ? t.must : t.informs }}</td>@if (anyWhy()) {<td>{{ p.why }}</td>}</tr> }
        </table>
        @if (c.environment?.own; as own) { @if (own.length) {
          <div class="keep"><h3>{{ t.envPoints }} <span class="tag fact">{{ t.tagRead }}</span></h3>
          <p class="small">{{ t.noVerdict }}</p>
          <table class="list">
            <thead><tr><th>{{ t.point }}</th><th>{{ t.result }}</th></tr></thead>
            @for (p of own; track p.id) { <tr><td>{{ p.text }} ({{ p.id }})</td><td>{{ p.result }}@if (p.places.length) { <span class="where"> · @for (pl of p.places.slice(0, 5); track $index) { <span class="place"><av-path [path]="pl.path" />:{{ pl.line }}</span> }</span> }</td></tr> }
          </table></div>
        } }
      } @else {
        <p>{{ t.noClassification }}</p>
      }
    </section>

    <section class="page k-you">
      <h2>@if (no(t.sheetTitle); as n) { <span class="no">{{ n }}</span> }{{ head(t.sheetTitle) }} <span class="tag you">{{ t.tagVerdicts }}</span></h2>
      <av-support-output [data]="r.questions" />
      @if (s.cycleReport) { <h3>{{ current }}</h3> }
      @if (review(); as v) {
        <p>{{ ruleText }} {{ ruleLimits() }}</p>
        @if (v.decision; as d) {
          <div class="qa">
            <div class="q"><b>{{ t.decision }}</b> <span [class]="'v d-' + d.v">{{ decision(d.v) }}</span> <span class="st">{{ date(d.at) }} · {{ t.stateIs(d.state) }}</span></div>
            <div class="a"><span class="lbl">{{ t.grounds }}</span><span class="val">{{ d.reason }}</span></div>
            <div class="a soft"><span class="lbl"></span><span class="val">{{ role() }}</span></div>
            @if (d.stale.length) { <div class="a soft"><span class="lbl">{{ t.staleLabel }}</span><span class="val">{{ d.stale.join("; ") }}</span></div> }
          </div>
        }
        @for (p of review()?.points; track p.id) {
          @if (p.tests; as status) { <av-test-status [point]="p.id" [status]="status" /> }
        }
        @for (part of sheet(); track part.title; let i = $index) {
          <h3>{{ i + 1 }}. {{ part.title }}</h3>
          <ul>@for (l of part.lines; track $index) { <li>{{ l }}</li> }</ul>
        }
        @if (openFindings().length) {
          <h3>{{ t.findingsTitle }} <span class="tag ai">{{ t.tagAi }}</span></h3>
          @for (x of openFindings(); track x.id) {
            <div class="qa">
              <div class="q"><b>B{{ x.n }}</b> {{ t.findingAt(x.point, x.text) }} <span class="st"><span [class]="'v f-' + x.v">{{ findingLabel(x.v) }}</span></span></div>
              @if (x.reason) { <div>{{ t.grounds }} · {{ x.reason }}</div> }
              @if (x.earlier) { <div class="small">{{ tf.earlier }}</div> }
              <av-finding-detail [detail]="x.detail" />
              @if (latestChallenge(x); as attempt) { <av-challenge [attempt]="attempt" /> }
              @if (x.from; as o) { <div class="a soft"><span class="lbl">{{ t.origin }}</span><span class="val">{{ t.findingFrom(o.path) }}</span></div> }
              @for (pl of x.places; track $index) {
                <div class="a soft"><span class="lbl">{{ t.place }}</span><span class="val"><span class="mono place"><av-path [path]="pl.path" />{{ pl.lines ? ":" + pl.lines[0] + (pl.lines[1] !== pl.lines[0] ? "–" + pl.lines[1] : "") : "" }}</span> · {{ pl.quote }} · <span class="tag" [class.fact]="ok(pl.status)">{{ placeStatus(pl.status) }}</span>@if (says(pl); as s) { · {{ s.what }} }</span></div>
              }
              <ng-container *ngTemplateOutlet="followUpList; context: { list: followUpsOf(x.id) }" />
            </div>
          }
          <p class="small">{{ t.quoteOnly }}</p>
        }
        @if (dismissed().length) {
          <h3>{{ challenge.dismissed }}</h3>
          @for (x of dismissed(); track x.id) {
            <div class="qa">
              <b>B{{ x.n }} · {{ pointRef(x.point) }} · {{ findingLabel(x.v) }}</b> · {{ x.reason || challenge.legacy }}
              <div>{{ x.text }}</div>
              <av-finding-detail [detail]="x.detail" />
              @if (latestChallenge(x); as attempt) { <av-challenge [attempt]="attempt" /> }
            </div>
          }
        }
        @if (guidance(); as g) {
          <h3>{{ t.guidanceTitle }}</h3>
          @for (l of g.head; track $index) { <p>{{ l }}</p> }
          <ul>@for (l of g.files; track $index) { <li>{{ l }}</li> }</ul>
          @if (g.kinds.length) { <p><b>{{ t.guidanceKinds }}:</b> {{ g.kinds.join(" · ") }}</p> }
          @if (g.changes.length) { <p><b>{{ t.guidanceChanges }}</b></p><ul>@for (l of g.changes; track $index) { <li>{{ l }}</li> }</ul> }
        }
        <h3>{{ t.pointsTitle }}</h3>
        @for (p of v.points; track p.id) {
          <div class="qa">
            <div class="q"><b>{{ p.question }}</b> ({{ p.id }}){{ p.must ? t.mustMark : "" }} <span class="st"><span [class]="'v v-' + p.verdict">{{ verdict(p.verdict) }}</span>{{ p.stale.length ? t.staleMark : "" }}</span></div>
            @if (p.stored; as st) {
              <div class="a"><span class="lbl">{{ t.verdict }}</span><span class="val">{{ verdict(st.v) }}{{ st.prev && st.v === "risiko" ? t.before(verdict(st.prev.v)) : "" }}{{ st.reason ? ": " + st.reason : "" }} · {{ date(st.at) }}</span></div>
            }
            @if (p.because) { <div class="a soft"><span class="lbl">{{ t.follows }}</span><span class="val">{{ p.because }}</span></div> }
            @if (p.newDeviation) { <div class="ev"><b>{{ newDeviation }}</b></div> }
            @if (p.answer; as a) { <div class="ev"><span class="tag ai">{{ t.tagAi }}</span> {{ t.deviation(dev(a.deviation), a.reason) }}@if (a.unseen.length) { {{ t.unseen(joinItems(a.unseen)) }} }</div> }
            @for (row of p.groups?.division ?? []; track row.name) {
              @if (row.answer; as a) { <div class="ev"><span class="tag ai">{{ t.tagAi }}</span> {{ t.inGroup(row.name) }} {{ t.deviation(dev(a.deviation), a.reason) }}@if (a.unseen.length) { {{ t.unseen(joinItems(a.unseen)) }} }</div> }
              @else { <div class="ev">{{ t.groupUnanswered(row.name, row.fits) }}</div> }
            }
            @for (a of p.groups?.former ?? []; track a.group + a.at) { <div class="ev"><span class="tag ai">{{ t.tagAi }}</span> {{ t.inFormerGroup(a.group) }} {{ t.deviation(dev(a.deviation), a.reason) }}</div> }
            @if (p.outside; as o) { <div class="ev"><span class="tag you">{{ t.tagStatement }}</span> {{ t.outside(o.text) }}</div> }
            @if (p.stale.length) { <div class="ev">{{ t.changedSince(p.stale.join(", ")) }}</div> }
            @if (at(pointPlace(p.id)); as here) { @if (here.length) { <ng-container *ngTemplateOutlet="noteList; context: { list: here }" /> } }
          </div>
        }
      } @else if (s.review?.error; as e) {
        <p class="warnline">{{ e }}</p>
      } @else {
        <p>{{ t.noSheet }}</p>
      }
      <av-cycle-report [summary]="s" [paper]="true" />
    </section>

    <section class="page k-ai">
      <h2>@if (no(t.commentsTitle); as n) { <span class="no">{{ n }}</span> }{{ head(t.commentsTitle) }} <span class="tag ai">{{ t.tagAi }}</span></h2>
      @for (k of r.comments; track k.entry.path) {
        <div class="comment">
          <h3 class="mono"><av-path [path]="k.entry.path" /></h3>
          @if (k.explanation; as x) {
            <p class="soft">{{ t.fileLines(k.entry.lines) }}{{ k.component ? t.ofComponent(k.component) : "" }} · {{ run(x.run) }}, {{ date(x.run.at) }}{{ x.reason === "unbelegt" ? t.commentUnverified : x.reason === "kontext" ? t.commentContext : x.stale ? t.commentStale : "" }}</p>
            @if (x.info; as i) {
              @if (i.zweck) { <p class="ai"><b>{{ t.purpose }}</b> {{ i.zweck }}</p> }
              @if (i.rolle) { <p class="ai"><b>{{ t.role }}</b> {{ i.rolle }}</p> }
              @if (i.kernpunkte; as kp) { @if (kp.length) { <ul>@for (p of kp; track $index) { <li class="ai">{{ p }}</li> }</ul> } }
              @if (i.hinsehen; as hs) { @if (hs.length) { <p><b>{{ t.lookCloser }}</b></p><ul>@for (h of hs; track $index) { <li class="ai look">{{ t.lookLine(h.zeile, h.worauf) }}</li> }</ul> } }
            }
            @for (sec of x.sections; track $index) {
              <div class="sec" [class.l2]="sec.level === 2" [class.look]="sec.look">
                <div class="head"><span class="lines">{{ range(sec.first, sec.last) }}</span> <b>{{ sec.title }}</b>{{ sec.look ? t.look : "" }}</div>
                <div>{{ sec.text }}</div>
              </div>
            }
            @if (x.open.length) { <p class="small">{{ t.notCommented }} @for (o of x.open; track $index) { {{ range(o[0], o[1]) }}{{ $last ? "" : ", " }} }.</p> }
            @if (x.dropped || x.moved) { <p class="small">{{ t.dropped(x.dropped, x.moved) }}</p> }
            @if (x.unseen.length) { <p class="small">{{ t.unseenList(joinItems(x.unseen)) }}</p> }
            <ng-container *ngTemplateOutlet="followUpList; context: { list: k.followUps ?? [] }" />
          } @else {
            <p>{{ t.noUsable }}</p>
          }
          <ng-container *ngTemplateOutlet="noteList; context: { list: at(filePlace(k.entry.path)), lines: true }" />
        </div>
      } @empty {
        <p>{{ t.noComments }}</p>
      }
    </section>

    <section class="page k-note">
      <h2>@if (no(t.notesTitle); as n) { <span class="no">{{ n }}</span> }{{ head(t.notesTitle) }} <span class="tag note">{{ t.tagNote }}</span></h2>
      <p>{{ t.notesIntro }}</p>
      @if (s.notes.error; as e) { <p class="warnline">{{ e }}</p> }
      @for (g of groups_(); track g.title) {
        <h3>{{ g.title }}</h3>
        <ng-container *ngTemplateOutlet="noteList; context: { list: g.notes, place: true }" />
      } @empty {
        @if (!s.notes.error) { <p class="soft">{{ t.noNotes }}</p> }
      }
    </section>

    <section class="k-look">
      <h2>@if (no(t.gapsTitle); as n) { <span class="no">{{ n }}</span> }{{ head(t.gapsTitle) }}</h2>
      <ul class="gaps">@for (x of gaps(); track $index) { <li>{{ x }}</li> }</ul>
    </section>

    <section class="page k-ai">
      <h2>@if (no(t.filesTitle); as n) { <span class="no">{{ n }}</span> }{{ head(t.filesTitle) }}</h2>
      <p class="small">{{ t.filesIntro }}</p>
      @for (c of r.calls; track $index) {
        @if (c.files?.length) {
          <h3>{{ c.what }}</h3>
          <table class="list tight">
            <thead><tr><th>{{ t.file }}</th><th>{{ t.shaStart }}</th><th>{{ t.today }}</th></tr></thead>
            @for (x of c.files; track x.path) { <tr><td class="mono"><span class="place"><av-path [path]="x.path" /></span></td><td class="mono">{{ x.sha256.slice(0, 16) }}</td><td>{{ nowText(x.now) }}</td></tr> }
          </table>
        }
      }
    </section>

    <section class="page k-ai">
      <h2>@if (no(t.promptsTitle); as n) { <span class="no">{{ n }}</span> }{{ head(t.promptsTitle) }}</h2>
      <p class="small">{{ t.promptsIntro }}</p>
      @for (p of r.prompts; track p.key) {
        <h3>{{ p.title }}</h3>
        <pre>@for (x of cut(p.text); track $index) {<span [class.slot]="x.slot">{{ x.text }}</span>}</pre>
      }
    </section>

    <!-- Follow-up questions with their answers, statements of an AI (decision 91). -->
    <ng-template #followUpList let-list="list">
      @for (f of asFollowUps(list); track f.id) {
        <div class="a soft"><span class="lbl">{{ tf.question }}</span><span class="val">{{ f.question }}</span></div>
        <div class="a"><span class="lbl">{{ tf.answer }}</span><span class="val ai">{{ f.answer.text }}
          @for (pl of f.answer.places; track $index) { <br /><span class="mono place"><av-path [path]="pl.path" />{{ pl.lines ? ":" + pl.lines[0] + (pl.lines[1] !== pl.lines[0] ? "–" + pl.lines[1] : "") : "" }}</span> · <span class="tag" [class.fact]="ok(pl.status)">{{ placeStatus(pl.status) }}</span>@if (saysFollowUp(pl); as s) { · {{ s.what }} } }
          @if (f.answer.unseen.length) { <br /><span class="small">{{ tf.unseen(joinItems(f.answer.unseen)) }}</span> }
          @if (f.stale.length) { <br /><span class="small">{{ tf.stale(f.stale.join(", ")) }}</span> }
          @if (f.earlier) { <br /><span class="small">{{ tf.earlier }}</span> }
          <br /><span class="small soft">{{ run(f.run) }}, {{ date(f.at) }}</span>
        </span></div>
      }
    </ng-template>

    <ng-template #noteList let-list="list" let-place="place" let-lines="lines">
      @for (x of asNotes(list); track x.id) {
        <div class="note" [class.old]="x.now !== 'gleich'">
          <div class="head"><span class="tag note">{{ t.tagNote }}</span>
            @if (place) { <b>{{ where(x) }}</b> } @else if (lines && x.anchor.kind === "file") { <b>{{ x.anchor.lines ? lineText(x.anchor.lines) : t.wholeFile }}</b> }
            <span class="soft">{{ when(x) }}</span></div>
          <div class="text">{{ x.text }}</div>
          @if (now(x); as said) { <div class="mark">{{ said }}</div> }
        </div>
      }
    </ng-template>
  `,
  imports: [TestStatusComponent, SupportOutputComponent, PlanExclusionsComponent, ChallengeComponent, FindingDetailComponent, CycleReportComponent, NgTemplateOutlet, LogoComponent, PathComponent],
  styles: `
    /* The report's own scheme; see the class comment. Kinds: fact = read without AI, ai = sent to or said by an AI,
       you = decided by the user, note = the reviewer's notes, look = not examined and warnings. */
    :host {
      display: block; background: #fff; font: 10.5pt/1.45 "Segoe UI", system-ui, -apple-system, sans-serif;
      -webkit-print-color-adjust: exact; print-color-adjust: exact;
      --ink: #1b2430; --soft: #56606e; --line: #dde3ea; --th: #eef2f6; --zebra: #f7f9fb; --brand: #1e3a5f;
      --fact: #2a7a5f; --fact-bg: #e2f2eb; --fact-ink: #1a5640;
      --ai: #946b0f; --ai-bg: #faf0d7; --ai-ink: #4a3a10;
      --you: #2f5fb3; --you-bg: #e3ebf9; --you-ink: #1d3f80;
      --note: #7a4fb0; --note-bg: #f0e9f8; --note-ink: #4b2d72;
      --look: #c4452c; --look-bg: #fde6df; --look-ink: #8f2e1c;
      --none: #8a929c; --none-bg: #f1f3f5;
      color: var(--ink);
    }
    section { margin-top: 11mm; }
    section.cover { margin-top: 0; break-after: page; }
    section.page { break-before: page; margin-top: 0; }
    .k-fact { --k: var(--fact); --k-bg: var(--fact-bg); --k-ink: var(--fact-ink); }
    .k-ai { --k: var(--ai); --k-bg: var(--ai-bg); --k-ink: var(--ai-ink); }
    .k-you { --k: var(--you); --k-bg: var(--you-bg); --k-ink: var(--you-ink); }
    .k-note { --k: var(--note); --k-bg: var(--note-bg); --k-ink: var(--note-ink); }
    .k-look { --k: var(--look); --k-bg: var(--look-bg); --k-ink: var(--look-ink); }
    /* The word mark on the white above the band, in the colours of the user's file. */
    .cover .logo { height: 13mm; margin: 2mm 0 3mm; }
    .cover .band { background: var(--brand); color: #fff; padding: 14mm 8mm 7mm; }
    .cover .band .brand { font-size: 10pt; letter-spacing: .12em; text-transform: uppercase; color: #b9cde4; font-weight: 700; }
    .cover .band h1 { color: #fff; margin-top: 3mm; }
    .cover .band .path { color: #d7e3f0; margin: 0; }
    .cover .stripe { display: flex; height: 2mm; margin-bottom: 7mm; }
    .cover .stripe i { flex: 1; }
    .s-fact { background: var(--fact); } .s-ai { background: var(--ai); } .s-you { background: var(--you); } .s-note { background: var(--note); }
    h1 { font-size: 26pt; margin: 4mm 0 1mm; overflow-wrap: anywhere; }
    h2 { font-size: 15pt; margin: 0 0 4mm; padding: 1.6mm 3mm; border-radius: 1.5mm; background: var(--k-bg, var(--th)); color: var(--k-ink, var(--ink)); display: flex; align-items: center; gap: 2.5mm; break-after: avoid; }
    h2 .no { display: inline-grid; place-items: center; min-width: 7mm; height: 7mm; padding: 0 1.6mm; border-radius: 3.5mm; background: var(--k, var(--soft)); color: #fff; font-size: 10.5pt; }
    h3 { font-size: 11.5pt; margin: 6mm 0 2mm; break-after: avoid; overflow-wrap: anywhere; }
    p { margin: 0 0 2.5mm; }
    ul { margin: 0 0 3mm; padding-left: 5mm; }
    li { margin: 1mm 0; }
    .path, .mono, .where, pre { font-family: "SF Mono", Menlo, Consolas, monospace; }
    .path { font-size: 9.5pt; color: var(--soft); overflow-wrap: anywhere; }
    .where { font-size: 8.5pt; color: var(--soft); overflow-wrap: anywhere; }
    .where span { margin-right: 3mm; }
    /* A path as a box of its own that wraps at its slashes (decision 28, addendum 3); also in tables whose width follows their content. */
    .place { display: inline-block; max-width: 100%; vertical-align: top; overflow-wrap: anywhere; }
    .fixitem { break-inside: avoid; margin: 0 0 2.5mm; padding-left: 3mm; border-left: 0.6mm solid var(--ai); }
    .fixitem p { margin: 0.8mm 0; }
    .soft { color: var(--soft); }
    .small { font-size: 9pt; color: var(--soft); }
    .banner { margin: 8mm 0 4mm; padding: 4mm 5mm; border-left: 4px solid var(--none); background: var(--none-bg); }
    .banner.go { border-left-color: var(--fact); background: var(--fact-bg); }
    .banner.stop { border-left-color: var(--look); background: var(--look-bg); }
    .banner.look { border-left: 4px dashed var(--look); background: var(--look-bg); }
    .meter { display: flex; height: 2.2mm; border-radius: 1.1mm; overflow: hidden; background: #e6eaef; margin: 1.2mm 0 .4mm; max-width: 90mm; }
    .meter i { display: block; }
    .meter .met { background: var(--fact); } .meter .risk { background: var(--ai); } .meter .notmet { background: var(--look); }
    .legend { font-size: 9pt; margin: 4mm 0 8mm; color: var(--soft); line-height: 2; }
    .toc { line-height: 1.8; }
    table { width: 100%; border-collapse: collapse; margin: 0 0 4mm; font-size: 9.5pt; }
    tr { break-inside: avoid; }
    th, td { text-align: left; vertical-align: top; padding: 1.5mm 2mm; border-bottom: 1px solid var(--line); overflow-wrap: break-word; hyphens: auto; }
    table.facts th { width: 44mm; color: var(--soft); font-weight: 600; hyphens: none; }
    table.list { table-layout: fixed; }
    table.list th { hyphens: none; }
    thead { display: table-header-group; }
    .keep { break-inside: avoid; }
    table.calls th:nth-child(1) { width: 23%; } table.calls th:nth-child(2) { width: 23%; } table.calls th:nth-child(3) { width: 16%; }
    table.calls th:nth-child(4) { width: 12%; } table.calls th:nth-child(5) { width: 15%; }
    .qa { padding: 2mm 0 2.4mm; border-bottom: 1px solid var(--line); font-size: 9.5pt; break-inside: avoid; }
    .qa .q { font-size: 10pt; margin-bottom: .8mm; }
    .qa .st { float: right; color: var(--soft); font-size: 9pt; margin-left: 4mm; }
    .qa .a { display: grid; grid-template-columns: 18mm minmax(0, 1fr); margin: .6mm 0 1mm; }
    .qa .a .val { font-weight: 600; overflow-wrap: break-word; }
    .qa .a.soft .val { font-weight: 400; }
    .qa .lbl { color: var(--soft); font-size: 8.5pt; font-weight: 600; padding-top: .4mm; }
    .qa .ev { margin: .8mm 0 0 18mm; overflow-wrap: break-word; }
    table.points th:nth-child(1) { width: 50%; } table.points th:nth-child(2) { width: 14%; }
    table.parts th:nth-child(1) { width: 26%; } table.parts th:nth-child(3) { width: 12%; }
    table.out th:nth-child(1) { width: 22%; } table.out th:nth-child(2) { width: 14%; } table.out th:nth-child(3) { width: 26%; }
    table.dirs th:nth-child(1) { width: 60%; } table.dirs th:nth-child(2) { width: 15%; }
    table.tight th:nth-child(1) { width: 62%; } table.tight th:nth-child(2) { width: 22%; }
    table.areas th:nth-child(1) { width: 26%; } table.areas th:nth-child(2) { width: 20%; } table.areas th:nth-child(3) { width: 11%; }
    table.list th { background: var(--k-bg, var(--th)); color: var(--k-ink, var(--ink)); font-weight: 600; }
    /* Rows stand directly in the table (no tbody), so every second row is counted by type. */
    table.list tr:nth-of-type(even):not(.warn) td { background: var(--zebra); }
    table.tight td { padding: .6mm 2mm; font-size: 8.5pt; }
    .num { text-align: right; white-space: nowrap; }
    tr.warn td { background: var(--look-bg); }
    .tag { display: inline-block; font-size: 7.5pt; font-weight: 600; padding: 0 1.6mm; border-radius: 2mm; border: 1px solid; vertical-align: 1px; line-height: 1.6; }
    .tag.fact { background: var(--fact-bg); border-color: var(--fact); color: var(--fact-ink); }
    .tag.ai { background: var(--ai-bg); border-color: var(--ai); color: var(--ai-ink); }
    .tag.you, .tag.vg, .tag.zu { background: var(--you-bg); border-color: var(--you); color: var(--you-ink); }
    h2 .tag { font-size: 8pt; margin-left: auto; }
    /* The user's verdicts and decision; not the rule, which ainalyxr only shows. */
    .v { display: inline-block; font-size: 8pt; font-weight: 600; padding: 0 1.8mm; border-radius: 2mm; border: 1px solid var(--none); color: var(--soft); line-height: 1.6; white-space: nowrap; }
    .v-erfuellt, .f-stimmtnicht, .d-darf { background: var(--fact); border-color: var(--fact); color: #fff; }
    .v-nicht, .f-stimmt, .d-darfnicht { background: var(--look); border-color: var(--look); color: #fff; }
    .v-risiko { background: var(--ai); border-color: var(--ai); color: #fff; }
    .v-auto { background: var(--fact-bg); border-color: var(--fact); color: var(--fact-ink); }
    .f-test { background: var(--ai-bg); border-color: var(--ai); color: var(--ai-ink); }
    .v-na, .f-unerheblich { background: var(--none-bg); }
    p.ai, li.ai, td.ai, tr.ai td { color: var(--ai-ink); }
    p.ai { padding-left: 3mm; border-left: 2px solid var(--ai); }
    li.look { color: var(--look-ink); }
    .comment { break-inside: auto; margin-bottom: 6mm; }
    .comment h3 { font-size: 11pt; margin-top: 4mm; }
    .sec { margin: 2mm 0; padding: 1.5mm 3mm; border-left: 3px solid var(--ai); background: var(--ai-bg); break-inside: avoid; color: var(--ai-ink); }
    .sec.l2 { margin-left: 6mm; font-size: 9.5pt; }
    .sec.look { border-left-color: var(--look); background: var(--look-bg); }
    .sec .head { margin-bottom: .8mm; }
    .sec .lines { font-family: "SF Mono", Menlo, monospace; font-size: 8.5pt; color: var(--soft); }
    ul.gaps li { margin: 1.6mm 0; color: var(--look-ink); }
    pre { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 7.8pt; line-height: 1.4; margin: 0 0 4mm; padding: 3mm; background: var(--zebra); border: 1px solid var(--line); }
    div.note { margin: 2mm 0; padding: 1.5mm 3mm; border-left: 3px solid var(--note); background: var(--note-bg); break-inside: avoid; }
    div.note.old { border-left-style: dashed; }
    div.note .head { font-size: 9pt; margin-bottom: .6mm; }
    div.note .head .tag { margin-right: 2mm; }
    div.note .head b { margin-right: 2mm; overflow-wrap: anywhere; }
    div.note .text { white-space: pre-wrap; overflow-wrap: anywhere; }
    div.note .mark { font-size: 9pt; color: var(--look-ink); margin-top: .6mm; }
    .tag.note { background: var(--note-bg); border-color: var(--note); color: var(--note-ink); }
    .warnline { padding: 2mm 3mm; border-left: 3px solid var(--look); background: var(--look-bg); }
    pre .slot { font-style: italic; color: var(--soft); border: 1px dashed var(--soft); border-radius: 1mm; padding: 0 .6mm; }
  `,
})
export class ReportComponent {
  readonly pointRef = pointRef;
  readonly overviewRef = overviewRef;
  readonly planQuestion = planQuestion;
  readonly joinItems = joinItems;
  readonly data = input.required<ReportData>();
  readonly current = T().cycles.current;
  readonly t = T().report;
  readonly fixGroups = fixGroups;
  readonly fixLabels = T().shell.bottom;
  readonly markLabels = T().shell.mark;
  readonly start = T().start;
  readonly newDeviation = T().review.newDeviation;

  readonly label = computed(() => projectLabel(this.data().summary.root));
  readonly frame = computed(() => frameLine(this.data().summary));
  readonly gaps = computed(() => notExamined(this.data()));
  readonly applying = computed(() => this.data().summary.classification?.points.filter((p) => p.applies) ?? []);
  readonly anyWhy = computed(() => this.applying().some((p) => p.why.trim() !== ""));

  readonly groups = GROUPS;
  readonly groups_ = computed(() => noteGroups(this.data().summary.notes.list));
  readonly titles = computed<Readonly<Record<string, string>>>(() => Object.fromEntries([
    ...(this.data().summary.classification?.rows ?? []).map((r) => [r.id, r.title]),
    ...(this.review()?.points ?? []).map((p) => [p.id, p.question]),
  ]));
  /** The check points and the decision; null before the classification is laid down. */
  readonly review = computed(() => this.data().summary.review?.view ?? null);
  readonly rule = computed(() => { const v = this.review(); return v ? ruleLines(v) : { head: "", counts: "" }; });
  /** The mandatory points by verdict as a bar; open, automatic and not applicable stay the grey ground. */
  readonly meter = computed(() => ruleMeter(this.review()?.rule.counts ?? null));
  /** A section's number, drawn apart from its title; null for an appendix. */
  readonly no = (title: string): string | null => sectionNumber(title).no;
  readonly head = (title: string): string => sectionNumber(title).text;
  readonly role = computed(() => roleText(this.review()?.need ?? "normal"));
  readonly guidance = computed(() => guidanceReport(this.data().summary.split));
  readonly sheet = computed(() => { const [v, c] = [this.review(), this.data().summary.classification]; return v && c ? sheetOf(v, this.data().summary, c) : []; });
  readonly challenge = T().cycles.challenge;
  readonly latestChallenge = (f: FindingView) => f.challenges?.findLast((a) => a.status !== "late");
  readonly dismissed = computed(() => (this.review()?.findings ?? []).filter((x) => x.v === "stimmtnicht" || x.v === "unerheblich"));
  readonly openFindings = computed(() => (this.review()?.findings ?? []).filter(onSheet));
  readonly ruleText = ruleText();
  readonly ruleLimits = computed(() => ruleLimits(guidanceState(this.data().summary.split)));
  readonly decision = decisionLabel;
  readonly verdict = verdictLabel;
  readonly findingLabel = findingLabel;
  readonly dev = deviationText;
  readonly callStatus = callStatus;
  readonly placeStatus = placeStatus;
  readonly ok = placeOk;
  /** In the report, what happened; what one can do belongs to the app. */
  readonly says = (x: PlaceCheck) => placeSays(x, "finding");
  readonly saysFollowUp = (x: PlaceCheck) => placeSays(x, "followup");
  readonly tf = T().followups;
  followUpsOf(id: string): FollowUpView[] {
    return itemsAt(this.data().summary.review?.followUps ?? [], anchorKeyOf({ kind: "befund", finding: id }));
  }
  asFollowUps(list: unknown): FollowUpView[] {
    return list as FollowUpView[];
  }
  readonly projectPlace: NotePlace = { kind: "project" };
  readonly places = Object.fromEntries((["L1", "L2", "L3", "L4", "L5", "L7", "L8"] as const).map((key) => [key, { kind: "overview", key }])) as Record<"L1" | "L2" | "L3" | "L4" | "L5" | "L7" | "L8", NotePlace>;
  readonly lineText = linesText;
  readonly nowText = nowLabel;
  readonly n = num;
  readonly usageModel = usageModel;
  readonly dirOut = dirOut;
  readonly date = dateText;
  readonly run = runText;
  readonly files = filesText;
  readonly loc = locationText;
  readonly locs = locationsText;
  /** The ticked extensions; files without one are named in words, never as an empty entry. */
  extList(extensions: readonly string[]): string {
    return extensions.map((e) => e || this.t.gaps.noExtension).join(", ");
  }
  readonly contra = contradictionsText;
  /** Contradictions that count; those the user marked irrelevant stand apart (decision 85). */
  openContradictions(r: { contradictions: Contradiction[] }): Contradiction[] {
    return r.contradictions.filter((c) => !c.marked);
  }
  markedLayers(r: { contradictions: Contradiction[] }): number {
    return r.contradictions.filter((c) => c.marked && c.kind === "schicht").length;
  }
  markedContradictions(r: { contradictions: Contradiction[] }): Contradiction[] {
    return r.contradictions.filter((c) => c.marked);
  }
  readonly range = rangeText;
  readonly value = valueText;
  readonly name = envName;
  readonly cut = pieces;
  readonly status = (row: { status: Parameters<typeof rowStatus>[0] }) => rowStatus(row.status);
  readonly tag = (kind: keyof typeof TAGS) => TAGS[kind];

  /** The notes at a place, in the order of their lines and dates. */
  at(place: NotePlace): NoteView[] {
    return sortedNotes(this.data().summary.notes.list.filter((n) => isAt(n.anchor, place)));
  }
  classPlace(id: string): NotePlace {
    return { kind: "classification", id };
  }
  pointPlace(id: string): NotePlace {
    return { kind: "point", id };
  }
  filePlace(path: string): NotePlace {
    return { kind: "file", path };
  }
  asNotes(list: unknown): NoteView[] {
    return Array.isArray(list) ? (list as NoteView[]) : [];
  }
  where(n: NoteView): string {
    return placeText(n.anchor, this.titles());
  }
  when(n: NoteView): string {
    return dateLine(n);
  }
  now(n: NoteView): string {
    return nowText(n);
  }

  promptTitle(key: string): string {
    return this.data().prompts.find((p) => p.key === key)?.title ?? key;
  }
  rowsOf(group: string) {
    return this.data().summary.classification?.rows.filter((row) => row.group === group) ?? [];
  }
  task(component: string | undefined): string {
    return (this.data().overview?.answer.L6 ?? []).filter((x) => x.komponente === component).map((x) => x.aufgabe).join(" ") || this.t.notNamed;
  }
}
