import { InlineActionDirective } from "./inline-action.directive.js";
import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, effect, type ElementRef, input, output, signal, untracked, viewChild } from "@angular/core";
import { PathComponent } from "./path.component.js";
import type { Environment, Picture, Position, WayState } from "./api.js";
import { T } from "./i18n/index.js";
import type { Jump } from "./overview.component.js";
import {
  addNode, addService, addWay, addZone, changeNode, changeService, kindsOf, moveZone, namesFrom, nextVersion, nodeOfService, protocolsOf, removeNode, removeService, removeWay, removeZone,
  renameZone, samePicture, serviceOf, sizes, wirePath, type Box, type Selection, type Step,
} from "./picture.js";

/**
 * The picture of a target environment: zones as columns from outside to inside, nodes with
 * their services, ways as curves. Two modes. "See": the reviewer sets the project onto a node
 * or a service with one click, and what was read is shown against the ways. "Describe": the
 * user adds and removes zones, nodes, services and ways; the page lays them out.
 *
 * A description is a draft in this component until it is saved; saving sends the whole
 * picture, and the service reads it as strictly as a file. The comparison always belongs to
 * the saved picture, never to the draft. A new file (another hash) drops the draft.
 */
@Component({
  selector: "av-picture",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InlineActionDirective, PathComponent],
  styles: `
    :host { display: block; }
    h2 { font-size: 15px; margin: 26px 0 4px; display: flex; gap: 12px; align-items: baseline; flex-wrap: wrap; }
    h2 span { font-weight: 400; }
    h4 { margin: 12px 0 4px; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--soft); }
    p { margin: 0 0 8px; max-width: 96ch; }
    a { color: var(--link); cursor: pointer; } a:hover { text-decoration: underline; }
    td a, .row a { margin-left: 6px; white-space: nowrap; }
    .soft { color: var(--soft); } .small { font-size: 12.5px; } .mono { font-family: var(--mono); font-size: 12px; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); border-radius: 0 8px 8px 0; padding: 7px 12px; margin: 10px 0; }
    .envnote { background: var(--env); border-left: 3px solid var(--env-rule); border-radius: 0 8px 8px 0; padding: 7px 12px; margin: 10px 0; }
    .pull { background: var(--sel); border-left: 3px solid var(--accent-rule); border-radius: 0 8px 8px 0; padding: 7px 12px; margin: 10px 0; display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .note { font-size: 12.5px; margin: 6px 0; color: var(--look-edge); }
    button, input, select { font: inherit; font-size: 12.5px; padding: 3px 10px; border-radius: 6px; border: 1px solid var(--line); background: var(--panel); color: var(--ink); }
    button { cursor: pointer; } button:disabled { opacity: .5; cursor: default; }
    button[aria-pressed="true"] { border-color: var(--accent-rule); background: var(--sel); color: var(--ink); font-weight: 600; }
    button.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); font-weight: 600; }
    .modes, .savebar, .acts { display: flex; gap: 6px 8px; align-items: center; flex-wrap: wrap; margin: 10px 0 0; }
    .savebar input { width: 9em; }

    .map { overflow-x: auto; margin: 10px 0 6px; padding: 2px 2px 6px; }
    .inner { position: relative; display: flex; gap: 10px; align-items: stretch; }
    .wires { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; z-index: 3; }
    .zone { flex: 1 1 0; min-width: 214px; border: 1px dashed var(--soft); border-radius: 10px; padding: 6px 38px 14px 12px; display: flex; flex-direction: column; gap: 14px; background: var(--chrome); }
    .zone > header { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--soft); display: flex; gap: 8px; justify-content: space-between; overflow-wrap: anywhere; }
    .zone > header i { font-style: normal; letter-spacing: 0; text-transform: none; }
    .edit .zone > header { cursor: pointer; }
    .node { background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 6px 9px 8px; cursor: pointer; display: flex; flex-direction: column; gap: 4px; align-items: flex-start; overflow-wrap: break-word; min-width: 0; }
    .node.foreign { border-style: dashed; border-color: var(--soft); }
    .node.here { border: 2px solid var(--ink); padding: 5px 8px 7px; }
    .nname { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; }
    .svc { display: inline-flex; flex-wrap: wrap; gap: 0 6px; align-items: baseline; white-space: nowrap; font: 11.5px var(--mono); border: 1px solid var(--env-rule); color: var(--env-edge); background: var(--env); border-radius: 5px; padding: 0 6px; max-width: 100%; }
    .svc i { font: 11.5px "Segoe UI", system-ui, sans-serif; color: var(--soft); }
    .svc.here { border: 2px solid var(--ink); color: var(--ink); font-weight: 700; }
    .pulling .svc { box-shadow: 0 0 0 3px var(--sel); border-color: var(--accent-rule); }
    .proj { font-weight: 650; font-size: 12.5px; }
    .miss { font-size: 11.5px; color: var(--look-edge); border: 1px dashed var(--look-rule); background: var(--look); border-radius: 5px; padding: 0 6px; }
    .sel { outline: 2px solid var(--link); outline-offset: 2px; }
    .emptymap { border: 1px dashed var(--soft); border-radius: 10px; padding: 22px; color: var(--soft); }

    .w { fill: none; stroke-width: 1.6; stroke: var(--soft); }
    .w.dim { opacity: .3; }
    .w.fact { stroke: var(--fact-edge); stroke-width: 2.4; }
    .w.in { stroke: var(--env-edge); stroke-width: 2.4; }
    .w.idle { stroke-dasharray: 5 4; }
    .mk { fill: var(--soft); } .mk.fact { fill: var(--fact-edge); } .mk.in { fill: var(--env-edge); }
    .legend { display: flex; gap: 4px 18px; flex-wrap: wrap; font-size: 12px; color: var(--soft); margin-bottom: 4px; }
    .legend i { display: inline-block; width: 22px; border-top: 2.4px solid var(--soft); vertical-align: middle; margin-right: 5px; }
    .legend i.fact { border-color: var(--fact-rule); } .legend i.in { border-color: var(--env-rule); } .legend i.idle { border-top-style: dashed; } .legend i.dim { opacity: .3; }

    .panel { border: 1px solid var(--line); border-radius: 9px; background: var(--panel); padding: 8px 14px 12px; margin: 8px 0; max-width: 620px; }
    .form { display: grid; grid-template-columns: 110px minmax(0, 1fr); gap: 6px 8px; align-items: center; margin: 6px 0; font-size: 12.5px; }
    .form input:not([type="checkbox"]), .form select { width: 100%; }
    .way { display: flex; gap: 8px; align-items: baseline; font-size: 12.5px; padding: 1px 0; }
    .way button { padding: 0 6px; font-size: 11.5px; margin-left: auto; }

    table { border-collapse: collapse; width: 100%; font-size: 12.5px; margin-top: 4px; }
    th { text-align: left; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--soft); font-weight: 600; padding: 4px 10px 4px 0; border-bottom: 1px solid var(--line); }
    td { padding: 6px 12px 6px 0; border-bottom: 1px solid var(--line); vertical-align: top; overflow-wrap: anywhere; }
    .row { display: flex; gap: 8px; align-items: baseline; margin: 2px 0; }
    .tag { flex: none; display: inline-block; padding: 0 7px; border-radius: 99px; font-size: 10.5px; font-weight: 650; white-space: nowrap; }
    .tag.fact { color: var(--fact-edge); border: 1px solid var(--fact-rule); background: var(--fact); }
    .tag.ai { color: var(--ai-edge); border: 1px solid var(--ai-rule); background: var(--ai); }
    .tag.you { color: var(--ink); border: 1px solid var(--ink); }
    .st { font-weight: 650; } .st.ok { color: var(--fact-edge); } .st.look { color: var(--look-edge); }
    ul { margin: 4px 0; padding-left: 18px; max-width: 96ch; font-size: 12.5px; }
  `,
  template: `
    @let v = saved();
    @let p = shown();
    <h2>{{ t.title }} <span class="soft small">{{ sizes(p) }}</span></h2>
    <p class="envnote">{{ t.envnote }}</p>
    @if (v.lost) { <p class="warn">{{ v.lost }}</p> }
    <div class="modes">
      <button [attr.aria-pressed]="mode() === 'see'" (click)="setMode('see')">{{ t.modeSee }}</button>
      <button [attr.aria-pressed]="mode() === 'edit'" (click)="setMode('edit')">{{ t.modeEdit }}</button>
      <span class="soft small">{{ mode() === "see" ? (locked() ? t.hintLocked : t.hintSee) : t.hintEdit }}</span>
    </div>
    @if (mode() === "see" && dirty()) {
      <p class="warn">{{ t.unsaved }} <a avAction (click)="setMode('edit')">{{ t.goOnDescribing }}</a></p>
    }
    @if (mode() === "edit") {
      <div class="savebar">
        <label>{{ t.version }} <input [value]="version()" maxlength="40" (change)="version.set(val($event).trim() || env().version)"></label>
        <button class="primary" [disabled]="!dirty() || sent()" (click)="store()">{{ t.save }}</button>
        <button [disabled]="!dirty()" (click)="discard()">{{ t.discard }}</button>
        <button (click)="apply(addZone(p))">{{ t.addZone }}</button>
        <span class="soft small">{{ dirty() ? t.dirty(locked()) : t.clean }}</span>
      </div>
    }
    @if (pulling(); as from) { <div class="pull"><span>{{ t.pulling(nodeName(p, from)) }}</span><button (click)="pulling.set(null)">{{ t.cancel }}</button></div> }
    @if (note(); as n) { <p class="note">{{ n }}</p> }

    <div class="map" [class.edit]="mode() === 'edit'" [class.pulling]="pulling() !== null">
      @if (p.zones.length === 0) {
        <div class="emptymap">{{ t.emptyMap }} {{ mode() === "edit" ? t.emptyMapEdit : t.emptyMapSee }}</div>
      } @else {
        <div class="inner" #map [style.min-width.px]="p.zones.length * 224">
          <svg class="wires" aria-hidden="true">
            <defs>
              @for (k of wireKinds; track k) { <marker [attr.id]="'avw-' + k" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" [attr.class]="'mk ' + k" /></marker> }
            </defs>
            @for (w of wires(); track $index) { <path [attr.class]="'w ' + w.kind" [attr.d]="w.d" [attr.marker-end]="'url(#avw-' + w.kind + ')'" /> }
          </svg>
          @for (z of p.zones; track z; let i = $index) {
            <section class="zone" [class.sel]="isSel('zone', z)">
              <header (click)="pickZone(z)">{{ z }}<i>{{ i === 0 ? t.outside : i === p.zones.length - 1 ? t.inside : "" }}</i></header>
              @for (n of nodesIn(p, z); track n.id) {
                <div class="node" role="button" tabindex="0" [attr.data-node]="n.id" [class.foreign]="n.foreign" [class.here]="isHere(n.id)" [class.sel]="isSel('node', n.id)" (click)="pickNode(n.id)" (keydown.enter)="pickNode(n.id)">
                  <span class="nname"><b>{{ n.name }}</b><span class="soft small">{{ n.kind }}</span></span>
                  @if (n.names.length > 0) { <span class="mono soft">{{ n.names.join(", ") }}</span> }
                  @for (s of n.services; track s.id) {
                    <button class="svc" [attr.data-service]="s.id" [class.here]="isHere(n.id, s.id)" [class.sel]="isSel('service', s.id)" (click)="pickService(n.id, s.id); $event.stopPropagation()" (keydown.enter)="$event.stopPropagation()">{{ s.protocol }} {{ s.port }}<i>{{ s.name }}</i></button>
                  }
                  @if (isHere(n.id)) {
                    <span class="proj">▣ {{ t.project }}{{ v.position?.service ? "" : t.notAsService }}</span>
                    @for (m of missing(); track $index) { <span class="miss">{{ m }}</span> }
                  }
                </div>
              } @empty { <span class="soft small">{{ t.noNode }}</span> }
            </section>
          }
        </div>
      }
    </div>

    @if (mode() === "edit") {
      @let s = sel();
      <div class="panel">
        @if (!s) {
          <p class="soft small" style="margin: 4px 0">{{ t.noSelection }}</p>
        } @else if (s.kind === "zone") {
          <h4>{{ t.zone }}</h4>
          <div class="form"><label>{{ t.name }}</label><input [value]="s.id" maxlength="80" (change)="apply(renameZone(p, s.id, val($event)))"></div>
          <div class="acts">
            <button [disabled]="p.zones.indexOf(s.id) === 0" (click)="apply(moveZone(p, s.id, -1))">{{ t.outward }}</button>
            <button [disabled]="p.zones.indexOf(s.id) === p.zones.length - 1" (click)="apply(moveZone(p, s.id, 1))">{{ t.inward }}</button>
            <button (click)="apply(addNode(p, s.id))">{{ t.addNode }}</button>
            <button [disabled]="nodesIn(p, s.id).length > 0" [title]="nodesIn(p, s.id).length > 0 ? t.removeNodesFirst : ''" (click)="apply(removeZone(p, s.id))">{{ t.removeZone }}</button>
          </div>
        } @else if (s.kind === "node") {
          @let n = nodeBy(p, s.id);
          @if (n) {
            <h4>{{ t.node }}</h4>
            <div class="form">
              <label>{{ t.name }}</label><input [value]="n.name" maxlength="80" (change)="apply(changeNode(p, n.id, { name: val($event) }))">
              <label>{{ t.kind }}</label>
              @if (own() === "kind") { <input maxlength="40" [placeholder]="t.kindPlaceholder" (change)="apply(changeNode(p, n.id, { kind: val($event) || n.kind })); own.set(null)"> }
              @else { <select (change)="pickKind(p, n.id, val($event))">@for (k of kindsOf(p); track k) { <option [selected]="k === n.kind">{{ k }}</option> }<option>{{ ownOption }}</option></select> }
              <label>{{ t.foreign }}</label><label><input type="checkbox" [checked]="n.foreign" (change)="apply(changeNode(p, n.id, { foreign: checked($event) }))"> {{ t.foreignSay }}</label>
              <label>{{ t.netNames }}</label><input [value]="n.names.join(', ')" [placeholder]="t.netNamesPlaceholder" (change)="apply(changeNode(p, n.id, { names: namesFrom(val($event)) }))">
            </div>
            <p class="soft small">{{ t.kindNote }}</p>
            <div class="acts">
              <button (click)="apply(addService(p, n.id))">{{ t.addService }}</button>
              <button (click)="pulling.set(n.id); note.set(null)">{{ t.drawWay }}</button>
              <button (click)="apply(removeNode(p, n.id))">{{ t.removeNode }}</button>
            </div>
            <h4>{{ t.waysFrom }} ({{ waysFrom(p, n.id).length }})</h4>
            @for (w of waysFrom(p, n.id); track w.to) { <div class="way"><span>→ {{ target(p, w.to) }}</span><button (click)="apply(removeWay(p, w.from, w.to))">{{ t.remove }}</button></div> } @empty { <span class="soft small">{{ t.none }}</span> }
          }
        } @else {
          @let d = serviceBy(p, s.id);
          @if (d) {
            <h4>{{ t.serviceOn(ownerName(p, d.id)) }}</h4>
            <div class="form">
              <label>{{ t.name }}</label><input [value]="d.name" maxlength="80" (change)="apply(changeService(p, d.id, { name: val($event) }))">
              <label>{{ t.protocol }}</label>
              @if (own() === "protocol") { <input maxlength="30" [placeholder]="t.protocolPlaceholder" (change)="apply(changeService(p, d.id, { protocol: val($event) || d.protocol })); own.set(null)"> }
              @else { <select (change)="pickProtocol(p, d.id, val($event))">@for (k of protocolsOf(p, v.protocols); track k) { <option [selected]="k === d.protocol">{{ k }}</option> }<option>{{ ownOption }}</option></select> }
              <label>{{ t.port }}</label><input type="number" min="1" max="65535" [value]="d.port" (change)="apply(changeService(p, d.id, { port: +val($event) }))">
            </div>
            @if (!v.protocols.includes(d.protocol)) { <p class="soft small">{{ t.unknownProtocol(d.protocol) }}</p> }
            <div class="acts"><button (click)="apply(removeService(p, d.id))">{{ t.removeService }}</button></div>
            <h4>{{ t.waysTo }} ({{ waysTo(p, d.id).length }})</h4>
            @for (w of waysTo(p, d.id); track w.from) { <div class="way"><span>{{ nodeName(p, w.from) }} →</span><button (click)="apply(removeWay(p, w.from, w.to))">{{ t.remove }}</button></div> } @empty { <span class="soft small">{{ t.none }}</span> }
          }
        }
      </div>
    } @else {
      <div class="legend">
        @if (v.position) {
          <span><i class="fact"></i>{{ t.legendFact }}</span><span><i class="idle"></i>{{ t.legendIdle }}</span><span><i class="in"></i>{{ t.legendIn }}</span><span><i class="dim"></i>{{ t.legendDim }}</span>
        } @else { <span><i></i>{{ t.legendPlain }}</span> }
      </div>
      @if (v.position; as at) {
        <p><span class="tag you">{{ t.yours }}</span> {{ t.placed(nodeName(v, at.node), at.service ? serviceBy(v, at.service)?.name ?? "" : null) }} @if (!locked()) { <a avAction (click)="place.emit(null)">{{ t.liftPosition }}</a> }</p>
      } @else if (v.nodes.length > 0) {
        <p class="soft">{{ t.noPosition }}</p>
      }

      <h2>{{ t.outTitle }} <span class="soft small">{{ t.outSub }}</span></h2>
      @if (v.out.length === 0) { <p class="soft small">{{ t.outNone }}</p> } @else {
        <table>
          <tr><th style="width: 17%">{{ t.colEffect }}</th><th style="width: 43%">{{ t.colSource }}</th><th>{{ t.colPicture }}</th></tr>
          @for (r of v.out; track $index) {
            <tr>
              <td><b>{{ r.protocol }}</b><br><span [class]="r.target ? 'mono' : 'soft'">{{ r.target ?? t.targetUnread }}</span></td>
              <td>
                <div class="row"><span class="tag fact">{{ t.fact }}</span><span>{{ t.places(r.count) }}:@for (at of r.places; track $index) { <a avAction class="mono place" (click)="open.emit({ path: at.path, line: at.line })"><av-path [path]="at.path" />:{{ at.line }}</a> }</span></div>
                @for (c of r.claims; track $index) { <div class="row"><span class="tag ai">{{ t.aiStatement }}</span><span>{{ t.quote(c.text) }} <span class="soft">{{ t.claimSource }}</span></span></div> }
              </td>
              <td><span class="st" [class.ok]="state[r.state][1] === 'ok'" [class.look]="state[r.state][1] === 'look'">{{ state[r.state][0] }}</span><br>{{ r.text }}</td>
            </tr>
          }
        </table>
      }

      <h2>{{ t.inTitle }}</h2>
      <table>
        <tr><th style="width: 17%">{{ t.colEffect }}</th><th style="width: 43%">{{ t.colSource }}</th><th>{{ t.colPicture }}</th></tr>
        <tr>
          <td><b>{{ t.listening }}</b></td>
          <td><div class="row"><span class="tag fact">{{ t.fact }}</span>
            @if (v.inbound.count === 0) { <span>{{ t.inNone }}</span> }
            @else { <span>{{ t.places(v.inbound.count) }}:@for (at of v.inbound.places; track $index) { <a avAction class="mono place" (click)="open.emit({ path: at.path, line: at.line })"><av-path [path]="at.path" />:{{ at.line }}</a> }</span> }
          </div></td>
          <td><span class="st" [class.ok]="v.inbound.state === 'ok'" [class.look]="v.inbound.state === 'look'">{{ v.inbound.title }}</span><br>{{ v.inbound.text }} {{ v.inbound.reach }}</td>
        </tr>
      </table>

      @if (v.position) {
        <h2>{{ t.idleTitle }} <span class="soft small">{{ v.idle.length }}</span></h2>
        @if (v.idle.length === 0) { <p class="soft small">{{ t.none }}</p> } @else { <ul>@for (text of v.idle; track $index) { <li>{{ text }}</li> }</ul> }
      }
      @if (v.claims.length > 0) {
        <h2>{{ t.claimsTitle }} <span class="soft small">{{ v.claims.length }}</span></h2>
        <p class="soft small">{{ t.claimsNote }}</p>
        @for (c of v.claims; track $index) { <div class="row small"><span class="tag ai">{{ t.aiStatement }}</span><span>{{ t.quote(c.text) }}@for (at of c.places; track $index) { <a avAction class="mono place" (click)="open.emit({ path: at.path, line: at.line })"><av-path [path]="at.path" />:{{ at.line }}</a> }</span></div> }
      }
      <h2>{{ t.blindTitle }}</h2>
      <ul>
        <li>{{ t.blindProtocol }}</li>
        <li>{{ t.blindShare }}</li>
        <li>{{ t.blindNoWay }}</li>
        <li>{{ t.blindInbound }}</li>
      </ul>
    }
  `,
})
export class PictureComponent {
  readonly env = input.required<Environment>();
  /** The classification is laid down: the position is part of it and cannot be moved before "Einstufung ändern". */
  readonly locked = input(false);
  readonly open = output<Jump>();
  /** The reviewer sets or lifts the position of the project. */
  readonly place = output<Position | null>();
  /** The described picture, to be written into the catalogue file this page was opened from. */
  readonly save = output<{ key: string; hash: string; version: string; picture: Picture }>();

  /** The draft is dropped; the page should show the catalogue as the service reads it now. */
  readonly fresh = output<void>();

  readonly t = T().picture;
  readonly mode = signal<"see" | "edit">("see");
  /** Null: nothing changed since the saved picture. */
  readonly draft = signal<Picture | null>(null);
  readonly sel = signal<Selection>(null);
  /** The node a way is being drawn from. */
  readonly pulling = signal<string | null>(null);
  readonly note = signal<string | null>(null);
  /** The field for a kind or a protocol of one's own is open. */
  readonly own = signal<"kind" | "protocol" | null>(null);
  readonly version = signal("");
  /** A save is on its way; a second click would only be refused for the old hash. */
  readonly sent = signal(false);
  readonly wires = signal<{ d: string; kind: string }[]>([]);
  private readonly map = viewChild<ElementRef<HTMLElement>>("map");

  private readonly hash = computed(() => this.env().hash);
  readonly saved = computed(() => this.env().picture!);
  readonly shown = computed<Picture>(() => (this.mode() === "edit" ? this.draft() ?? this.saved() : this.saved()));
  readonly dirty = computed(() => { const d = this.draft(); return (d !== null && !samePicture(d, this.saved())) || this.version() !== this.env().version; });
  /** Connections read that the picture shows no direct way for, as short marks at the project's node. */
  readonly missing = computed(() => this.saved().out.filter((r) => r.state === "none" || r.state === "via").map((r) => `${r.protocol}: ${r.state === "via" ? this.t.missingVia : this.t.missingNone}`));

  readonly wireKinds = ["plain", "dim", "fact", "idle", "in"];
  readonly ownOption = this.t.ownOption;
  /** Label and mark of a way's state; the mark is a CSS class and the same in every language. */
  readonly state: Readonly<Record<WayState, readonly [string, string]>> = {
    fit: [this.t.states.fit, "ok"], proto: [this.t.states.proto, ""], via: [this.t.states.via, "look"], none: [this.t.states.none, "look"],
    local: [this.t.states.local, ""], unknown: [this.t.states.unknown, ""], unset: [this.t.states.unset, ""],
  };
  readonly sizes = sizes; readonly kindsOf = kindsOf; readonly protocolsOf = protocolsOf; readonly namesFrom = namesFrom;
  readonly addZone = addZone; readonly renameZone = renameZone; readonly moveZone = moveZone; readonly removeZone = removeZone;
  readonly addNode = addNode; readonly changeNode = changeNode; readonly removeNode = removeNode;
  readonly addService = addService; readonly changeService = changeService; readonly removeService = removeService; readonly removeWay = removeWay;

  constructor() {
    // Another file is another picture: a draft made on the old one would be saved over the new.
    // Only the hash counts: the summary comes anew with every answer of the service, and a
    // draft must survive that. A picture without a zone can only be described, so it opens there.
    effect(() => {
      this.hash();
      untracked(() => {
        this.draft.set(null); this.version.set(this.env().version); this.sel.set(null); this.pulling.set(null); this.note.set(null); this.own.set(null); this.sent.set(false);
        if (this.saved().zones.length === 0) this.mode.set("edit");
      });
    });
    // The curves follow the laid-out page, so they are measured after it is rendered.
    afterRenderEffect(() => { this.shown(); this.mode(); this.sel(); this.map(); this.measure(); });
    effect((onCleanup) => {
      const el = this.map()?.nativeElement;
      if (!el || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(() => this.measure());
      observer.observe(el);
      onCleanup(() => observer.disconnect());
    });
  }

  private measure(): void {
    const el = this.map()?.nativeElement;
    if (!el) { if (untracked(this.wires).length > 0) this.wires.set([]); return; }
    const base = el.getBoundingClientRect();
    const box = (n: Element): Box => { const r = n.getBoundingClientRect(); return { l: r.left - base.left, r: r.right - base.left, y: (r.top + r.bottom) / 2 - base.top }; };
    const find = (name: string) => new Map([...el.querySelectorAll(`[${name}]`)].map((n) => [n.getAttribute(name) ?? "", n]));
    const nodes = find("data-node"), services = find("data-service");
    const p = untracked(this.shown), mode = untracked(this.mode), sel = untracked(this.sel), kinds = untracked(this.saved).wayKinds;
    const column = new Map(p.nodes.map((n) => [n.id, p.zones.indexOf(n.zone)]));
    const nth = new Map<string, number>();
    const next = p.ways.flatMap((w, i) => {
      const a = nodes.get(w.from), b = services.get(w.to), owner = nodeOfService(p, w.to);
      if (!a || !b || !owner) return [];
      const n = nth.get(w.from) ?? 0;
      nth.set(w.from, n + 1);
      const kind = mode === "see" ? kinds[i] ?? "plain" : sel && ((sel.kind === "node" && sel.id === w.from) || (sel.kind === "service" && sel.id === w.to)) ? "in" : "plain";
      return [{ d: wirePath(box(a), box(b), column.get(w.from) ?? 0, column.get(owner.id) ?? 0, n), kind }];
    });
    if (JSON.stringify(next) !== JSON.stringify(untracked(this.wires))) this.wires.set(next);
  }

  setMode(mode: "see" | "edit"): void {
    this.mode.set(mode); this.sel.set(null); this.pulling.set(null); this.note.set(null); this.own.set(null);
  }

  /** One step of describing. A step that changed nothing says why; the first change proposes the next version. */
  apply(step: Step): void {
    this.note.set(step.note ?? null);
    if (step.picture !== this.shown()) {
      if (this.draft() === null && this.version() === this.env().version) this.version.set(nextVersion(this.env().version));
      this.draft.set(step.picture);
    }
    if ("sel" in step) this.sel.set(step.sel ?? null);
    this.own.set(null);
  }

  store(): void {
    const { zones, nodes, ways } = this.draft() ?? this.saved();
    this.sent.set(true);
    // A refusal comes back as a message and leaves the draft; then saving is possible again.
    setTimeout(() => this.sent.set(false), 1500);
    this.save.emit({ key: this.env().key, hash: this.env().hash, version: this.version(), picture: { zones, nodes, ways } });
  }

  /** Also asks for the state as it lies there now: a refused save means the file is another one. */
  discard(): void {
    this.fresh.emit();
    this.draft.set(null); this.version.set(this.env().version); this.sel.set(null); this.pulling.set(null); this.note.set(null);
  }

  pickZone(zone: string): void {
    if (this.mode() === "edit" && !this.pulling()) { this.sel.set({ kind: "zone", id: zone }); this.own.set(null); this.note.set(null); }
  }

  pickNode(id: string): void {
    if (this.mode() === "see") return this.locked() ? undefined : this.place.emit({ node: id, service: null });
    if (this.pulling()) return this.note.set(this.t.wayNeedsService);
    this.sel.set({ kind: "node", id }); this.own.set(null); this.note.set(null);
  }

  pickService(node: string, id: string): void {
    if (this.mode() === "see") return this.locked() ? undefined : this.place.emit({ node, service: id });
    const from = this.pulling();
    if (from) { this.pulling.set(null); return this.apply(addWay(this.shown(), from, id)); }
    this.sel.set({ kind: "service", id }); this.own.set(null); this.note.set(null);
  }

  pickKind(p: Picture, id: string, value: string): void {
    if (value === this.ownOption) this.own.set("kind"); else this.apply(changeNode(p, id, { kind: value }));
  }

  pickProtocol(p: Picture, id: string, value: string): void {
    if (value === this.ownOption) this.own.set("protocol"); else this.apply(changeService(p, id, { protocol: value }));
  }

  isSel(kind: "zone" | "node" | "service", id: string): boolean {
    const s = this.sel();
    return this.mode() === "edit" && s !== null && s.kind === kind && s.id === id;
  }

  /** The project sits here: on this node, or, with a service given, as this service. */
  isHere(node: string, service?: string): boolean {
    const at = this.saved().position;
    return this.mode() === "see" && at !== null && at.node === node && (service === undefined || at.service === service);
  }

  nodesIn = (p: Picture, zone: string) => p.nodes.filter((n) => n.zone === zone);
  nodeBy = (p: Picture, id: string) => p.nodes.find((n) => n.id === id);
  serviceBy = (p: Picture, id: string) => serviceOf(p, id);
  nodeName = (p: Picture, id: string) => p.nodes.find((n) => n.id === id)?.name ?? id;
  ownerName = (p: Picture, service: string) => nodeOfService(p, service)?.name ?? "";
  waysFrom = (p: Picture, node: string) => p.ways.filter((w) => w.from === node);
  waysTo = (p: Picture, service: string) => p.ways.filter((w) => w.to === service);
  target = (p: Picture, service: string) => { const s = serviceOf(p, service); return `${this.ownerName(p, service)} · ${s?.protocol ?? ""} ${s?.port ?? ""}`; };
  val = (event: Event) => (event.target as HTMLInputElement).value;
  checked = (event: Event) => (event.target as HTMLInputElement).checked;
}
