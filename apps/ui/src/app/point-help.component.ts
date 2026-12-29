import { pointName, overviewName } from "./names.js";
import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, signal, viewChild } from "@angular/core";
import { call, type FileView, type Overview, type Place, type ReviewPoint, type Summary } from "./api.js";
import { FileViewComponent } from "./file-view.component.js";
import { T } from "./i18n/index.js";
import { overviewNotes } from "./gaps.js";
import { placeNotes } from "./overview.js";
import { LessonComponent } from "./lesson.component.js";
import { dateText, guidanceState } from "./review.js";
import { checkedLine, evidenceHint, projectClaims, type Topic } from "./point-help.js";

type Panel = "understand" | "learn" | "apply";

@Component({
  selector: "av-point-help",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LessonComponent, FileViewComponent],
  host: { "[class.reading]": "panel() === 'learn'" },
  styles: `
    :host { display: block; margin: 10px 0; overflow-wrap: anywhere; }
    .choices, .bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    button[aria-expanded=true] { background: var(--sel); border-color: var(--accent-rule); }
    section { padding: 8px 14px; border-left: 3px solid var(--accent-rule); background: var(--panel); margin-top: 6px; }
    section[hidden] { display: none; }
    p { margin: 5px 0; line-height: 1.5; }
    .reading { overflow: auto; max-height: 55vh; overscroll-behavior: contain; }
    @container (min-width: 930px) {
      .reading { position: absolute; top: 0; right: 0; width: 41%; max-height: 65vh; }
    }
    summary { cursor: pointer; color: var(--link); }
    .sources { max-height: 30vh; overflow: auto; overflow-wrap: anywhere; }
    .sources button { font: 12px var(--mono); overflow-wrap: anywhere; margin: 2px; }
    details { margin: 8px 0; }
    .files, .relations { max-height: 14vh; overflow: auto; }
    .files button, .relations button { overflow-wrap: anywhere; text-align: left; font-family: var(--mono); font-size: 12px; margin: 2px; }
    input { max-width: 100%; margin: 6px; }
    dialog { width: 92vw; height: 85vh; padding: 12px; background: var(--panel); color: var(--ink); border: 1px solid var(--line); border-radius: 12px; }
    dialog[open] { display: flex; flex-direction: column; gap: 6px; }
    dialog::backdrop { background: rgba(0,0,0,.45); }
    .bar span { overflow-wrap: anywhere; flex: 1; }
    av-file-view { flex: 1; }
    .warn { color: var(--ink); background: var(--look); padding: 6px; overflow-wrap: anywhere; }
  `,
  template: `
    @let subject = t.topic[topic()];
    <div class="choices" role="group" [attr.aria-label]="subject.name">
      @for (key of panels; track key) {
        <button [class]="key" [attr.aria-expanded]="panel() === key" [attr.aria-controls]="'help-' + key"
          (click)="toggle(key)">{{ t[key] }}</button>
      }
    </div>
    <section id="help-understand" [hidden]="panel() !== 'understand'">
      <p><b>{{ subject.name }}</b> · {{ subject.short }}</p>
    </section>
    <section id="help-learn" class="reading" [hidden]="panel() !== 'learn'" tabindex="0" [attr.aria-label]="t.learn">
      @if (learned()) { <av-lesson [topic]="topic()" /> }
    </section>
    <section id="help-apply" [hidden]="!applying()">
      <p><b>{{ t.project }} · {{ pointName(point().id) }}</b></p>
      <p>{{ subject.action }}</p>
      <p><b>{{ t.check }}</b> {{ subject.check }}</p>
      @if (evidenceHint(topic()); as key) { <p class="evidence">{{ t[key] }}</p> }
      <p>{{ t.limits }}</p>
      @if (!hasPlaces()) { <p>{{ t.empty }}</p> }
      <details #picker (toggle)="searching.set(picker.open)">
        <summary>{{ t.find }}</summary>
        <label>{{ t.path }} <input #query type="search" (input)="filter.set(query.value)" /></label>
        <div class="files">
          @for (f of matches().slice(0, 40); track f.path) {
            <button (click)="inspect({path: f.path, line: 1})">{{ f.path }}</button>
          } @empty { <p>{{ t.none }}</p> }
        </div>
        @if (matches().length > 40) { <p>{{ t.more(matches().length - 40) }}</p> }
      </details>
      @if (!point().claims.length && !claims().length) { <p>{{ t.noClaims }}</p> }
      @if (summary().overview.stale || overview()?.staleFiles.length) { <p class="warn">{{ t.stale }}</p> }
      @if (summary().overview.uncovered) { <p class="warn">{{ t.missing }}</p> }
      @if (applying()) {
        @if (overview(); as o) {
          @if (claims().length) {
            <details class="claims">
              <summary>{{ labels.point.tagAi }} · {{ dateText(o.run.at) }} ({{ claims().length }})</summary>
              <p>{{ t.citations }}</p>
              <div class="sources">
                @for (note of limitations(); track $index) { <p class="warn">{{ note }}</p> }
                @for (c of claims(); track $index) {
                  <p><b>{{ overviewName(c.section) }}</b> {{ c.text }}
                    @if (c.effect) { · {{ effectName(c.effect) }} }
                    @if (c.purpose) { · {{ t.purpose }} {{ c.purpose }} }
                    @if (c.section === "L2") { · {{ t.assignmentByAI }} {{ c.guidance || t.notSpecified }} }
                    @for (path of c.files ?? []; track $index) {
                      @if (unverified().has(path)) { <span>{{ path }} · {{ t.unchecked }}</span> }
                      @else { <button (click)="inspect({path, line: 1})">{{ path }}</button> }
                    }
                    @for (loc of c.locations; track $index) {
                      @if (checkedLine(o, loc); as line) {
                        <button (click)="inspect({path: loc.datei, line})">{{ loc.datei }}:{{ loc.zeilen }}</button>
                      } @else { <span>{{ loc.datei }}:{{ loc.zeilen }} · {{ t.unchecked }}</span> }
                    }
                  </p>
                }
              </div>
            </details>
          }
        }
        @if (["UB1", "UB2", "UB3", "TE1", "TE2", "DO1", "DO2"].includes(topic())) {
          <details class="guidance">
            <summary>{{ labels.point.tagGuidance }} · GD0</summary>
            @if (guidance() === "angenommen") {
              <div class="sources">
                @for (p of requirements(); track p.id) {
                  <p><b>{{ p.id }}</b> {{ p.text }}
                    @for (e of p.facts; track $index) {
                      @for (x of e.places; track $index) {
                        <button (click)="inspect(x)">{{ x.path }}:{{ x.line }}</button>
                      }
                    }
                  </p>
                } @empty { <p>{{ t.noRequirements }}</p> }
              </div>
            } @else { <p>{{ labels.plan.vg0(guidance()) }}</p> }
          </details>
        }
      }
      @if (warning(); as w) { <p role="alert" class="warn">{{ w }}</p> }
    </section>
    <dialog #dialog [attr.aria-label]="t.project" (close)="closed()">
      <div class="bar">
        <button autofocus (click)="dialog.close()">{{ t.back }} · {{ pointName(point().id) }}</button>
        <span>{{ place()?.path }} · {{ place()?.line }}</span>
      </div>
      @if (file(); as f) {
        @if (f.uses.length || f.usedBy.length) {
          <div class="relations">
            @for (rel of [{title: about.uses, paths: f.uses}, {title: about.usedBy, paths: f.usedBy}]; track rel.title) {
              @if (rel.paths.length) {
                <div>{{ rel.title }}
                  @for (path of rel.paths; track path) { <button (click)="inspect({path, line: 1})">{{ path }}</button> }
                </div>
              }
            }
          </div>
        }
        <av-file-view [view]="f" [jump]="{line: place()!.line, n: 1}" />
      } @else if (warning(); as w) { <p class="warn" role="alert">{{ w }}</p> }
      @else { <p role="status">{{ t.loading }}</p> }
    </dialog>
  `,
})
export class PointHelpComponent {
  readonly pointName = pointName;
  readonly overviewName = overviewName;
  readonly t = T().help;
  readonly dateText = dateText;
  effectName(kind: string): string {
    const kinds = T().compare.kinds;
    return Object.hasOwn(kinds, kind) ? kinds[kind as keyof typeof kinds] : kind;
  }
  readonly labels = T().review;
  readonly overview = input.required<Overview | null>();
  readonly evidenceHint = evidenceHint;
  readonly checkedLine = checkedLine;
  readonly unverified = computed(() => {
    const o = this.overview();
    return new Set(o ? [...o.staleFiles, ...o.coverage.unknown, ...o.uncovered] : []);
  });
  readonly limitations = computed(() => {
    const o = this.overview();
    if (!o) return [];
    return [
      ...(o.missing.length ? [T().overview.missing(o.missing.map(overviewName).join(" · "))] : []),
      ...overviewNotes(o), ...placeNotes(o), ...(o.answer.nicht_gesehen ?? []),
    ];
  });
  readonly claims = computed(() => projectClaims(this.topic(), this.overview()?.answer ?? {}));
  readonly guidance = computed(() => guidanceState(this.summary().split));
  readonly requirements = computed(() => this.summary().review?.view?.points.filter(p => p.group === "GD" && p.id !== "GD0") ?? []);
  readonly about = T().shell.about;
  readonly topic = input.required<Topic>();
  readonly point = input.required<ReviewPoint>();
  readonly summary = input.required<Summary>();
  readonly panels: Panel[] = ["understand", "learn", "apply"];
  readonly panel = signal<Panel | null>(null);
  readonly learned = signal(false);
  readonly applying = computed(() => this.panel() === "apply");
  readonly hasPlaces = computed(() => this.point().facts.some(e => e.places.length));
  readonly searching = signal(false);
  readonly filter = signal("");
  readonly matches = computed(() => {
    if (!this.searching()) return [];
    const term = this.filter().toLowerCase();
    return this.summary().files.filter(f => f.lines && f.inScope && f.path.toLowerCase().includes(term));
  });
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>("dialog");
  readonly place = signal<Place | null>(null);
  readonly file = signal<FileView | null>(null);
  readonly warning = signal("");
  private trigger?: HTMLElement;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private origin: undefined | { root: string; path: string; line: number; sha256: string };
  private generation = 0;

  apply(): void {
    this.panel.set("apply");
    this.host.nativeElement.querySelector<HTMLElement>("button.apply")?.focus();
  }

  toggle(key: Panel): void {
    if (key === "learn") this.learned.set(true);
    this.panel.set(this.panel() === key ? null : key);
  }

  /** Keep the original form mounted. Only the last request in an open dialog may reveal text. */
  async inspect(place: Place): Promise<void> {
    const dialog = this.dialog().nativeElement;
    const first = !dialog.open;
    const generation = ++this.generation;
    if (first) {
      this.trigger = document.activeElement as HTMLElement;
      this.origin = undefined;
      dialog.showModal();
    }
    const { root, files } = this.summary();
    const sha256 = files.find(f => f.path === place.path)?.sha256;
    this.place.set(place);
    this.file.set(null);
    this.warning.set("");
    const current = () => dialog.isConnected && dialog.open && this.generation === generation;
    try {
      if (sha256) {
        const view = await call<FileView>("POST", "/api/reading-place", { root, path: place.path, sha256 });
        if (!current()) return;
        if (this.summary().root === root && this.summary().files.some(f => f.path === place.path && f.sha256 === sha256)
          && view.entry.sha256 === sha256 && view.entry.path === place.path && view.text !== null
          && place.line >= 1 && place.line <= view.entry.lines) {
          if (first) this.origin = { root, path: place.path, line: place.line, sha256 };
          this.file.set(view);
          return;
        }
      }
    } catch { /* Missing and changed locations both require a fresh review. */ }
    if (current()) this.warning.set(place.path + " · " + place.line + " — " + this.t.changed);
  }

  async closed(): Promise<void> {
    const generation = ++this.generation;
    const origin = this.origin;
    this.place.set(null);
    this.file.set(null);
    this.trigger?.focus({ preventScroll: true });
    if (!origin) return;
    // The original reference matters even after following imports in the reader.
    try {
      await call<null>("POST", "/api/reading-place", { ...origin, checkOnly: true });
    } catch {
      if (this.generation === generation) this.warning.set(origin.path + " · " + origin.line + " — " + this.t.changed);
    }
  }
}
