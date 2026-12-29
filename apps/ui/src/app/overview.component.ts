import { InlineActionDirective } from "./inline-action.directive.js";
import { overviewName } from "./names.js";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, output, signal } from "@angular/core";
import type { ContradictionItem, Location, MarkChange, NoteOverviewKey, NoteView, Overview } from "./api.js";
import { MarkComponent } from "./mark.component.js";
import { T } from "./i18n/index.js";
import { runText, substituted } from "./choice.js";
import { overviewNotes } from "./gaps.js";
import { locationNote, placeNotes } from "./overview.js";
import { layerNotes } from "./layers.js";
import { NotesComponent, type SaveNote } from "./notes.component.js";
import { OVERVIEW_NOTE_KEYS, type NotePlace } from "./notes.js";

export interface Jump { path: string; line: number }

/**
 * The "Lagebild": the model's answers to the eight questions, from the product down to the
 * components and their connections. Every statement here is a claim of the model; the
 * header says what was checked (only that quotes stand where cited).
 */
@Component({
  selector: "av-overview",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let a = overview().answer;
    @let o = t.overview;
    <div class="note-bar">
      <span class="tag ai">{{ t.shell.tags.ai }}</span>
      {{ o.header(runText(overview().run), overview().state, exact(), total()) }}
    </div>
    @if (substituted(overview().run)) { <div class="warn">{{ o.substituted }}</div> }
    @if (overview().staleFiles.length > 0) {
      <div class="warn">{{ o.stale(overview().staleFiles.length, overview().staleFiles[0] ?? "") }}</div>
    }
    @if (overview().missing.length > 0) {
      <div class="warn">{{ o.missing(overview().missing.map(overviewName).join(" · ")) }}</div>
    }

    @for (n of notes(); track n) { <div class="warn">{{ n }}</div> }
    @for (n of placeLines(); track n) { <div class="warn">{{ n }}</div> }

    <section id="sec-L1">
      <h2>{{ o.questions.L1 }}</h2>
      <p>{{ a.L1?.aussage }}</p>
      @if (a.L1?.vorgabe_sagt; as said) { <p class="soft"><b>{{ o.guidanceSays }}</b> {{ said }}</p> }
      <ng-container *ngTemplateOutlet="locs; context: { list: a.L1?.fundstellen ?? [] }" />
      @if (reviewNotes(); as ns) { <av-notes [notes]="ns" [place]="places['L1']" [save]="saveNote()" [addLabel]="o.noteAt(o.questions.L1)" /> }
    </section>

    <section id="sec-L2">
      <h2>{{ o.questions.L2 }} <small>{{ (a.L2 ?? []).length }}</small></h2>
      <table>
        <thead><tr><th>{{ o.function }}</th><th>{{ o.entry }}</th><th>{{ o.guidance }}</th></tr></thead>
        <tbody>
          @for (f of a.L2 ?? []; track $index) {
            <tr>
              <td>{{ f.funktion }}</td>
              <td>@if (f.einstieg; as e) { <a avAction (click)="go(e)">{{ short(e) }}</a> }</td>
              <td class="soft">{{ f.vorgabe }}</td>
            </tr>
          }
        </tbody>
      </table>
      @if (reviewNotes(); as ns) { <av-notes [notes]="ns" [place]="places['L2']" [save]="saveNote()" [addLabel]="o.noteAt(o.questions.L2)" /> }
    </section>

    <section id="sec-L3">
      <h2>{{ o.questions.L3 }}</h2>
      <table>
        <tbody>
          @for (p of a.L3 ?? []; track $index) {
            <tr><td class="nowrap"><b>{{ p.art }}</b></td><td>{{ p.inhalt }}</td><td class="soft mono">{{ (p.wo ?? []).join(", ") }}</td></tr>
          }
        </tbody>
      </table>
      @if (reviewNotes(); as ns) { <av-notes [notes]="ns" [place]="places['L3']" [save]="saveNote()" [addLabel]="o.noteAt(o.questions.L3)" /> }
    </section>

    <section id="sec-L4">
      <h2>{{ o.questions.L4 }}</h2>
      <p>{{ a.L4?.aussage }}</p>
      <ng-container *ngTemplateOutlet="locs; context: { list: a.L4?.fundstellen ?? [] }" />
      @if (a.L4?.muster; as m) {
        <p class="pattern"><span class="tag ai">{{ t.shell.tags.ai }}</span> <b>{{ o.pattern }}</b> {{ m }}. {{ a.L4.muster_grund }}</p>
        @if (a.L4.muster_vorgabe; as v) { <p class="soft"><b>{{ o.guidanceRequires }}</b> {{ v }}</p> }
      }
      @if (overview().layers; as c) {
        <h3 class="sub">{{ o.layers }} <span class="tag ai">{{ t.shell.tags.ai }}</span></h3>
        <table>
          <thead><tr><th>{{ o.layer }}</th><th>{{ o.paths }}</th><th class="num">{{ o.files }}</th><th>{{ o.mayUse }}</th></tr></thead>
          <tbody>
            @for (l of c.layers; track $index) {
              <tr><td class="nowrap"><b>{{ l.name }}</b></td><td class="mono">{{ l.paths.join(", ") }}</td><td class="num">{{ l.files }}</td>
                <td>{{ l.mayUse.join(", ") || o.noOther }}</td></tr>
            }
          </tbody>
        </table>
        <h3 class="sub">{{ o.compared }} <span class="tag fact">{{ t.shell.tags.fact }}</span></h3>
        @for (line of layerLines(); track $index) { <p [class.warn]="line.warn" [class.soft]="!line.warn && !line.lead">@if (line.label) { <b>{{ line.label }}.</b> } {{ line.text }}</p> }
        @if (c.breaks.length > 0) {
          <table>
            <thead><tr><th>{{ o.notAllowed }}</th><th>{{ o.imported }}</th><th>{{ o.importAt }}</th></tr></thead>
            <tbody>
              @for (b of shownBreaks(); track $index) {
                <tr><td class="nowrap"><b>{{ b.fromLayer }}</b> {{ o.uses }} <b>{{ b.toLayer }}</b></td>
                  <td><a avAction (click)="open.emit({ path: b.to, line: 1 })">{{ b.to }}</a></td>
                  <td><a avAction (click)="open.emit({ path: b.from, line: b.line })">{{ b.from }}:{{ b.line }}</a></td></tr>
              }
            </tbody>
          </table>
          @if (c.breaks.length > shownBreaks().length) {
            <p><button (click)="allBreaks.set(true)">{{ o.showAll(c.breaks.length) }}</button></p>
          }
        }
      } @else if (a.L4?.muster) {
        <p class="soft">{{ o.noLayers }}</p>
      } @else {
        <p class="soft">{{ o.noPattern }}</p>
      }
      @if (reviewNotes(); as ns) { <av-notes [notes]="ns" [place]="places['L4']" [save]="saveNote()" [addLabel]="o.noteAt(o.questions.L4)" /> }
    </section>

    <section id="sec-L5">
      <h2>{{ o.questions.L5 }} <small>{{ (a.L5 ?? []).length }}</small></h2>
      <div class="cards">
        @for (c of a.L5 ?? []; track $index) {
          <article>
            <h3>{{ c.komponente }} <small>{{ o.componentFiles((c.dateien ?? []).length) }}</small></h3>
            @for (job of task()[c.komponente ?? ""] ?? []; track $index) { <p>{{ job }}</p> }
            <div class="files">
              @for (d of c.dateien ?? []; track d) { <a avAction (click)="open.emit({ path: d, line: 1 })">{{ name(d) }}</a> }
            </div>
          </article>
        }
      </div>
      @for (l of loose(); track $index) { <p class="soft">{{ o.loose }} <b>{{ l.komponente }}</b> {{ l.aufgabe }}</p> }
      @if (reviewNotes(); as ns) { <av-notes [notes]="ns" [place]="places['L5']" [save]="saveNote()" [addLabel]="o.noteAt(o.questions.L5)" /> }
    </section>

    <section id="sec-L7">
      <h2>{{ o.questions.L7 }}</h2>
      <table>
        <tbody>
          @for (b of a.L7?.beziehungen ?? []; track $index) {
            <tr>
              <td class="nowrap"><b>{{ b.von }}</b> → <b>{{ b.nach }}</b></td>
              <td>{{ b.wozu }}</td>
              <td><ng-container *ngTemplateOutlet="locs; context: { list: b.fundstellen ?? [] }" /></td>
            </tr>
          }
        </tbody>
      </table>
      <h3 class="sub">{{ o.ways }}</h3>
      @for (w of a.L7?.wege ?? []; track $index) {
        <div class="way">
          <b>{{ w.name }}</b>
          <span class="chain">
            @for (s of w.stationen ?? []; track $index) {
              @if ($index > 0) { <i>→</i> }
              <a avAction (click)="open.emit({ path: s, line: 1 })">{{ name(s) }}</a>
            }
          </span>
          <p class="soft">{{ w.beschreibung }}</p>
        </div>
      }
      @if (reviewNotes(); as ns) { <av-notes [notes]="ns" [place]="places['L7']" [save]="saveNote()" [addLabel]="o.noteAt(o.questions.L7)" /> }
    </section>

    <section id="sec-L8">
      <h2>{{ o.questions.L8 }} <small>{{ (a.L8 ?? []).length }}</small></h2>
      <table>
        <thead><tr><th>{{ o.component }}</th><th>{{ o.kind }}</th><th>{{ o.other }}</th><th>{{ o.places }}</th></tr></thead>
        <tbody>
          @for (e of a.L8 ?? []; track $index) {
            <tr>
              <td class="nowrap">{{ e.komponente }}</td><td class="nowrap"><span class="kind">{{ e.art }}</span></td><td>{{ e.gegenstelle }}</td>
              <td><ng-container *ngTemplateOutlet="locs; context: { list: e.fundstellen ?? [] }" />
                @if (offPath().get($index); as files) { <div class="bad-note">{{ o.offPathRow(files) }}</div> }</td>
            </tr>
          }
        </tbody>
      </table>
      @if (reviewNotes(); as ns) { <av-notes [notes]="ns" [place]="places['L8']" [save]="saveNote()" [addLabel]="o.noteAt(o.questions.L8)" /> }
    </section>

    <section id="sec-VW">
      <h2>{{ o.guidanceConflicts }} <small>{{ (a.vorgabe_widersprueche ?? []).length }}</small></h2>
      @if (a.vorgabe_widersprueche === undefined) { <p class="soft">{{ o.guidanceConflictsNotAsked }}</p> }
      @if (markedConflicts(); as n) { <p class="soft small">{{ m.count(n) }}</p> }
      @for (w of a.vorgabe_widersprueche ?? []; track $index; let i = $index) {
        <p [class.soft]="conflictAt(i)?.holds">{{ w.aussage }}</p>
        <ng-container *ngTemplateOutlet="locs; context: { list: w.fundstellen ?? [] }" />
        @if (conflictAt(i); as c) { <av-mark [item]="c" (alter)="mark.emit($event)" /> }
      } @empty { @if (a.vorgabe_widersprueche !== undefined) { <p class="soft">{{ o.guidanceConflictsNone }}</p> } }
    </section>

    <section id="sec-nicht">
      <h2>{{ o.unseen }}</h2>
      <p class="soft">{{ o.certainty }} {{ a.sicherheit?.stufe }}. {{ a.sicherheit?.grund }}</p>
      <ul>@for (n of a.nicht_gesehen ?? []; track $index) { <li>{{ n }}</li> }</ul>
    </section>

    <ng-template #locs let-list="list">
      <span class="locs">@for (l of asLocations(list); track $index) {
        @let mark = note(l);
        <a avAction (click)="go(l)" [class.bad]="mark !== null" [attr.title]="mark">{{ short(l) }}@if (mark !== null) { <span class="mark" [attr.aria-label]="mark">!</span> }</a>
      }</span>
    </ng-template>
  `,
  imports: [InlineActionDirective, NgTemplateOutlet, NotesComponent, MarkComponent],
  styleUrl: "./overview.component.css",
})
export class OverviewComponent {
  readonly overviewName = overviewName;
  readonly t = T();
  readonly runText = runText;
  readonly substituted = substituted;
  readonly overview = input.required<Overview>();
  readonly open = output<Jump>();
  /** A section to scroll to; `n` changes with every request, so the same one can be asked for again. */
  readonly focus = input<{ key: string; n: number } | null>(null);
  /** The reviewer's notes; null where the overview is not the project's (a part's), so none are shown or written. */
  readonly reviewNotes = input<readonly NoteView[] | null>(null);
  readonly saveNote = input<SaveNote | null>(null);
  /** The contradictions with the user's marks (decision 85); empty for a part's overview. */
  readonly contradictions = input<readonly ContradictionItem[]>([]);
  readonly mark = output<MarkChange>();
  readonly m = T().shell.mark;
  /** The item of the guidance conflict at this place of the overview's list. */
  conflictAt(i: number): ContradictionItem | undefined {
    return this.contradictions().find((c) => c.kind === "vorgabe" && c.index === i);
  }
  readonly markedConflicts = computed(() => this.contradictions().filter((c) => c.kind === "vorgabe" && c.holds).length);
  readonly places = Object.fromEntries(OVERVIEW_NOTE_KEYS.map((key) => [key, { kind: "overview", key }])) as Record<NoteOverviewKey, NotePlace>;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    effect(() => {
      const focus = this.focus();
      // After the render: the view may only just have been put into the page.
      if (focus) setTimeout(() => this.host.nativeElement.querySelector(`#sec-${focus.key}`)?.scrollIntoView({ block: "start" }));
    });
  }

  /** Every task, also if the model names a component twice; none may replace another. */
  readonly task = computed(() => {
    const tasks: Record<string, string[]> = {};
    for (const c of this.overview().answer.L6 ?? []) (tasks[c.komponente ?? ""] ??= []).push(c.aufgabe ?? "");
    return tasks;
  });
  readonly loose = computed(() => {
    const named = new Set((this.overview().answer.L5 ?? []).map((c) => c.komponente ?? ""));
    return (this.overview().answer.L6 ?? []).filter((c) => !named.has(c.komponente ?? ""));
  });
  readonly notes = computed(() => overviewNotes(this.overview()));
  readonly placeLines = computed(() => placeNotes(this.overview()));
  readonly offPath = computed(() => new Map((this.overview().offPath ?? []).map((x) => [x.entry, x.files.map((f) => this.name(f)).join(", ")])));
  note(location: Location): string | null {
    return locationNote(this.overview(), location);
  }
  readonly layerLines = computed(() => { const c = this.overview().layers; return c ? layerNotes(c) : []; });
  readonly allBreaks = signal(false);
  readonly shownBreaks = computed(() => { const b = this.overview().layers?.breaks ?? []; return this.allBreaks() ? b : b.slice(0, 20); });
  readonly exact = computed(() => (this.overview().locations["ok"] ?? 0) + (this.overview().locations["ok_multiline"] ?? 0));
  readonly total = computed(() => Object.values(this.overview().locations).reduce((a, b) => a + b, 0));

  asLocations(list: unknown): Location[] {
    return Array.isArray(list) ? (list as Location[]) : [];
  }
  name(path: string): string {
    return path.slice(path.lastIndexOf("/") + 1);
  }
  short(location: Location): string {
    return `${this.name(location.datei ?? "")}:${location.zeilen}`;
  }
  go(location: Location): void {
    this.open.emit({ path: location.datei, line: Number(/\d+/.exec(String(location.zeilen))?.[0] ?? 1) });
  }
}
