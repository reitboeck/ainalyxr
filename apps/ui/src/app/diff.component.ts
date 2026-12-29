import { ChangeDetectionStrategy, Component, ElementRef, effect, input, output, signal, viewChild, type AfterViewInit, type OnDestroy } from "@angular/core";
import { queryReview, shell } from "./api.js";
import type { Comparison, ComparedFile, TextComparison } from "./comparison.js";
import { fileLabel, sideLabel } from "./comparison.js";
import { T } from "./i18n/index.js";
import { monacoTheme, pageVariable, theme } from "./theme.js";

@Component({
  selector: "av-lines", changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<div #host></div>',
  styles: ':host { display:block; min-height: 240px; flex:1; position:relative } div { position:absolute; inset:0 }',
})
export class LinesComponent {
  readonly pages = input.required<TextComparison>();
  readonly failed = output<string>();
  readonly host = viewChild.required<ElementRef<HTMLElement>>("host");
  constructor() {
    effect((onCleanup) => {
      const el = this.host().nativeElement, pages = this.pages(), now = theme();
      const { left, right, language } = pages;
      if (left.text === null || right.text === null) return;
      const before = left.text, after = right.text;
      let disposed = false;
      const dispose: (() => void)[] = [];
      onCleanup(() => { disposed = true; for (const f of dispose.reverse()) f(); });
      void import("./monaco.js").then(({ editor, ensureStyles }) => {
        if (disposed) return;
        ensureStyles();
        const original = editor.createModel(before, language);
        dispose.push(() => original.dispose());
        const modified = editor.createModel(after, language);
        dispose.push(() => modified.dispose());
        const view = editor.createDiffEditor(el, {
          theme: monacoTheme(editor, now, pageVariable), automaticLayout: true, readOnly: true, domReadOnly: true,
          originalEditable: false, renderMarginRevertIcon: false, renderGutterMenu: false, links: false,
          contextmenu: false, quickSuggestions: false, minimap: { enabled: false }, scrollBeyondLastLine: false,
          renderSideBySide: true, useInlineViewWhenSpaceIsLimited: false, ignoreTrimWhitespace: false,
          fontSize: 13, lineNumbersMinChars: 3, maxComputationTime: 0,
        });
        dispose.push(() => view.dispose());
        view.setModel({ original, modified });
      }).catch((e: Error) => { if (!disposed) this.failed.emit(e.message); });
    });
  }
}

@Component({
  selector: "av-file-diff", imports: [LinesComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    dialog { background:var(--panel); color:var(--ink); width:94vw; max-width:94vw; max-height:92vh;
      padding:18px; border:1px solid var(--line); border-radius:12px; box-sizing:border-box; }
    dialog[open] { display:flex; flex-direction:column; gap:10px; }
    dialog:has(av-lines) { height:92vh; }
    dialog::backdrop { background:rgba(0,0,0,.4) }
    header, .entry, footer { display:flex; align-items:center; gap:8px; }
    header b, input { flex:1; min-width:0; }
    header b, section { overflow-wrap:anywhere; }
    .panes { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; }
    section { padding:8px 12px; border:1px solid var(--line); border-radius:7px; }
    .entry { margin:6px 0; flex-wrap:wrap; }
    small, footer { color:var(--soft); }
    p { margin:0; }
    .issue { color:var(--look-rule); }
    .meta { max-height:38vh; overflow:auto; }
  `,
  template: `
    <dialog #panel aria-labelledby="diff-title" (close)="closed.emit()" (cancel)="closed.emit()">
      <header><b id="diff-title">{{ t.fileTitle }} · {{ file().path }}</b>
        <button class="dismiss" (click)="panel.close()">{{ t.close }}</button>
      </header>
      <div class="meta">
        <p>{{ label(file()) }}</p>
        @if (points().length) { <p>{{ t.details }} · {{ points().join(", ") }}</p> }
        @if (copies().length) { <p>{{ t.copies }} {{ copies().join(" · ") }}</p> }
        <div class="panes">
          @for (side of sides; track side; let i = $index) {
            @let f = file()[side];
            @let p = pages()?.[side];
            <section>
              <b>{{ i ? t.to : t.from }} · {{ labels()[i] }}</b>
              @if (f) { <div>{{ role(f) }}</div><div><small>SHA-256 · {{ f.sha256 }}</small></div> }
              @if (i ? file().gapRight : file().gapLeft) { <div>{{ i ? file().gapRight : file().gapLeft }}</div> }
              @if (f?.readable && (!i || !working())) {
                <div class="entry">
                  <input [attr.aria-label]="(i ? t.to : t.from) + ' · ' + t.folder" [placeholder]="t.folder" [value]="folders()[i]"
                    (input)="change(i, $any($event.target).value)" (keydown.enter)="load()" />
                  @if (shell) { <button (click)="pick(i)">{{ t.choose }}</button> }
                </div>
              }
              @if (p) {
                {{ t.source[p.source] }} ·
                @if (p.problem) { <span class="issue">{{ t.problem[p.problem] }}</span> }
                @else { {{ p.encoding }} {{ p.endings }} }
              }
            </section>
          }
        </div>
      </div>
      <footer><button class="load" [disabled]="loading()" (click)="load()">{{ t.load }}</button>{{ t.folderHint }}</footer>
      @if (error()) { <p role="alert">{{ error() }}</p> }
      @if (loading()) { <p aria-live="polite">{{ t.loading }}</p> }
      @if (pages(); as p) {
        @if (p.left.text !== null && p.right.text !== null) {
          <p>{{ t.readOnly }} @if (p.formatOnly) { {{ t.format }} }</p>
          <av-lines [pages]="p" (failed)="error.set($event)" />
        } @else { <p class="fallback">{{ t.fileOnly }}</p> }
      }
    </dialog>
  `,
})
export class FileDiffComponent implements AfterViewInit, OnDestroy {
  readonly data = input.required<Comparison>();
  readonly file = input.required<ComparedFile>();
  readonly working = input.required<boolean>();
  readonly labels = input.required<string[]>();
  readonly closed = output<void>();
  readonly t = T().compare;
  readonly shell = shell;
  readonly label = fileLabel;
  readonly role = sideLabel;
  readonly sides = ["left", "right"] as const;
  readonly panel = viewChild.required<ElementRef<HTMLDialogElement>>("panel");
  readonly loading = signal(false);
  readonly pages = signal<TextComparison | null>(null);
  readonly error = signal("");
  readonly folders = signal<[string, string]>(["", ""]);
  private sequence = 0;
  ngAfterViewInit() { this.panel().nativeElement.showModal(); void this.load(); }
  ngOnDestroy() { this.sequence++; }
  points() { return this.data().points.filter((p) => p.files.includes(this.file().id)).map((p) => p.id); }
  copies() {
    const index = this.file().candidates;
    if (index === null) return [];
    const group = this.data().moves[index]!;
    return (this.file().left ? group.after : group.before).map((id) => this.data().files[id]!.path);
  }
  change(i: number, value: string) {
    this.sequence++;
    this.pages.set(null);
    this.error.set("");
    this.loading.set(false);
    this.folders.update(([left, right]) => [i === 0 ? value : left, i === 1 ? value : right]);
  }
  async pick(i: number) {
    const count = this.sequence;
    try {
      const path = await shell?.pickDirectory();
      if (path && count === this.sequence) { this.change(i, path); await this.load(); }
    } catch (e) { if (count === this.sequence) this.error.set((e as Error).message); }
  }
  async load() {
    const count = ++this.sequence;
    this.pages.set(null);
    this.error.set("");
    this.loading.set(true);
    try {
      const pages = await queryReview("/api/compare/file", {
        token: this.data().token, file: this.file().id, folders: this.folders(),
      });
      if (count === this.sequence && pages.path === this.file().path) this.pages.set(pages);
    } catch (e) { if (count === this.sequence) this.error.set((e as Error).message); }
    finally { if (count === this.sequence) this.loading.set(false); }
  }
}
