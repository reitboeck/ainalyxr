import { InlineActionDirective } from "./inline-action.directive.js";
import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { PathComponent } from "./path.component.js";
import type { Environment, Picture, Position } from "./api.js";
import { envNotes, TAGS, TIGHTEN_EFFECT, when } from "./classification.js";
import { T } from "./i18n/index.js";
import { WhenComponent } from "./when.component.js";
import type { Jump } from "./overview.component.js";
import { PictureComponent } from "./picture.component.js";

/**
 * The target environment of the frame, and its rules against what ainalyxr has read. What a
 * catalogue says is the user's statement and is shown as text; a built-in situation is called
 * built into ainalyxr. The page exists before the overview does.
 * The comparison is no verdict: a hit is a place to look at, and "nothing found" is said to
 * be just that. The check points themselves are not built yet; this page only prepares them.
 * A catalogue of form 2 brings a picture of the environment; it has a component of its own.
 */
@Component({
  selector: "av-environment",
  imports: [InlineActionDirective, WhenComponent, PictureComponent, PathComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: block; padding: 16px 26px 70px; font-size: 13.5px; }
    .wrap { max-width: 1040px; }
    h1 { font-size: 19px; margin: 0 0 6px; overflow-wrap: anywhere; }
    h2 { font-size: 15px; margin: 26px 0 4px; display: flex; gap: 12px; align-items: baseline; flex-wrap: wrap; }
    h2 span { font-weight: 400; }
    p { margin: 0 0 8px; max-width: 96ch; }
    a { color: var(--link); cursor: pointer; white-space: nowrap; margin-left: 6px; } a:hover { text-decoration: underline; }
    .soft { color: var(--soft); } .small { font-size: 12.5px; } .mono { font-family: var(--mono); font-size: 12px; }
    .meta { font-size: 12.5px; color: var(--soft); overflow-wrap: anywhere; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); border-radius: 0 8px 8px 0; padding: 7px 12px; margin: 10px 0; }
    .envnote { background: var(--env); border-left: 3px solid var(--env-rule); border-radius: 0 8px 8px 0; padding: 7px 12px; margin: 10px 0; }
    pre { background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 8px 12px; font: 12px/1.5 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; max-width: 96ch; margin: 4px 0 0; }
    table { border-collapse: collapse; width: 100%; font-size: 12.5px; margin-top: 4px; }
    th { text-align: left; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--soft); font-weight: 600; padding: 4px 10px 4px 0; border-bottom: 1px solid var(--line); }
    td { padding: 5px 10px 5px 0; border-bottom: 1px solid var(--line); vertical-align: top; overflow-wrap: anywhere; }
    td.id { font-family: var(--mono); font-size: 12px; font-weight: 600; white-space: nowrap; }
    .becomes { color: var(--env-edge); font-weight: 600; }
    .q { background: var(--panel); border: 1px solid var(--line); border-radius: 9px; padding: 10px 14px; margin: 8px 0; display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 4px 12px; align-items: start; }
    .q.look { border-color: var(--look-rule); box-shadow: inset 3px 0 0 var(--look-rule); }
    .no { font: 600 11px var(--mono); color: var(--env-edge); border: 1px solid var(--env-rule); border-radius: 5px; padding: 1px 0; text-align: center; margin-top: 2px; }
    .title { font-weight: 650; font-size: 14px; display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; overflow-wrap: anywhere; }
    .title span { font-weight: 400; font-size: 12.5px; color: var(--soft); }
    .ev { margin-top: 5px; font-size: 12.5px; display: flex; gap: 8px; align-items: baseline; overflow-wrap: anywhere; }
    .tag { flex: none; display: inline-block; padding: 0 7px; border-radius: 99px; font-size: 10.5px; font-weight: 650; white-space: nowrap; color: var(--fact-edge); border: 1px solid var(--fact-rule); background: var(--fact); }
    .note { font-size: 12.5px; margin-top: 6px; color: var(--look-edge); }
  `,
  template: `
    @let e = env();
      <div class="wrap">
        <h1>{{ t.envTitle(e.name) }}</h1>
        @if (e.builtIn) { <p class="meta">{{ t.metaBuiltIn(e.version) }}</p> }
        @else { <p class="meta">{{ t.metaBefore(e.version, e.owner) }} <span class="mono">{{ e.file }}</span> {{ t.metaAfter(e.hash.slice(0, 12), when(e.modified)) }}</p> }
        @for (n of notes(); track $index) { <p [class]="n.kind">{{ n.text }}</p> }

        <h2>{{ e.builtIn ? t.aboutBuiltIn : t.aboutCatalogue }}</h2>
        <pre>{{ e.about }}</pre>

        @if (e.picture) {
          <av-picture [env]="e" [locked]="locked()" (open)="open.emit($event)" (place)="place.emit($event)" (save)="save.emit($event)" (fresh)="fresh.emit()" />
        } @else if (!e.builtIn) {
          <h2>{{ t.pictureTitle }}</h2>
          <p class="soft small">{{ t.noPictureFile }}</p>
        }

        <h2>{{ t.tightenTitle }} <span class="soft small">{{ e.tighten.length }}</span></h2>
        @if (e.tighten.length === 0) { <p class="soft small">{{ t.noneTighten }}</p> } @else {
          <table>
            <tr><th>{{ t.colPoint }}</th><th>{{ t.colShort }}</th><th>{{ e.builtIn ? t.colWhyProposal : t.colWhyCatalogue }}</th><th>{{ t.colEffect }}</th></tr>
            @for (x of e.tighten; track x.id) {
              <tr><td class="id">{{ x.id }}</td><td>{{ x.text }}</td><td>{{ x.why }}</td>
                <td [class.becomes]="x.effect === 'becomes'" [class.soft]="x.effect !== 'becomes'">{{ effect[x.effect] }}@if (x.effect === "off" || x.effect === "later") { <av-when [text]="t.appliesWhenParen(x.when)" [hint]="x.whenHint" /> }</td></tr>
            }
          </table>
        }

        <h2>{{ t.ownTitle }} <span class="soft small">{{ t.ownSub(e.own.length) }}</span></h2>
        @for (p of e.own; track p.id) {
          <div class="q" [class.look]="p.state === 'hit'">
            <span class="no">{{ p.id }}</span>
            <div>
              <div class="title">{{ p.text }} <span>{{ p.must ? t.must : t.informs }} · {{ p.rule }}</span></div>
              <div class="ev">
                @if (p.state === "text" || p.state === "unset") { <span class="soft">{{ p.result }}</span> } @else {
                  <span class="tag">{{ tags.fact }}</span>
                  <span>{{ p.result }}@for (at of p.places; track $index) { <a avAction class="mono place" (click)="open.emit({ path: at.path, line: at.line })"><av-path [path]="at.path" />:{{ at.line }}</a> }</span>
                }
              </div>
              @if (p.look) { <div class="note">{{ p.look }}</div> }
              @if (p.limit) { <div class="soft small">{{ p.limit }}</div> }
            </div>
          </div>
        } @empty { <p class="soft small">{{ t.none }}</p> }
        <p class="soft small" style="margin-top: 18px">{{ t.envFootNote }}</p>
      </div>
  `,
})
export class EnvironmentComponent {
  readonly env = input.required<Environment>();
  /** The classification is laid down: the position belongs to it and is not moved by a stray click. */
  readonly locked = input(false);
  readonly open = output<Jump>();
  /** Passed on from the picture: the position of the project, and a described picture to be saved. */
  readonly place = output<Position | null>();
  readonly save = output<{ key: string; hash: string; version: string; picture: Picture }>();
  readonly fresh = output<void>();
  readonly t = T().frame;
  readonly tags = TAGS;
  readonly effect = TIGHTEN_EFFECT;
  readonly when = when;
  readonly notes = computed(() => envNotes(this.env()));
}
