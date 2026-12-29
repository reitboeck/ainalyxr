import { InlineActionDirective } from "./inline-action.directive.js";
import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output, signal } from "@angular/core";
import { joinItems } from "./sentences.js";
import { PathComponent } from "./path.component.js";
import { STATEMENT_KINDS, tokens, type Overview, type SplitChange, type StatementKind, type StatementView, type Summary } from "./api.js";
import type { Jump } from "./overview.component.js";
import { T } from "./i18n/index.js";
import { dateText } from "./review.js";
import { acceptCount, behaviourIn, conflictsAt, fileState, groupLosing, kindGroups, kindNeedsReason, outsideCounts, rangeText, sectionStarts, sortTakeable, toClarify, undecidedBlockers, type KindGroup } from "./split.js";

/** One open text field: a reason or a question, for one statement or file. */
type Editing =
  | { what: "kind"; id: string; kind: StatementKind; select: HTMLSelectElement; was: StatementKind }
  | { what: "strike"; id: string }
  | { what: "question"; id: string }
  | { what: "exclude"; path: string };

/**
 * The guidance split into statements, at GD0 (stage 2, decision 69). Nothing is decided here: every click is a change the service
 * accepts or refuses, and a split by a model is only asked for; the app's question with the
 * estimate and the prompt follows before anything is sent.
 */
@Component({
  selector: "av-split",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InlineActionDirective, PathComponent],
  styles: `
    :host { display: block; }
    .box { background: var(--panel); border: 1px solid var(--line); border-radius: 9px; padding: 10px 14px; margin: 10px 0; }
    h3 { font-size: 13.5px; margin: 0 0 6px; }
    h4 { font-size: 12.5px; margin: 12px 0 4px; }
    h5 { font-size: 12px; margin: 8px 0 2px; color: var(--soft); font-weight: 600; }
    p { margin: 0 0 6px; max-width: 96ch; }
    a { color: var(--link); cursor: pointer; } a:hover { text-decoration: underline; }
    .soft { color: var(--soft); } .small { font-size: 12.5px; } .mono { font-family: var(--mono); font-size: 12px; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); border-radius: 0 8px 8px 0; padding: 7px 12px; margin: 8px 0; max-width: 96ch; font-size: 13px; }
    .ok { background: var(--fact); border-left: 3px solid var(--fact-rule); border-radius: 0 8px 8px 0; padding: 7px 12px; margin: 8px 0; max-width: 96ch; font-size: 13px; }
    table { border-collapse: collapse; font-size: 12.5px; margin: 4px 0 6px; }
    th, td { text-align: left; padding: 3px 10px 3px 0; vertical-align: baseline; }
    th { color: var(--soft); font-weight: 600; }
    td.n, th.n { text-align: right; font-variant-numeric: tabular-nums; }
    .ways { display: flex; gap: 8px; flex-wrap: wrap; align-items: baseline; margin: 8px 0 4px; }
    button { font-size: 12.5px; padding: 2px 10px; }
    .stm { border: 1px solid var(--line); border-radius: 8px; padding: 6px 10px; margin: 4px 0; background: var(--bg); }
    .stm.struck { opacity: .6; }
    .stm.struck .quote { text-decoration: line-through; }
    .stm .head { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; font-size: 12.5px; }
    .stm .id { font: 600 12px var(--mono); }
    .quote { font-family: var(--mono); font-size: 12px; white-space: pre-wrap; overflow-wrap: anywhere; margin: 3px 0; }
    .tag { flex: none; display: inline-block; padding: 0 7px; border-radius: 99px; font-size: 10.5px; font-weight: 650; white-space: nowrap; }
    .tag.ai { color: var(--ai-edge); border: 1px solid var(--ai-rule); background: var(--ai); }
    .tag.fact { color: var(--fact-edge); border: 1px solid var(--fact-rule); background: var(--fact); }
    .tag.must { color: var(--look-edge); border: 1px solid var(--look-rule); background: var(--look); }
    .tag.bad { color: var(--look-edge); border: 1px dashed var(--look-rule); }
    .tag.plain { color: var(--soft); border: 1px solid var(--line); }
    .line { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; font-size: 12.5px; margin-top: 3px; }
    .line select { font-size: 12px; }
    .past { font-size: 12px; color: var(--soft); margin-top: 3px; }
    .past.look { color: var(--look-edge); }
    .why { display: flex; gap: 8px; margin-top: 5px; flex-wrap: wrap; }
    .why input { flex: 1 1 300px; font-size: 12.5px; padding: 3px 8px; background: var(--bg); }
    ul { margin: 2px 0 6px; padding-left: 20px; font-size: 12.5px; }
    .clarify { background: var(--look); border-left: 3px solid var(--look-rule); border-radius: 0 8px 8px 0; padding: 6px 12px 8px; margin: 8px 0 10px; max-width: 110ch; }
    .clarify h4 { margin-top: 2px; }
    .group { border-top: 1px solid var(--line); padding: 6px 0; }
    .ghead { display: flex; gap: 12px; align-items: baseline; flex-wrap: wrap; font-size: 12.5px; }
    .gtoggle { color: var(--text); text-decoration: none; }
    .ghead select { font-size: 12px; margin-left: 4px; }
    .stm .row { cursor: pointer; flex-wrap: nowrap; min-width: 0; }
    .stm .row .place { overflow-wrap: normal; }
    .stm .row .brief { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--mono); font-size: 12px; color: var(--soft); }
    .stm.open .row .brief { display: none; }
    .stm { padding: 3px 10px; margin: 2px 0; }
    .stm.open { padding: 6px 10px; }
    .req { font-size: 13px; margin: 3px 0; }
    .ev { font-size: 11.5px; color: var(--soft); margin-right: 6px; }
    td.dec { min-width: 18ch; }
    td.role { min-width: 34ch; max-width: 64ch; }
    .acts { margin-top: 2px; }
  `,
  template: `
    <div class="box">
      <h3>{{ t.title }}</h3>
      @if (split().view; as v) {
        @if (v.accepted; as a) {
          @if (v.current) { <div class="ok">{{ t.accepted(date(a.at), a.ids.length) }}</div> }
          @else { <div class="warn">{{ t.stale(a.stale.join("; ")) }}</div> }
          <div class="ways"><button (click)="alter.emit({ withdraw: true })">{{ t.withdraw }}</button>
            <span class="soft small">{{ t.acceptedLocked }}</span></div>
        } @else {
          <p class="small">{{ t.intro }}</p>
        }

        @if (!locked() && (clarify().length > 0 || otherBlockers().length > 0 || undecided() > 0)) {
          <div class="clarify">
            <h4>{{ t.clarifyTitle(clarify().length + otherBlockers().length + undecided()) }}</h4>
            @if (undecided() > 0) { <div class="small">{{ t.undecidedLine(undecided()) }}</div> }
            @for (b of otherBlockers(); track $index) { <div class="small">{{ b }}</div> }
            @if (needsTragend()) { <div class="small"><a avAction (click)="openKind('verhalten')">{{ t.openBehaviour }}</a></div> }
            @for (c of clarify(); track c.s.id) {
              <div class="stm">
                <div class="head">
                  <span class="id">{{ c.s.id }}</span>
                  <a avAction class="mono place" (click)="open.emit({ path: c.s.file, line: c.at ?? c.s.lines[0] })"><av-path [path]="c.s.file" />:{{ range(c.s.lines) }}</a>
                  @if (c.s.must) { <span class="tag must">{{ t.must }}</span> }
                </div>
                @if (c.s.requirement) { <div class="req"><span class="tag ai" [title]="t.requirementHint">{{ t.requirement }}</span> {{ c.s.requirement }}</div> }
                <div class="quote">@if (c.s.requirement) { <span class="ev">{{ t.evidence }}:</span> }{{ c.s.quote }}</div>
                <div class="small">{{ c.span !== null ? t.clarifyMoved(range(c.s.lines), range(c.span)) : c.s.inStandard && c.s.status === "bad_file" ? t.clarifyNoFile : t.clarifyMissing(range(c.s.lines)) }}</div>
                <div class="line">
                  @if (c.at !== null && c.span !== null) { <button (click)="alter.emit({ place: { id: c.s.id, line: c.at } })">{{ t.bindTo(range(c.span)) }}</button> }
                  <a avAction (click)="edit({ what: 'strike', id: c.s.id })">{{ t.strike }}</a>
                  @if (c.at === null) { · <a avAction [class.soft]="running()" (click)="running() || ask.emit(c.s.file)">{{ t.splitFileAgain }}</a> }
                </div>
                @if (isEditing({ what: 'strike', id: c.s.id })) {
                  <div class="why"><input [value]="text()" (input)="text.set(val($event))" (keydown.enter)="save()" maxlength="1000" [placeholder]="t.strikePlaceholder" [attr.aria-label]="t.strike" />
                    <button [disabled]="text().trim() === ''" (click)="save()">{{ t.take }}</button><button (click)="cancel()">{{ t.cancel }}</button></div>
                }
              </div>
            }
          </div>
        }

        <h4>{{ t.sortTitle }}</h4>
        <p class="small">{{ t.sortIntro }}</p>
        <table>
          <tr><th>{{ t.files }}</th><th>{{ t.lines }}</th><th>{{ t.colRole }}</th><th>{{ t.colDecision }}</th></tr>
          @for (f of v.files; track f.path) {
            <tr>
              <td><a avAction class="mono place" (click)="open.emit({ path: f.path, line: 1 })"><av-path [path]="f.path" /></a>
                @if (f.known) { <span class="tag plain" [title]="t.knownHint">{{ t.known }}</span> }</td>
              <td class="n">{{ f.lines }}</td>
              <td class="small role">
                @if (f.sorted; as so) {
                  <span class="tag ai">{{ t.conflictTag }}</span> {{ t.roles[so.role] }}, <b>{{ so.steers ? t.steers : t.steersNot }}</b>
                  <div class="past">{{ so.reason }}</div>
                  @if (so.cut; as cut) { <div class="past">{{ t.sortCutSeen(cut[0], cut[1]) }}</div> }
                  @if (so.stale) { <div class="past look">{{ t.sortStale }}</div> }
                } @else { <span class="soft">{{ t.notSorted }}</span> }
              </td>
              <td class="small dec">
                @switch (state(f)) {
                  @case ("kept") {
                    <b>{{ t.decidedKept }}</b>
                    @if (!locked()) { <div class="acts"><a avAction (click)="alter.emit({ keep: { path: f.path, on: false } })">{{ t.dropDecision }}</a> · <a avAction (click)="edit({ what: 'exclude', path: f.path })">{{ t.exclude }}</a></div> }
                  }
                  @case ("excluded") {
                    <span class="soft">{{ t.excluded(f.excluded?.reason ?? "") }}</span>
                    @if (!locked()) { <div class="acts"><a avAction (click)="alter.emit({ exclude: { path: f.path, reason: null } })">{{ t.dropDecision }}</a> · <a avAction (click)="alter.emit({ keep: { path: f.path, on: true } })">{{ t.keep }}</a></div> }
                  }
                  @default {
                    <span class="past look">{{ t.decidedOpen }}</span>
                    @if (!locked()) { <div class="acts"><a avAction (click)="alter.emit({ keep: { path: f.path, on: true } })">{{ t.keep }}</a> · <a avAction (click)="edit({ what: 'exclude', path: f.path })">{{ t.exclude }}</a></div> }
                  }
                }
              </td>
            </tr>
            @if (isEditing({ what: 'exclude', path: f.path })) {
              <tr><td colspan="4"><div class="why"><input [value]="text()" (input)="text.set(val($event))" (keydown.enter)="save()" maxlength="1000" [placeholder]="t.excludePlaceholder" [attr.aria-label]="t.exclude" />
                <button [disabled]="text().trim() === ''" (click)="save()">{{ t.take }}</button><button (click)="cancel()">{{ t.cancel }}</button></div></td></tr>
            }
          }
        </table>
        @if (v.sort; as so) {
          <p class="soft small">{{ t.sortAt(date(so.at), so.files) }}</p>
          @if (so.unseen.length) { <p class="past">{{ t.sortUnseen(joinItems(so.unseen)) }}</p> }
        }
        @if (!locked()) {
          <div class="ways">
            @if (takeable().length > 0) { <button class="primary" (click)="alter.emit({ takeSort: true })">{{ t.takeSort(takeable().length) }}</button> }
            <button [class.primary]="takeable().length === 0 && undecided() > 0" [disabled]="running() || !split().sortAsk" (click)="askSort.emit()">{{ t.askSort }}</button>
            <a avAction class="small" (click)="prompt.emit('sort')">{{ seePrompt }}</a>
          </div>
          @if (takeable().length > 0) { <p class="soft small">{{ t.takeSortHint }}</p> }
          @if (split().sortAsk; as sa) {
            <p class="soft small">{{ t.sortWithAi(tokens(sa.estimate.inputTokens), tokens(sa.estimate.outputTokens), sa.files.length) }}</p>
            @if (sa.cut.length) { <p class="soft small">{{ t.sortCut(sa.cut.join(", ")) }}</p> }
            @if (sa.fit !== "fits") { <p class="past look">{{ t.tooLarge }}</p> }
          }
        }

        <h4>{{ t.splitTitle }}</h4>
        @if (kept().length === 0) { <p class="soft small">{{ t.noneKept }}</p> }
        @else {
          <table>
            <tr><th>{{ t.file }}</th><th class="n">{{ t.lines }}</th><th class="n">{{ t.statements }}</th><th class="n">{{ t.uncovered }}</th><th></th><th></th></tr>
            @for (f of kept(); track f.path) {
              <tr>
                <td><a avAction class="mono place" (click)="open.emit({ path: f.path, line: 1 })"><av-path [path]="f.path" /></a></td>
                <td class="n">{{ f.lines }}</td>
                <td class="n">{{ f.statements }}</td>
                <td class="n">@if (f.splitAt) { {{ f.uncoveredLines }} }</td>
                <td class="small">@if (f.splitAt && f.uncovered.length) { {{ t.uncoveredAt(f.uncoveredLines) }}@for (r of f.uncovered.slice(0, 6); track $index) {@if ($index > 0) {,} <a avAction class="mono" (click)="open.emit({ path: f.path, line: r[0] })">{{ range(r) }}</a>}@if (f.uncovered.length > 6) {, …} }</td>
                <td class="small">
                  @if (!f.splitAt) { <span class="soft">{{ t.notSplit }}</span> } @else if (f.changedSinceSplit) { <span class="past look">{{ t.changedSinceSplit }}</span> }
                  @if (!locked()) {
                    @if (!f.splitAt || f.changedSinceSplit) { · }<a avAction [class.soft]="running()" (click)="running() || ask.emit(f.path)">{{ t.askOne }}</a>
                  }
                </td>
              </tr>
            }
          </table>
          <p class="soft small">{{ t.uncoveredHint }}</p>
        }

        @if (!locked() && kept().length > 0) {
          <div class="ways">
            <button [class.primary]="undecided() === 0" [disabled]="running()" (click)="ask.emit(null)">{{ t.askAll }}</button>
            <a avAction class="small" (click)="prompt.emit('split')">{{ seePrompt }}</a>
          </div>
          <p class="soft small">{{ t.withAi(tokens(split().ask.estimate.inputTokens), tokens(split().ask.estimate.outputTokens)) }} {{ t.replaces }}</p>
          @if (split().ask.fit !== "fits") { <p class="past look">{{ t.tooLarge }}</p> }
          @if (split().ask.cut.length) { <p class="past look">{{ t.cut(split().ask.cut.join(", ")) }}</p> }
        }
        @if (running()) { <p class="small">{{ t.running }}</p> }

        @if (v.runs.length) {
          <h4>{{ t.runs }}</h4>
          <ul>@for (r of v.runs; track $index) {
            <li>{{ t.run(date(r.at), r.by === "ki" ? t.byAi : t.byWords, r.count, fileCount(r.files)) }}
              @if (r.unseen.length) { <div class="past">{{ t.unseen(joinItems(r.unseen)) }}</div> }</li>
          }</ul>
        }
        @if (v.replaced) { <p class="soft small">{{ t.replaced(v.replaced) }}</p> }

        <h4>{{ t.statements }}</h4>
        @if (v.statements.length === 0) { <p class="soft small">{{ t.noStatements }}</p> }
        @else { <p class="small">{{ t.kindsExplain(need()) }}</p> }
        @if (legacy() > 0) { <p class="past look">{{ t.legacy(legacy()) }}</p> }
        @for (o of outside(); track o.file) { <p class="soft small">{{ o.why === "excluded" ? t.outsideExcluded(o.n, o.file) : o.why === "undecided" ? t.outsideUndecided(o.n, o.file) : t.outsideNotGuidance(o.n, o.file) }}</p> }

        @for (g of kindGroups(); track g.kind) {
          <div class="group" [id]="'kind-' + g.kind">
            <div class="ghead">
              <a avAction class="gtoggle" (click)="toggleKind(g.kind)" [attr.aria-expanded]="isOpen(g.kind)">{{ isOpen(g.kind) ? "▾" : "▸" }} <b>{{ t.kinds[g.kind] }}</b></a>
              <span class="soft">{{ t.groupCount(g.live, g.must, g.tragend, g.struck) }}</span>
              @if (!locked() && g.live > 0) {
                <label class="soft">{{ t.groupTo }}
                  <select [value]="g.kind" (change)="pickGroup(g, $event)">
                    @for (k of kinds; track k) { <option [value]="k" [selected]="k === g.kind">{{ t.kinds[k] }}</option> }
                  </select></label>
              }
            </div>
            @if (groupEditing(); as ge) { @if (ge.from === g.kind) {
              <div class="why"><span class="small">{{ t.groupReason(ge.losing, t.kinds[ge.to]) }}</span>
                <input [value]="text()" (input)="text.set(val($event))" (keydown.enter)="saveGroup()" maxlength="1000" [placeholder]="t.kindReasonPlaceholder" [attr.aria-label]="t.groupReason(ge.losing, t.kinds[ge.to])" />
                <button [disabled]="text().trim() === ''" (click)="saveGroup()">{{ t.take }}</button><button (click)="cancelGroup()">{{ t.cancel }}</button></div>
            } }
            @if (isOpen(g.kind)) {
              @for (s of g.items; track s.id) {
                @if (starts().has(s.id)) {
                  <h5>{{ s.file }}{{ s.section ? " › " + s.section : "" }}
                    @if (!locked() && g.kind === "verhalten") { @if (behaviour(sectionItems(g, s)); as b) { @if (b.total > 0) {
                      <span class="soft small" [title]="t.tragendHint">
                        @if (b.marked < b.total) { <a avAction (click)="alter.emit({ tragendSection: { file: s.file, section: s.section, on: true } })">{{ t.sectionTragend(b.total) }}</a> }
                        @if (b.marked > 0) { @if (b.marked < b.total) { · } <a avAction (click)="alter.emit({ tragendSection: { file: s.file, section: s.section, on: false } })">{{ t.sectionNotTragend }}</a> }
                      </span> } } }
                  </h5>
                }
                <div class="stm" [class.struck]="s.struck" [class.open]="isRow(s.id)">
                  <div class="head row" (click)="toggleRow(s.id)">
                    <span class="id">{{ s.id }}</span>
                    @if (s.must) { <span class="tag must">{{ t.must }}</span> }
                    @if (s.tragend) { <span class="tag plain">{{ t.tragend }}</span> }
                    @if (s.by !== "ki") { <span class="tag plain" [attr.title]="t.byWordsHint">{{ t.byWords }}</span> }
                    <a avAction class="mono place" (click)="$event.stopPropagation(); open.emit({ path: s.file, line: s.nowAt ?? s.lines[0] })"><av-path [path]="s.file" />:{{ range(s.lines) }}</a>
                    @if (!s.found) { <span class="tag bad">{{ t.notAtLine }}</span> }
                    @if (s.placeChanged) { <span class="tag plain" [title]="t.placeChangedHint(range(s.proposedLines))">{{ t.placeChanged }}</span> }
                    @if (s.fileChanged) { <span class="past look">{{ t.fileChanged }}</span> }
                    <span class="brief">{{ s.requirement || s.quote }}</span>
                  </div>
                  @if (isRow(s.id)) {
                @if (s.requirement) { <div class="req"><span class="tag ai" [title]="t.requirementHint">{{ t.requirement }}</span> {{ s.requirement }}</div> }
                <div class="quote">@if (s.requirement) { <span class="ev">{{ t.evidence }}:</span> }{{ s.quote }}</div>
                @for (c of conflicts(s); track $index) {
                  <div class="past look"><span class="tag ai">{{ t.conflictTag }}</span> {{ t.conflict(c.text) }}
                    <div>{{ t.conflictPlaces }}: @for (p of c.places; track $index) { {{ $index > 0 ? ", " : "" }}<span class="mono place"><av-path [path]="p.label" />@if (p.mark) { ({{ p.mark }}) }</span> }</div>
                    @if (c.stale) { <div>{{ t.conflictStale }}</div> }
                    <div class="soft">{{ t.conflictLimit }}</div></div>
                }
                @if (s.sameIn.length) { <div class="past">{{ t.sameIn(s.sameIn.join(", ")) }}</div> }
                @if (s.struck; as x) {
                  <div class="past">{{ t.struck(x.reason) }}@if (!locked()) { · <a avAction (click)="alter.emit({ strike: { id: s.id, reason: null } })">{{ t.unstrike }}</a> }</div>
                } @else {
                  <div class="line">
                    <label>{{ t.kind }}
                      <select [value]="s.kind" [disabled]="locked()" (change)="pickKind(s, $event)">
                        @for (k of kinds; track k) { <option [value]="k" [selected]="k === s.kind">{{ t.kinds[k] }}</option> }
                      </select></label>
                    @if (s.kind !== s.proposedKind) { <span class="soft">{{ t.proposed(t.kinds[s.proposedKind]) }}</span> }
                    @if (s.kind === "verhalten") {
                      <label [title]="t.tragendHint"><input type="checkbox" [checked]="s.tragend" [disabled]="locked()" (change)="alter.emit({ tragend: { id: s.id, on: checked($event) } })" /> {{ t.tragend }}</label>
                    }
                    @if (!locked()) { <a avAction (click)="edit({ what: 'strike', id: s.id })">{{ t.strike }}</a> }
                  </div>
                  @if (s.kindReason) { <div class="past">{{ t.kindReason(s.kindReason) }}</div> }
                  @if (isEditing({ what: 'kind', id: s.id })) {
                    <div class="why"><input [value]="text()" (input)="text.set(val($event))" (keydown.enter)="save()" maxlength="1000" [placeholder]="t.kindReasonPlaceholder" [attr.aria-label]="t.kind" />
                      <button [disabled]="text().trim() === ''" (click)="save()">{{ t.take }}</button><button (click)="cancel()">{{ t.cancel }}</button></div>
                  }
                  @if (isEditing({ what: 'strike', id: s.id })) {
                    <div class="why"><input [value]="text()" (input)="text.set(val($event))" (keydown.enter)="save()" maxlength="1000" [placeholder]="t.strikePlaceholder" [attr.aria-label]="t.strike" />
                      <button [disabled]="text().trim() === ''" (click)="save()">{{ t.take }}</button><button (click)="cancel()">{{ t.cancel }}</button></div>
                  }
                  <div class="line"><span class="soft">{{ t.question }}:</span> <span>{{ s.question }}</span>
                    @if (!locked()) { <a avAction (click)="edit({ what: 'question', id: s.id }, s.question)">{{ t.editQuestion }}</a>
                      @if (s.questionChanged) { · <a avAction (click)="alter.emit({ question: { id: s.id, text: null } })">{{ t.resetQuestion }}</a> } }</div>
                  @if (isEditing({ what: 'question', id: s.id })) {
                    <div class="why"><input [value]="text()" (input)="text.set(val($event))" (keydown.enter)="save()" maxlength="1000" [placeholder]="t.questionPlaceholder" [attr.aria-label]="t.question" />
                      <button [disabled]="text().trim() === ''" (click)="save()">{{ t.take }}</button><button (click)="cancel()">{{ t.cancel }}</button></div>
                  }
                }
                    @if (s.placeChanged && !locked()) { <div class="past">{{ t.placeChangedHint(range(s.proposedLines)) }} · <a avAction (click)="alter.emit({ place: { id: s.id, line: null } })">{{ t.placeBack }}</a></div> }
                  }
                </div>
              }
            }
          </div>
        }
        @if (!v.accepted) {
          @if (v.blockers.length) {
            <div class="warn">{{ t.blockers }}<ul>@for (b of v.blockers; track $index) { <li>{{ b }}</li> }</ul>
              @if (needsTragend()) { <div><a avAction (click)="openKind('verhalten')">{{ t.openBehaviour }}</a></div> }</div>
          } @else {
            <p class="small">{{ t.acceptHint(count().n, count().must) }}</p>
          }
          <div class="ways"><button class="primary" [disabled]="v.blockers.length > 0" (click)="alter.emit({ accept: true })">{{ t.accept }}</button></div>
        }
      } @else {
        <div class="warn">{{ split().error ?? t.notShown }}</div>
      }
    </div>
  `,
})
export class SplitComponent {
  readonly joinItems = joinItems;
  readonly split = input.required<NonNullable<Summary["split"]>>();
  /** A split by a model is running for this project. */
  readonly running = input(false);
  /** The overview, for the contradictions it names at a statement; null without one (decision 74). */
  readonly overview = input<Overview | null>(null);

  /** Not named "change": native change events would arrive here too. */
  readonly alter = output<SplitChange>();
  /** A split by a model of one guidance file, or of all (null); the app asks before anything is sent. */
  readonly ask = output<string | null>();
  /** A classification by a model of the root's Markdown files (decision 83); the app asks before anything is sent. */
  readonly askSort = output<void>();
  readonly open = output<Jump>();
  readonly prompt = output<"sort" | "split">();

  readonly t = T().split;
  readonly seePrompt = T().review.point.seePrompt;
  readonly kinds = STATEMENT_KINDS;
  readonly tokens = tokens;
  readonly date = dateText;
  readonly range = rangeText;

  readonly need = computed(() => this.split().view?.need ?? "normal");
  /** Bundled by kind, in the standard only (decision 80). */
  readonly kindGroups = computed(() => { const v = this.split().view; return v ? kindGroups(v) : []; });
  readonly outside = computed(() => { const v = this.split().view; return v ? outsideCounts(v) : []; });
  readonly clarify = computed(() => { const v = this.split().view; return v ? toClarify(v) : []; });
  /** Files without the user's decision (decision 83); the table names them, the top counts them once. */
  readonly undecided = computed(() => { const v = this.split().view; return v ? undecidedBlockers(v).length : 0; });
  /** Blockers that are not about one statement's place or an open file: those stand in `clarify` or are counted once. */
  readonly otherBlockers = computed(() => {
    const v = this.split().view;
    if (!v) return [];
    const ids = this.clarify().map((c) => c.s.id + ":");
    const open = new Set(undecidedBlockers(v));
    return v.blockers.filter((b) => !open.has(b) && !ids.some((id) => b.startsWith(id)));
  });
  readonly state = fileState;
  readonly kept = computed(() => (this.split().view?.files ?? []).filter((f) => fileState(f) === "kept"));
  readonly takeable = computed(() => { const v = this.split().view; return v ? sortTakeable(v) : []; });
  readonly starts = computed(() => new Set(this.kindGroups().flatMap((g) => [...sectionStarts(g.items)])));
  sectionItems(g: KindGroup, s: StatementView): StatementView[] {
    return g.items.filter((x) => x.file === s.file && x.section === s.section);
  }
  /** Which kinds are open; all start closed, so that a long split is one line per kind. */
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly openKinds = signal<ReadonlySet<StatementKind>>(new Set());
  readonly openRows = signal<ReadonlySet<string>>(new Set());
  toggleKind(kind: StatementKind): void {
    const next = new Set(this.openKinds());
    if (next.has(kind)) next.delete(kind); else next.add(kind);
    this.openKinds.set(next);
  }
  isOpen(kind: StatementKind): boolean { return this.openKinds().has(kind); }
  toggleRow(id: string): void {
    const next = new Set(this.openRows());
    if (next.has(id)) next.delete(id); else next.add(id);
    this.openRows.set(next);
  }
  isRow(id: string): boolean { return this.openRows().has(id); }

  /** A change of a whole kind waiting for its reason, because mandatory points would fall away. */
  readonly groupEditing = signal<{ from: StatementKind; to: StatementKind; losing: number; select: HTMLSelectElement } | null>(null);
  pickGroup(g: KindGroup, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const to = select.value as StatementKind;
    this.cancelGroup();
    if (to === g.kind) return;
    const losing = groupLosing(g.items, to, this.need());
    if (losing > 0) { this.text.set(""); this.groupEditing.set({ from: g.kind, to, losing, select }); return; }
    select.value = g.kind;
    this.alter.emit({ kindGroup: { from: g.kind, to } });
  }
  saveGroup(): void {
    const e = this.groupEditing();
    const reason = this.text().trim();
    if (!e || reason === "") return;
    this.cancelGroup();
    this.alter.emit({ kindGroup: { from: e.from, to: e.to, reason } });
  }
  cancelGroup(): void {
    const e = this.groupEditing();
    if (e) e.select.value = e.from;
    this.groupEditing.set(null);
  }
  readonly behaviour = behaviourIn;
  readonly conflicts = (s: StatementView) => conflictsAt(s, this.overview());
  /** Statements an earlier version proposed without AI; they stay until their file is split anew (decision 78). */
  readonly legacy = computed(() => (this.split().view?.statements ?? []).filter((s) => s.by !== "ki" && s.inStandard).length);
  /** At normal need a behaviour statement must be load-bearing before acceptance: the way there, from "To clarify" and from the blockers above the button. */
  readonly needsTragend = computed(() => this.need() === "normal" && this.kindGroups().some((g) => g.kind === "verhalten" && g.live > 0 && g.tragend === 0));
  openKind(kind: StatementKind): void {
    const next = new Set(this.openKinds());
    next.add(kind);
    this.openKinds.set(next);
    // After the render: the group sits further down, below the list of files.
    setTimeout(() => this.host.nativeElement.querySelector(`#kind-${kind}`)?.scrollIntoView({ block: "start" }));
  }
  readonly count = computed(() => acceptCount({ statements: this.split().view?.statements ?? [] }));
  /** The service refuses every change but taking the acceptance back while it stands. */
  readonly locked = computed(() => (this.split().view?.accepted ?? null) !== null);

  readonly editing = signal<Editing | null>(null);
  readonly text = signal("");

  edit(e: Editing, start = ""): void {
    this.cancel();
    this.text.set(start);
    this.editing.set(e);
  }
  isEditing(e: { what: Editing["what"]; id?: string; path?: string }): boolean {
    const x = this.editing();
    return x !== null && x.what === e.what && ("id" in x ? x.id === e.id : x.path === e.path);
  }
  pickKind(s: StatementView, event: Event): void {
    const kind = (event.target as HTMLSelectElement).value as StatementKind;
    const need = this.split().view?.need ?? "normal";
    this.cancel();
    if (kind === s.kind) return;
    if (kindNeedsReason(s, kind, need)) {
      // The select shows the new kind while the reason is asked; cancelling puts it back.
      const select = event.target as HTMLSelectElement;
      select.value = kind;
      this.edit({ what: "kind", id: s.id, kind, select, was: s.kind });
      return;
    }
    this.editing.set(null);
    this.alter.emit({ kind: { id: s.id, kind } });
  }
  save(): void {
    const e = this.editing();
    const text = this.text().trim();
    if (!e || text === "") return;
    this.cancel();
    if (e.what === "kind") this.alter.emit({ kind: { id: e.id, kind: e.kind, reason: text } });
    else if (e.what === "strike") this.alter.emit({ strike: { id: e.id, reason: text } });
    else if (e.what === "question") this.alter.emit({ question: { id: e.id, text } });
    else this.alter.emit({ exclude: { path: e.path, reason: text } });
  }
  /** Closes the open field; a kind picked but not given a reason goes back to what stands. */
  cancel(): void {
    const e = this.editing();
    if (e?.what === "kind") e.select.value = e.was;
    this.editing.set(null);
  }
  fileCount(files: Record<string, string>): number {
    return Object.keys(files).length;
  }
  val(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
  checked(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }
}
