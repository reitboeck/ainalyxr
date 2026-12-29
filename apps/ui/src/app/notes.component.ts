import { InlineActionDirective } from "./inline-action.directive.js";
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import type { NewAnchor, NoteChange, NoteView } from "./api.js";
import { T } from "./i18n/index.js";
import { dateLine, isAt, linesText, newAnchorOf, noteHint, nowText, placeText, sortedNotes, type NotePlace } from "./notes.js";

/** A refusal stays beside the draft, including inside the notes dialog. */
export type SaveNote = (change: NoteChange) => Promise<string | null>;

/**
 * The reviewer's notes at one place, and adding, changing and deleting them. A note is shown as
 * the user's own text, apart from what ainalyxr read and what a model said. The text being typed
 * stays here until the service has taken it, so a refusal loses nothing.
 */
@Component({
  imports: [InlineActionDirective],
  selector: "av-notes",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error(); as message) { <p class="mark" role="alert">{{ message }}</p> }
    @for (n of here(); track n.id) {
      <div class="note" [class.old]="n.now !== 'gleich'">
        @if (editing()?.id === n.id) {
          <textarea [value]="draft()" (input)="draft.set(val($event))" rows="3" maxlength="4000" [attr.aria-label]="t.changeLabel"></textarea>
          <div class="acts">
            <button class="primary" [disabled]="busy() || draft().trim() === ''" (click)="saveChange(n)">{{ t.save }}</button>
            <button [disabled]="busy()" (click)="editing.set(null); error.set(null)">{{ t.cancel }}</button>
          </div>
        } @else {
          <div class="head">
            <span class="tag">{{ t.tag }}</span>
            @if (showPlace()) { <span class="place">{{ placeOf(n) }}</span> }
            @else if (n.anchor.kind === "file" && n.anchor.lines) {
              @if (n.now === "gleich") { <a avAction class="place" (click)="jump.emit(n.anchor.lines[0])">{{ lines(n.anchor.lines) }}</a> }
              @else { <span class="place">{{ lines(n.anchor.lines) }}</span> }
            } @else if (n.anchor.kind === "file") { <span class="place">{{ t.wholeFile }}</span> }
            <span class="when">{{ date(n) }}</span>
            @if (!readOnly()) {
              <a avAction (click)="edit(n)">{{ t.change }}</a>
              <a avAction (click)="removing.set(n)">{{ t.delete }}</a>
            }
          </div>
          <p class="text">{{ n.text }}</p>
          @if (now(n); as said) { <p class="mark">{{ said }}</p> }
          @if (removing()?.id === n.id) {
            <div class="confirm" role="alert">{{ t.confirmDelete }}
              <button [disabled]="busy()" (click)="remove(n)">{{ t.doDelete }}</button>
              <button (click)="removing.set(null); error.set(null)">{{ t.keep }}</button>
            </div>
          }
        }
      </div>
    }
    @if (!readOnly()) {
      @if (adding(); as a) {
        <div class="note new">
          <div class="head"><span class="tag">{{ t.tagNew }}</span> <span class="place">{{ a.label }}</span></div>
          <textarea [value]="draft()" (input)="draft.set(val($event))" rows="3" maxlength="4000" [attr.aria-label]="a.label"></textarea>
          <p class="hint">{{ hint }}</p>
          <div class="acts">
            <button class="primary" [disabled]="busy() || draft().trim() === ''" (click)="saveNew(a.anchor)">{{ t.save }}</button>
            <button [disabled]="busy()" (click)="adding.set(null); error.set(null)">{{ t.cancel }}</button>
          </div>
        </div>
      } @else if (addLabel()) {
        <button class="link add" (click)="start()">{{ addLabel() }}</button>
      }
    }
  `,
  styles: `
    :host { display: block; }
    .note { margin: 6px 0; padding: 6px 11px 7px; border-left: 3px solid var(--note-rule); background: var(--note); border-radius: 0 8px 8px 0; font-size: 13px; max-width: 96ch; }
    .note.old { border-left-style: dashed; }
    .head { display: flex; gap: 4px 10px; align-items: baseline; flex-wrap: wrap; font-size: 12px; }
    .tag { font-size: 10.5px; font-weight: 650; color: var(--note-edge); border: 1px solid var(--note-rule); border-radius: 99px; padding: 0 7px; }
    .place { font-weight: 600; overflow-wrap: anywhere; }
    .when { color: var(--soft); }
    a { color: var(--link); cursor: pointer; } a:hover { text-decoration: underline; }
    .text { margin: 3px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; }
    .mark { margin: 3px 0 0; font-size: 12px; color: var(--look-edge); }
    .hint { margin: 4px 0; font-size: 12px; color: var(--soft); }
    textarea { display: block; width: 100%; margin-top: 5px; font: inherit; font-size: 13px; padding: 5px 8px; border-radius: 7px; border: 1px solid var(--line); background: var(--panel); color: var(--ink); resize: vertical; }
    .acts { display: flex; gap: 6px; margin-top: 5px; }
    .acts button, .confirm button { font-size: 12.5px; padding: 2px 10px; }
    .confirm { margin-top: 5px; font-size: 12.5px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    button.link.add { border: none; background: none; padding: 0; color: var(--link); font-size: 12.5px; cursor: pointer; }
    button.link.add:hover { text-decoration: underline; }
  `,
})
export class NotesComponent {
  /** All notes of the project; this block shows those at its place. */
  readonly notes = input.required<readonly NoteView[]>();
  readonly place = input.required<NotePlace>();
  readonly save = input<SaveNote | null>(null);
  /** The link that opens a new note at the place; empty: none. */
  readonly addLabel = input(T().notes.add);
  /** In a list of all notes, each says where it stands. */
  readonly showPlace = input(false);
  /** The questions of the classification by id, to name them. */
  readonly titles = input<Readonly<Record<string, string>>>({});
  /** A note at lines was clicked: the line to go to. */
  readonly jump = output<number>();
  readonly t = T().notes;
  readonly hint = noteHint();
  readonly here = computed(() => sortedNotes(this.notes().filter((n) => isAt(n.anchor, this.place()))));
  readonly readOnly = computed(() => this.save() === null);
  readonly adding = signal<{ anchor: NewAnchor; label: string } | null>(null);
  readonly editing = signal<NoteView | null>(null);
  readonly removing = signal<NoteView | null>(null);
  readonly draft = signal("");
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  readonly lines = linesText;
  placeOf(n: NoteView): string {
    return placeText(n.anchor, this.titles());
  }
  date(n: NoteView): string {
    return dateLine(n);
  }
  now(n: NoteView): string {
    return nowText(n);
  }

  /** Opens a new note at the place, or at the given anchor (lines of a file). */
  start(anchor: NewAnchor = newAnchorOf(this.place()), label = this.t.at(anchor.kind === "file" && anchor.lines ? linesText(anchor.lines) : this.t.here)): void {
    this.error.set(null);
    this.editing.set(null);
    this.draft.set("");
    this.adding.set({ anchor, label: anchor.kind === "file" && anchor.lines === null ? this.t.wholeFileNew : label });
  }
  edit(n: NoteView): void {
    this.error.set(null);
    this.adding.set(null);
    this.draft.set(n.text);
    this.removing.set(null);
    this.editing.set(n);
  }

  private async send(change: NoteChange): Promise<boolean> {
    const save = this.save();
    if (!save || this.busy()) return false;
    this.busy.set(true);
    try {
      const error = await save(change);
      this.error.set(error);
      return error === null;
    } finally {
      this.busy.set(false);
    }
  }
  async saveNew(anchor: NewAnchor): Promise<void> {
    if (await this.send({ add: { anchor, text: this.draft() } })) this.adding.set(null);
  }
  async saveChange(n: NoteView): Promise<void> {
    const original = this.editing();
    if (original?.id === n.id && await this.send({ change: { id: n.id, text: this.draft() }, version: original.version })) this.editing.set(null);
  }
  async remove(n: NoteView): Promise<void> {
    const original = this.removing();
    if (original?.id === n.id && await this.send({ remove: n.id, version: original.version })) this.removing.set(null);
  }
  val(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
  }
}
