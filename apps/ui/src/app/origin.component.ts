import { ChangeDetectionStrategy, Component, type AfterViewInit, type ElementRef, input, output, signal, viewChild } from "@angular/core";
import type { EarlierProject, OriginInspection, OriginPage } from "../../../../packages/core/src/origin-contract.js";
import { call } from "./api.js";
import { T } from "./i18n/index.js";

/** Only text from explicitly requested files enters the view. No project session is opened. */
@Component({
  selector: "av-origin",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #box aria-labelledby="origin-title" (cancel)="$event.preventDefault(); cancel()">
      <h2 id="origin-title">{{ t.origin }}</h2>
      <p class="warning">{{ t.risk }}</p>
      @if (item().detached) { <p class="warning">{{ t.detached }}</p> }
      <dl>
        <dt>{{ t.requested }}</dt><dd>{{ item().requested ?? t.unknown }}</dd>
        <dt>{{ t.recorded }}</dt><dd>{{ item().recorded.join(" · ") || t.unknown }}</dd>
      </dl>
      <p>{{ t.method }}</p>
      @if (error()) { <p class="warning" role="alert">{{ error() }}</p> }
      @if (busy()) { <p role="status">{{ t.reading }}</p> }
      @if (inspection(); as data) {
        @if (!data.complete) { <p class="warning">{{ t.incomplete }}</p> }
        <div class="files">
          <div class="list">
            @for (f of data.files; track f.name; let i = $index) {
              <button [disabled]="busy() || !f.readable" [attr.aria-pressed]="file() === i"
                (click)="read(i, [0])">{{ f.name }} · {{ f.readable ? t.bytes(f.bytes) : t.unreadable }}</button>
            } @empty { <p>{{ t.noFiles }}</p> }
          </div>
          <div class="reader">
            @if (page(); as current) {
              <div class="pages">
                <button [disabled]="busy() || offsets.length < 2" (click)="read(file(), offsets.slice(0,-1))">{{ t.previous }}</button>
                <span>{{ t.page(offsets.length) }}</span>
                <button [disabled]="busy() || current.next === null" (click)="forward()">{{ t.next }}</button>
              </div>
              <pre #viewer tabindex="0" [attr.aria-label]="data.files[file()]?.name">{{ current.text || t.emptyFile }}</pre>
            } @else { <p>{{ t.selectFile }}</p> }
          </div>
        </div>
        @if (data.canConfirm) {
          <label><input type="checkbox" [checked]="confirmed()" [disabled]="busy() || !page()"
            (change)="confirmed.set($any($event.target).checked)" /> {{ t.affirm }}</label>
        }
      }
      @if (!item().requested) { <p>{{ t.enterPath }}</p> }
      @else if (item().separate) { <p>{{ t.hasSeparate }}</p> }
      @else if (!item().canConfirm) { <p>{{ t.cannotConfirm }}</p> }
      @if (item().requested && !item().separate) { <p>{{ t.startNote }}</p> }
      <div class="actions">
        <button [disabled]="busy()" (click)="cancel()">{{ t.cancelOrigin }}</button>
        <button [disabled]="busy()" (click)="inspect()">{{ t.inspect }}</button>
        @if (item().requested) {
          <button [disabled]="busy()" (click)="finish('separate')">{{ item().separate ? t.resume : t.separate }}</button>
        }
        @if (inspection()?.canConfirm) {
          <button class="primary" [disabled]="busy() || !confirmed()" (click)="finish('confirm')">{{ t.confirm }}</button>
        }
      </div>
    </dialog>
  `,
  styles: `
    dialog { width: min(94vw, 940px); max-height: 90vh; box-sizing: border-box; padding: 20px;
      color: var(--ink); background: var(--panel); border: 1px solid var(--line); border-radius: 12px; }
    dialog::backdrop { background: #0007; }
    h2 { font-size: 19px; margin: 0; }
    p { margin: 10px 0; }
    .warning { background: var(--look); border-left: 3px solid var(--look-rule); padding: 10px; }
    dl { display: grid; grid-template-columns: auto 1fr; gap: 5px 16px; }
    dd { font-family: var(--mono); overflow-wrap: anywhere; margin: 0; }
    .files { display: grid; grid-template-columns: 35% minmax(0,1fr); gap: 12px; margin-bottom: 12px; }
    .list, .reader { height: min(32vh, 360px); overflow: auto; border: 1px solid var(--line); }
    .list button { text-align: left; width: 100%; white-space: normal; overflow-wrap: anywhere; padding: 8px; }
    button[aria-pressed=true] { border-color: var(--link); background: var(--chrome); }
    .reader { display: flex; flex-direction: column; padding: 0 8px; }
    pre { overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; font: 12px/1.5 var(--mono); }
    .pages, .actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; padding-top: 8px; }
    .actions { justify-content: flex-end; }
    @media(max-width:620px) { .files, dl { grid-template-columns: minmax(0,1fr); } .list { height: 110px; } }
  `,
})
export class OriginComponent implements AfterViewInit {
  readonly t = T().projects;
  readonly item = input.required<EarlierProject>();
  readonly done = output<string | null>();
  readonly inspection = signal<OriginInspection | null>(null);
  readonly busy = signal(false);
  readonly confirmed = signal(false);
  readonly error = signal("");
  readonly file = signal(-1);
  readonly page = signal<OriginPage | null>(null);
  offsets: number[] = [];
  private readonly box = viewChild.required<ElementRef<HTMLDialogElement>>("box");
  private readonly viewer = viewChild<ElementRef<HTMLElement>>("viewer");

  ngAfterViewInit() { this.box().nativeElement.showModal(); }
  cancel() { if (!this.busy()) this.done.emit(null); }
  private async request<R>(action: string, extra: object, accept: (result: R) => void) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set("");
    try {
      accept(await call<R>("POST", "/api/origin", { action, id: this.item().id, detached: this.item().detached, path: this.item().requested, ...extra }));
    } catch (e) {
      this.reset();
      this.error.set(e instanceof Error ? e.message : String(e));
    } finally { this.busy.set(false); }
  }

  private reset() {
    this.confirmed.set(false);
    this.inspection.set(null);
    this.page.set(null);
    this.file.set(-1);
    this.offsets = [];
  }

  inspect() {
    this.reset();
    void this.request<OriginInspection>("inspect", {}, data => this.inspection.set(data));
  }

  read(index: number, offsets: number[]) {
    const token = this.inspection()?.token;
    this.confirmed.set(false);
    void this.request<OriginPage>("read", { token, index, offset: offsets.at(-1) }, data => {
      this.offsets = offsets;
      this.file.set(index);
      this.page.set(data);
      requestAnimationFrame(() => { const el = this.viewer()?.nativeElement; if (el) el.scrollTop = 0; });
    });
  }

  forward() {
    const next = this.page()?.next;
    if (next != null) this.read(this.file(), [...this.offsets, next]);
  }

  finish(action: "separate" | "confirm") {
    void this.request<{ root: string }>(action, { token: this.inspection()?.token, confirmed: this.confirmed() },
      data => this.done.emit(data.root));
  }
}
