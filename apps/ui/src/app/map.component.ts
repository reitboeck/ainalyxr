import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import type { Overview } from "./api.js";
import { T } from "./i18n/index.js";
import type { Jump } from "./overview.component.js";
import { breaksOf } from "./layout.js";

/** The overview as a tree to navigate by. Every entry is a claim of the model; the dots mark contradictions a tool found. */
@Component({
  selector: "av-map",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: block; padding: 6px 0 20px; font-size: 12.5px; }
    .item { display: flex; gap: 6px; padding: 2px 10px; cursor: pointer; align-items: baseline; white-space: nowrap; }
    .item:hover { background: var(--sel); }
    .top { font-weight: 600; } .d1 { padding-left: 24px; } .d2 { padding-left: 40px; font-family: var(--mono); font-size: 12px; }
    .text { overflow: hidden; text-overflow: ellipsis; }
    .n { margin-left: auto; color: var(--soft); font-family: var(--mono); font-size: 11px; font-weight: 400; }
    .dot { color: var(--look-edge); flex: none; }
    .q { font-family: var(--mono); font-size: 11px; color: var(--accent); flex: none; }
    .soft { color: var(--soft); }
  `,
  template: `
    @let a = overview().answer;
    @let c = overview().layers;
    <div class="item top" (click)="section.emit('L1')"><span class="q">L1</span><span class="text">{{ t.product }}</span></div>
    <div class="item top" (click)="section.emit('L2')"><span class="q">L2</span><span class="text">{{ t.functions }}</span><span class="n">{{ (a.L2 ?? []).length }}</span></div>
    <div class="item top" (click)="section.emit('L3')"><span class="q">L3</span><span class="text">{{ t.parts }}</span><span class="n">{{ (a.L3 ?? []).length }}</span></div>
    <div class="item top" (click)="section.emit('L4')"><span class="q">L4</span><span class="text">{{ t.structure }}{{ a.L4?.muster ? ": " + a.L4.muster : "" }}</span>
      @if (breaksShown().length > 0) { <span class="dot" [title]="t.breaks">●</span> }</div>
    @for (l of c?.layers ?? []; track $index) {
      <div class="item d1" (click)="section.emit('L4')"><span class="text">{{ l.name }}</span>
        @if (from(l.name).length > 0) { <span class="dot">●</span> }<span class="n">{{ l.files }}</span></div>
      @for (b of from(l.name); track $index) {
        <div class="item d2" (click)="open.emit({ path: b.from, line: b.line })" [title]="t.importOf(b.fromLayer, b.toLayer, b.to)"><span class="text">{{ name(b.from) }}:{{ b.line }}</span></div>
      }
    }
    <div class="item top" (click)="section.emit('L5')"><span class="q">L5·L6</span><span class="text">{{ t.components }}</span><span class="n">{{ (a.L5 ?? []).length }}</span></div>
    @for (k of a.L5 ?? []; track $index) {
      <div class="item d1" (click)="toggle($index)"><span class="text">{{ shown().has($index) ? "▾" : "▸" }} {{ k.komponente }}</span><span class="n">{{ (k.dateien ?? []).length }}</span></div>
      @if (shown().has($index)) {
        @for (d of k.dateien ?? []; track d) { <div class="item d2" (click)="open.emit({ path: d, line: 1 })" [title]="d"><span class="text">{{ name(d) }}</span></div> }
      }
    }
    <div class="item top" (click)="section.emit('L7')"><span class="q">L7</span><span class="text">{{ t.connections }}</span><span class="n">{{ (a.L7?.wege ?? []).length }}</span></div>
    @for (w of a.L7?.wege ?? []; track $index) { <div class="item d1" (click)="section.emit('L7')"><span class="text">{{ w.name }}</span></div> }
    <div class="item top" (click)="section.emit('L8')"><span class="q">L8</span><span class="text">{{ t.outside }}</span><span class="n">{{ (a.L8 ?? []).length }}</span></div>
    <div class="item top soft" (click)="section.emit('nicht')"><span class="text">{{ t.notSeen }}</span><span class="n">{{ (a.nicht_gesehen ?? []).length }}</span></div>
  `,
})
export class MapComponent {
  readonly overview = input.required<Overview>();
  /** A section of the reading view to scroll to. */
  readonly section = output<string>();
  readonly open = output<Jump>();
  readonly t = T().frame.map;
  readonly shown = signal<ReadonlySet<number>>(new Set());
  /** Keys of the contradictions marked irrelevant (decision 85): their dots are not shown. */
  readonly marked = input<ReadonlySet<string>>(new Set());
  private readonly breaks = computed(() => breaksOf(this.overview(), this.marked()));
  readonly breaksShown = this.breaks;

  from(layer: string) { return this.breaks().filter((b) => b.fromLayer === layer); }
  toggle(index: number): void {
    const next = new Set(this.shown());
    if (!next.delete(index)) next.add(index);
    this.shown.set(next);
  }
  name(path: string): string { return path.slice(path.lastIndexOf("/") + 1); }
}
