import { InlineActionDirective } from "./inline-action.directive.js";
import { planQuestion, planEffect } from "./names.js";
import { StepHelpComponent } from "./step-help.component.js";
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import { PathComponent } from "./path.component.js";
import type { ClassChange, Classification, ClassRow, NoteView } from "./api.js";
import { confirmLabel, GROUPS, headNotes, lacks, presetNote, TAGS } from "./classification.js";
import { T } from "./i18n/index.js";
import type { Jump } from "./overview.component.js";
import { NotesComponent, type SaveNote } from "./notes.component.js";
import type { NotePlace } from "./notes.js";

/**
 * The classification: every answer is pre-set with where it comes from, and the user confirms
 * or changes it. Nothing is stored here; each click is a change the service accepts or
 * refuses, and what is shown afterwards is the service's answer. Only a reason being typed
 * lives here until the row is confirmed.
 */
@Component({
  selector: "av-classification",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: block; padding: 16px 26px 70px; font-size: 13.5px; }
    .wrap { max-width: 1040px; }
    h1 { font-size: 19px; margin: 0 0 6px; }
    h2 { font-size: 15px; margin: 26px 0 4px; display: flex; gap: 12px; align-items: baseline; flex-wrap: wrap; }
    h2 span { font-weight: 400; }
    p { margin: 0 0 8px; max-width: 96ch; }
    a { color: var(--link); cursor: pointer; } a:hover { text-decoration: underline; }
    .soft { color: var(--soft); } .small { font-size: 12.5px; } .mono { font-family: var(--mono); font-size: 12px; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); border-radius: 0 8px 8px 0; padding: 7px 12px; margin: 10px 0; }
    .fixed { background: var(--fact); border-left: 3px solid var(--fact-rule); border-radius: 0 8px 8px 0; padding: 7px 12px; margin: 10px 0; }
    .q { background: var(--panel); border: 1px solid var(--line); border-radius: 9px; padding: 10px 14px; margin: 8px 0; display: grid; grid-template-columns: minmax(0, 1fr) 150px; gap: 4px 12px; align-items: start; }
    .q.look { border-color: var(--look-rule); box-shadow: inset 3px 0 0 var(--look-rule); }
    .q.ok { border-color: var(--fact-rule); }
    .title { font-weight: 650; font-size: 14px; display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; }
    .answer { font-weight: 400; display: inline-flex; gap: 4px; align-items: center; }
    .answer button, .choice button { padding: 1px 10px; font-size: 12.5px; }
    button[aria-pressed="true"] { border-color: var(--accent-rule); background: var(--sel); color: var(--ink); font-weight: 600; }
    .value { margin-top: 3px; overflow-wrap: anywhere; display: flex; gap: 4px 12px; align-items: baseline; flex-wrap: wrap; }
    .own { color: var(--look-edge); }
    .choice { display: flex; gap: 6px; flex-wrap: wrap; align-items: baseline; margin-top: 6px; }
    .ev { margin: 5px 0 0; padding: 0; list-style: none; font-size: 12.5px; }
    .ev li { margin: 3px 0; display: flex; gap: 8px; align-items: baseline; overflow-wrap: anywhere; }
    .ev a { margin-left: 6px; white-space: nowrap; }
    .tag { flex: none; display: inline-block; padding: 0 7px; border-radius: 99px; font-size: 10.5px; font-weight: 650; white-space: nowrap; }
    .tag.ai { color: var(--ai-edge); border: 1px solid var(--ai-rule); background: var(--ai); }
    .tag.fact { color: var(--fact-edge); border: 1px solid var(--fact-rule); background: var(--fact); }
    .tag.vg { color: var(--soft); border: 1px dashed var(--soft); }
    .tag.you { color: var(--ink); border: 1px solid var(--ink); }
    .tag.zu { color: var(--env-edge); border: 1px solid var(--env-rule); background: var(--env); }
    .sw { font-size: 12px; color: var(--soft); margin-top: 5px; }
    .note { font-size: 12.5px; margin-top: 6px; color: var(--look-edge); }
    .note.past { color: var(--soft); }
    .reason { margin-top: 6px; display: flex; gap: 8px; align-items: center; font-size: 12.5px; flex-wrap: wrap; }
    .reason .note { margin: 0; }
    .reason input { flex: 1 1 240px; font-size: 12.5px; padding: 3px 8px; background: var(--bg); }
    .reason button { font-size: 12.5px; padding: 2px 10px; }
    .confirm { display: flex; gap: 6px; align-items: center; font-size: 12.5px; justify-self: end; white-space: nowrap; cursor: pointer; }
    .confirm.need { color: var(--soft); cursor: default; }
  `,
  template: `
    <div class="wrap">
      <h1>{{ t.classification.title }}</h1>
      <p>{{ t.classification.intro }}</p>
      @for (n of notes(); track $index) { <p [class]="n.kind === 'soft' ? 'soft small' : n.kind" [attr.role]="n.kind === 'warn' ? 'status' : null">{{ n.text }}</p> }

      @for (g of groups; track g.key) {
        <h2>{{ g.title }} <span class="soft small">{{ g.sub }}</span></h2>
        @if (g.hint) { <p class="soft small">{{ g.hint }}</p> }
        @for (r of rowsOf(g.key); track r.id) {
          <div class="q" [class.look]="attention(r)" [class.ok]="r.status === 'confirmed'">
            <div>
              <div class="title">{{ planQuestion(r.id, r.title) }}
                <button class="question-local" (click)="clarify.emit(r.id)">{{ t.interview.newQuestion }}</button>
                @if (blocked(r.id)) { <span class="warn">{{ t.interview.settings }}</span> }
                @if (r.kind === "yn") {
                  <span class="answer">
                    <button [attr.aria-pressed]="r.value === true" [disabled]="locked()" (click)="answer(r, true)">{{ t.classification.yes }}</button>
                    <button [attr.aria-pressed]="r.value === false" [disabled]="locked()" (click)="answer(r, false)">{{ t.classification.no }}</button>
                    <span class="small" [class.own]="r.changed" [class.soft]="!r.changed">{{ presetNote(r) }}</span>
                  </span>
                }
              </div>
              <av-step-help [step]="r.id" />
              @if (r.kind === "text") {
                @if (editing() === r.id) {
                  <div class="reason">
                    <input [value]="ownText()" (input)="ownText.set(val($event))" (keydown.enter)="saveText(r)" maxlength="400" [attr.aria-label]="t.classification.ownText(planQuestion(r.id, r.title))" />
                    <button [disabled]="ownText().trim() === ''" (click)="saveText(r)">{{ t.classification.take }}</button>
                    <button (click)="editing.set(null)">{{ t.classification.cancel }}</button>
                  </div>
                } @else {
                  <div class="value">
                    @if (r.value !== null) { <span>{{ r.value }}</span> } @else { <span class="soft">{{ t.classification.noValue }}</span> }
                    <span class="small" [class.own]="r.changed" [class.soft]="!r.changed">{{ presetNote(r) }}</span>
                    @if (!locked()) {
                      <a avAction class="small" (click)="edit(r)">{{ r.value === null ? t.classification.give : t.classification.change }}</a>
                      @if (r.changed) { <a avAction class="small" (click)="alter.emit({ answer: { id: r.id, value: null } })">{{ t.classification.backToProposal }}</a> }
                    }
                  </div>
                }
              }
              @if (r.id === "S12" || r.id === "S13") {
                <!-- The frame holds both: here they are shown and confirmed, never chosen. -->
                <div class="value">
                  @if (r.value !== null) { <span>{{ r.value }}</span> } @else { <span class="own">{{ t.classification.notSet }}</span> }
                  <span class="soft small">{{ presetNote(r) }}</span>
                  <a avAction class="small" (click)="frame.emit()">{{ r.value === null ? t.classification.setInFrame : t.classification.changeInFrame }}</a>
                  @if (r.id === "S13" && view().environment; as e) { <a avAction class="small" (click)="env.emit()">{{ e.picture ? t.classification.seeWithPicture : t.classification.see }}</a> }
                </div>
              } @else if (r.kind === "pick") {
                <div class="choice">
                  @for (o of r.options; track o) { <button [attr.aria-pressed]="r.value === o" [disabled]="locked()" (click)="alter.emit({ answer: { id: r.id, value: o } })">{{ r.labels[o] ?? o }}</button> }
                  <span class="soft small">{{ presetNote(r) }}</span>
                </div>
              }
              <ul class="ev">
                @for (e of r.evidence; track $index) {
                  <li><span class="tag" [class]="e.kind">{{ tags[e.kind] }}</span>
                    <span>{{ e.text }}@for (p of e.places; track $index) { <a avAction class="mono place" (click)="open.emit({ path: p.path, line: p.line })"><av-path [path]="p.path" />:{{ p.line }}</a> }</span></li>
                }
              </ul>
              @if (r.status === "reopened") { <div class="note">{{ t.classification.rowReopened }}</div> }
              @if (r.id === "S13" && view().environment?.changes?.length) { <div class="note">{{ t.classification.catalogueChanged(view().environment!.changes.join(" ")) }}</div> }
              @if (r.id === "S9" && !r.changed && view().environment) { <div class="soft small">{{ t.classification.s9FromEnv }}</div> }
              @if (r.look) { <div class="note" [class.past]="r.status === 'confirmed'">{{ r.look }}</div> }
              @if (r.kind === "yn" && !r.found && !r.changed) {
                <div class="soft small">{{ t.classification.nothingFound }}</div>
              }
              @if (r.kind === "yn" && r.changed) {
                <div class="reason"><span class="note">{{ t.classification.deviation }}</span>
                  <input [value]="draft(r)" (input)="setDraft(r, val($event))" [disabled]="locked() || r.status === 'confirmed'" maxlength="400"
                    [placeholder]="t.classification.deviationPlaceholder" [attr.aria-label]="t.classification.deviationLabel(planQuestion(r.id, r.title))" /></div>
              }
              <div class="sw"><b>{{ t.names.consequence }}</b> · {{ planEffect(r.id, r.switches) }}
                @if (r.group !== "auch") { <details><summary>{{ t.names.details }}</summary>{{ r.id }} · {{ r.title }}</details> }</div>
              <!-- The user's own notes stand beside the reason of a deviation, which stays as it is; they change no answer. -->
              @if (reviewNotes(); as ns) { <av-notes [notes]="ns" [place]="placeOf(r)" [save]="saveNote()" [addLabel]="t.classification.note" /> }
            </div>
            <label class="confirm" [class.need]="!canTick(r)">
              <input type="checkbox" [checked]="r.status === 'confirmed'" [disabled]="!canTick(r)" (change)="tick(r, $event)" /> {{ label(r) }}
            </label>
          </div>
        }
      }
    </div>
  `,
  imports: [InlineActionDirective, StepHelpComponent, NotesComponent, PathComponent],
})
export class ClassificationComponent {
  readonly planQuestion = planQuestion;
  readonly planEffect = planEffect;
  readonly view = input.required<Classification>();
  readonly clarify = output<string>();
  readonly questions = input<readonly { id: string; status: string }[]>([]);
  blocked(id: string) {
    return this.questions().some(q => q.status !== "confirm" && (q.id === id ||
      (q.id === "environment" && id === "S13") || (q.id === "threat" && id === "S12")));
  }
  /** Not named "change": the native change event of the inputs below bubbles to the host and would arrive at the same binding. */
  readonly alter = output<ClassChange>();
  readonly open = output<Jump>();
  /** The user wants to see the target environment: its points and the comparison. */
  readonly env = output<void>();
  /** The user wants to set or change what the frame holds: the environment, the threat assumption. */
  readonly frame = output<void>();
  readonly reviewNotes = input<readonly NoteView[] | null>(null);
  readonly saveNote = input<SaveNote | null>(null);
  /** One place per question, kept, so that the blocks of notes are not given a new one with every check. */
  private readonly places = new Map<string, NotePlace>();
  placeOf(r: ClassRow): NotePlace {
    let place = this.places.get(r.id);
    if (!place) this.places.set(r.id, (place = { kind: "classification", id: r.id }));
    return place;
  }
  /** Reasons being typed; stored only with the confirmation. */
  private readonly drafts = signal<Readonly<Record<string, string>>>({});
  /** The text question whose own wording is being typed. */
  readonly editing = signal<string | null>(null);
  readonly ownText = signal("");
  readonly t = T();
  readonly groups = GROUPS;
  readonly tags = TAGS;
  readonly notes = computed(() => headNotes(this.view()));
  /** Laid down: nothing can be changed before "Einstufung ändern". */
  readonly locked = computed(() => this.view().fixed !== null);
  readonly presetNote = presetNote;

  rowsOf(group: ClassRow["group"]): ClassRow[] {
    return this.view().rows.filter((r) => r.group === group);
  }
  attention(r: ClassRow): boolean {
    return r.status !== "confirmed" && (r.look !== null || r.changed || r.status === "reopened");
  }
  draft(r: ClassRow): string {
    return this.drafts()[r.id] ?? r.reason;
  }
  setDraft(r: ClassRow, text: string): void {
    this.drafts.update((all) => ({ ...all, [r.id]: text }));
  }
  label(r: ClassRow): string {
    return confirmLabel(r, this.draft(r));
  }
  canTick(r: ClassRow): boolean {
    return !this.locked() && (r.status === "confirmed" || (!this.blocked(r.id) && lacks(r, this.draft(r)) === null));
  }
  answer(r: ClassRow, value: boolean): void {
    if (r.value !== value) this.alter.emit({ answer: { id: r.id, value } });
  }
  edit(r: ClassRow): void {
    this.ownText.set(typeof r.value === "string" && r.changed ? r.value : "");
    this.editing.set(r.id);
  }
  saveText(r: ClassRow): void {
    const text = this.ownText().trim();
    if (text === "") return;
    this.editing.set(null);
    this.alter.emit({ answer: { id: r.id, value: text } });
  }
  /** The tick shows what the service has stored: it is set back here and follows the answer. */
  tick(r: ClassRow, event: Event): void {
    const box = event.target as HTMLInputElement;
    const wanted = box.checked;
    box.checked = r.status === "confirmed";
    if (!wanted) return this.alter.emit({ reopen: r.id });
    this.alter.emit({ confirm: [{ id: r.id, ...(r.kind === "yn" && r.changed ? { reason: this.draft(r) } : {}) }] });
  }
  val(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
