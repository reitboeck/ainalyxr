import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, input, output, signal, viewChild } from "@angular/core";
import type { AfterViewInit, OnDestroy } from "@angular/core";
import type { editor as Monaco } from "monaco-editor/editor";
import type { FileView, NoteView } from "./api.js";
import { T } from "./i18n/index.js";
import type { Break } from "./layout.js";
import type { SaveNote } from "./notes.component.js";
import { dateLine, linesText, notesAtLine, selectedLines } from "./notes.js";
import { monacoTheme, pageVariable, theme } from "./theme.js";

type Mode = "all" | "outline" | "none";
type Runtime = typeof import("./monaco.js");

/**
 * One file: the unchanged code. Explanations of the model appear between the lines as view
 * zones, and so does a contradiction a tool found at a line; they are never part of the
 * text, so line numbers stay those of the file. What else is known about the file stands
 * beside it, in a window of its own. The reviewer's notes stand in a column of their own beside
 * the code (decision 51); a note at lines leaves only a grey bar beside its lines, as
 * long as the file is as it was when the note was written. A click on the bar opens the note
 * below its lines, a second one closes it (section 53). Selecting lines only reads them: nothing
 * can be typed.
 */
@Component({
  selector: "av-file-view",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let v = view();
    <header>
      <div class="title">
        <span class="crumb">@if (v.component) { {{ t.viewer.component }} <b>{{ v.component }}</b> › } {{ dir() }}</span>
        <h1>{{ name() }}</h1>
        <span class="soft">{{ t.viewer.lines(v.entry.lines) }} · {{ v.entry.language ?? t.viewer.text }}</span>
      </div>
      <div class="actions">
        @if (saveNote() && v.text !== null) {
          <button class="note-btn" (click)="noteLines()" [title]="t.viewer.noteHint">{{ t.viewer.noteAt(selectedText()) }}</button>
        }
        @if (v.explanation && !v.explanation.stale) {
          <button [attr.aria-pressed]="mode() === 'all'" (click)="mode.set('all')">{{ t.viewer.withComment }}</button>
          <button [attr.aria-pressed]="mode() === 'outline'" (click)="mode.set('outline')">{{ t.viewer.outline }}</button>
          <button [attr.aria-pressed]="mode() === 'none'" (click)="mode.set('none')">{{ t.viewer.codeOnly }}</button>
        }
      </div>
    </header>

    <div #host class="editor" [hidden]="v.text === null"></div>
    <div #measure class="measure"></div>
    @if (failure(); as message) { <p class="warn" role="alert">{{ message }}</p> }
  `,
  styleUrl: "./file-view.component.css",
})
export class FileViewComponent implements AfterViewInit, OnDestroy {
  readonly t = T();
  readonly view = input.required<FileView>();
  /** Where to go; `n` changes with every jump, so the same line can be gone to again. */
  readonly jump = input<{ line: number; n: number }>({ line: 1, n: 0 });
  /** Imports of this file that contradict the layers the overview claims. */
  readonly breaks = input<readonly Break[]>([]);
  /** The service refuses every call before this; the button must not suggest otherwise. */

  readonly reviewNotes = input<readonly NoteView[] | null>(null);
  readonly saveNote = input<SaveNote | null>(null);
  /** Notes at lines of this file as it is now; those written to an earlier state are not placed between lines. */
  private readonly lineNotes = computed(() => (this.reviewNotes() ?? []).filter((n) => n.anchor.kind === "file" && n.anchor.path === this.view().entry.path && n.anchor.lines !== null && n.now === "gleich"));
  /** The lines selected in the viewer; the cursor's line when nothing is selected. */
  readonly selected = signal<[number, number]>([1, 1]);
  readonly selectedText = computed(() => linesText(this.selected()));
  /** A new note at the selected lines is asked for; it is written in the notes column. */
  readonly noteAt = output<[number, number]>();
  /** The notes opened in the code by a click on their bar; closed again when another file is shown. */
  readonly opened = signal<ReadonlySet<string>>(new Set());
  private bars: Monaco.IEditorDecorationsCollection | null = null;

  readonly mode = signal<Mode>("all");
  readonly failure = signal<string | null>(null);

  private readonly host = viewChild.required<ElementRef<HTMLDivElement>>("host");
  private readonly measure = viewChild.required<ElementRef<HTMLDivElement>>("measure");
  private readonly ready = signal<Runtime | null>(null);
  private instance: Monaco.IStandaloneCodeEditor | null = null;
  private zones: string[] = [];
  private hit: Monaco.IEditorDecorationsCollection | null = null;
  private shownPath = "";
  private width = 0;
  /** What was last scrolled to; a new note does not scroll the code away. */
  private revealed = "";

  constructor() {
    // The viewer follows the colour scheme; Monaco's theme is global, so every viewer sets the same one.
    effect(() => {
      const now = theme();
      const runtime = this.ready();
      if (runtime) monacoTheme(runtime.editor, now, pageVariable);
    });
    effect(() => {
      const runtime = this.ready();
      const view = this.view();
      const mode = this.mode();
      const jump = this.jump();
      const breaks = this.breaks();
      const notes = this.lineNotes();
      const opened = this.opened();
      if (!runtime || !this.instance) return;
      if (view.entry.path !== this.shownPath || this.instance.getValue() !== (view.text ?? "")) {
        this.instance.getModel()?.dispose();
        this.instance.setModel(runtime.editor.createModel(view.text ?? "", view.entry.language ?? "plaintext"));
        this.shownPath = view.entry.path;
        this.selected.set([1, 1]);
        this.revealed = "";
        if (opened.size > 0) this.opened.set(new Set()); // the effect runs again with none open
      }
      this.renderBars(notes);
      this.renderZones(runtime, view, mode, breaks, notes);
      const key = `${view.entry.path}|${jump.n}|${jump.line}|${mode}`;
      if (key !== this.revealed) {
        this.revealed = key;
        this.reveal(jump.line);
      }
    });
  }

  ngAfterViewInit(): void {
    import("./monaco.js").then((runtime) => {
      runtime.ensureStyles();
      this.instance = runtime.editor.create(this.host().nativeElement, {
        // A viewer, not an editor: the text cannot be changed and edit affordances are off.
        readOnly: true,
        domReadOnly: true,
        contextmenu: false,
        quickSuggestions: false,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        renderLineHighlight: "line",
        automaticLayout: true,
        fontSize: 13.5,
        lineNumbersMinChars: 4,
        // Room for the bars of the reviewer's notes beside the line numbers.
        lineDecorationsWidth: 14,
        theme: monacoTheme(runtime.editor, theme(), pageVariable),
      });
      this.instance.onDidLayoutChange((info) => {
        if (info.contentWidth === this.width) return;
        this.width = info.contentWidth; // explanations wrap to the new width, so their height changes
        const now = this.ready();
        if (now) this.renderZones(now, this.view(), this.mode(), this.breaks(), this.lineNotes());
      });
      // A click on a note's bar opens the notes at that line, or closes them if one is open.
      this.instance.onMouseDown((event) => {
        const line = event.target.position?.lineNumber;
        if (event.target.type !== runtime.editor.MouseTargetType.GUTTER_LINE_DECORATIONS || !line) return;
        if (!event.target.element?.classList.contains("av-note-bar")) return; // e.g. a folding arrow
        const ids = notesAtLine(this.lineNotes(), line).map((n) => n.id);
        if (ids.length === 0) return;
        const now = new Set(this.opened());
        const anyOpen = ids.some((id) => now.has(id));
        for (const id of ids) anyOpen ? now.delete(id) : now.add(id);
        this.opened.set(now);
      });
      this.instance.onDidChangeCursorSelection((event) => this.selected.set(selectedLines(event.selection)));
      this.ready.set(runtime);
    }, (error: unknown) => this.failure.set(this.t.viewer.failed(String(error))));
  }

  ngOnDestroy(): void {
    this.instance?.getModel()?.dispose();
    this.instance?.dispose();
  }

  /** Opens a note at the selected lines, in the notes column. */
  noteLines(): void {
    this.noteAt.emit(this.selected());
  }

  private renderZones(runtime: Runtime, view: FileView, mode: Mode, breaks: readonly Break[], notes: readonly NoteView[]): void {
    const instance = this.instance;
    if (!instance) return;
    const sections = mode === "none" || !view.explanation || view.explanation.stale ? []
      : view.explanation.sections.filter((s) => mode === "all" || s.level === 1);
    const box = this.measure().nativeElement;
    const charWidth = instance.getOption(runtime.editor.EditorOption.fontInfo).typicalHalfwidthCharacterWidth;
    const lines = (view.text ?? "").split("\n");
    box.style.width = `${Math.max(240, instance.getLayoutInfo().contentWidth - 40)}px`;
    instance.changeViewZones((accessor) => {
      for (const id of this.zones) accessor.removeZone(id);
      this.zones = [];
      const place = (node: HTMLElement, line: number) => {
        box.append(node);
        const height = node.offsetHeight + 12;
        node.remove();
        this.zones.push(accessor.addZone({ afterLineNumber: line - 1, heightInPx: height, domNode: node }));
      };
      // A fact, so it stays whatever the mode hides of the model's explanations.
      for (const b of breaks) {
        const node = document.createElement("div");
        const inner = document.createElement("div");
        inner.className = "av-zone fact";
        const title = document.createElement("b");
        title.textContent = this.t.viewer.contradiction(b.fromLayer, b.toLayer);
        const who = document.createElement("small");
        who.textContent = this.t.viewer.breakWho(b.line);
        const text = document.createElement("p");
        text.textContent = this.t.viewer.breakText(b.fromLayer, b.toLayer, b.to);
        inner.append(title, who, text);
        node.append(inner);
        place(node, b.line);
      }
      for (const section of sections) {
        const node = document.createElement("div");
        const inner = document.createElement("div");
        inner.className = `av-zone l${section.level}${section.look ? " look" : ""}`;
        const source = lines[section.first - 1] ?? "";
        if (section.level === 2) inner.style.marginLeft = `${(source.length - source.trimStart().length) * charWidth}px`;
        const title = document.createElement("b");
        title.textContent = section.title;
        const who = document.createElement("small");
        who.textContent = this.t.viewer.sectionWho(section.look, section.first, section.last);
        const text = document.createElement("p");
        text.textContent = section.text;
        inner.append(title, who, text);
        node.append(inner);
        place(node, section.first);
      }
      // An opened note stands below its last line, in grey: the reviewer's text, never part of the file.
      for (const n of notes) {
        if (n.anchor.kind !== "file" || n.anchor.lines === null || !this.opened().has(n.id)) continue;
        const node = document.createElement("div");
        const inner = document.createElement("div");
        inner.className = "av-zone note open";
        const title = document.createElement("b");
        title.textContent = this.t.viewer.note;
        const who = document.createElement("small");
        who.textContent = this.t.viewer.noteWho(linesText(n.anchor.lines), dateLine(n));
        const text = document.createElement("p");
        text.textContent = n.text;
        inner.append(title, who, text);
        node.append(inner);
        place(node, n.anchor.lines[1] + 1);
      }
    });
  }

  /** A grey bar beside the lines of each note to the file as it is now; the tooltip says what a click does. */
  private renderBars(notes: readonly NoteView[]): void {
    const instance = this.instance;
    if (!instance) return;
    const decorations = notes.flatMap((n) => n.anchor.kind === "file" && n.anchor.lines ? [{
      range: { startLineNumber: n.anchor.lines[0], startColumn: 1, endLineNumber: n.anchor.lines[1], endColumn: 1 },
      options: { isWholeLine: true, linesDecorationsClassName: "av-note-bar", linesDecorationsTooltip: this.t.viewer.noteBar(linesText(n.anchor.lines)) },
    }] : []);
    if (this.bars) this.bars.set(decorations);
    else this.bars = instance.createDecorationsCollection(decorations);
  }

  reveal(line: number): void {
    const instance = this.instance;
    if (!instance || line < 1) return;
    instance.revealLineInCenter(line);
    this.hit?.clear();
    if (line > 1) {
      this.hit = instance.createDecorationsCollection([
        { range: { startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: 1 }, options: { isWholeLine: true, className: "av-line-hit" } },
      ]);
    }
  }

  name(): string {
    const path = this.view().entry.path;
    return path.slice(path.lastIndexOf("/") + 1);
  }
  dir(): string {
    const path = this.view().entry.path;
    return path.includes("/") ? path.slice(0, path.lastIndexOf("/") + 1) : "";
  }
}
