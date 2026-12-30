import type { EarlierProject } from "../../../../packages/core/src/origin-contract.js";
import { ChangeDetectionStrategy, Component, input, output, signal } from "@angular/core";
import type { ProjectList, StoredProject } from "./api.js";
import { T } from "./i18n/index.js";
import { exportText, deleteText, projectName, stateLine, whenLine } from "./projects.js";

/**
 * The projects ainalyxr keeps data about, the most recently opened first, as an IDE lists its
 * recent projects. A click opens one. Exporting packs what ainalyxr stored; deleting removes
 * that, never the project's directory, and only after a second click that says what goes.
 */
@Component({
  selector: "av-projects",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (list(); as l) {
      @if (l.projects.length === 0 && !l.earlier?.length) { <p class="soft">{{ t.projects.empty }}</p> }
      <p class="soft small">{{ t.projects.listNote }}</p>
      <p class="warn small">{{ t.projects.archiveNote }}</p>
      <ul>
        @for (item of l.earlier; track item.id + item.detached) {
          <li class="row">
            <div class="what">
              <strong class="line">{{ item.detached ? t.projects.detached : t.projects.unresolved }}</strong>
              <span class="path">{{ item.recorded.join(" · ") || t.projects.unknown }}</span>
              <span class="line soft">{{ t.projects.origin }}</span>
              @if (item.separate) { <span class="line">{{ t.projects.hasSeparate }}</span> }
            </div>
            <button [disabled]="busy()" (click)="inspect.emit(item)">{{ t.projects.inspect }}</button>
          </li>
        }
        @for (p of l.projects; track p.id) {
          <li [class.current]="p.id === l.current">
            <div class="row">
              <div class="what">
                <span class="path">{{ name(p) }}</span>
                @if (p.id === l.current) { <span class="tag">{{ t.projects.current }}</span> }
                @if (p.root !== null && !p.exists) { <span class="tag gone">{{ t.projects.gone }}</span> }
                <span class="line">{{ state(p) }}</span>
                <span class="line soft">{{ when(p) }}</span>
                <span class="line" [class.soft]="p.archive">{{ exportText(p) }}</span>
              </div>
              <div class="acts">
                <button class="primary" [disabled]="busy() || p.root === null || !p.exists || p.id === l.current" (click)="open.emit(p.root!)">{{ t.projects.open }}</button>
                <button [disabled]="busy() || !p.archive" (click)="exported.emit(p.id)">{{ t.projects.export }}</button>
                <button [disabled]="busy()" (click)="confirming.set(p.id)">{{ t.projects.delete }}</button>
              </div>
            </div>
            @if (confirming() === p.id) {
              <div class="confirm" role="alert">
                <p>{{ deleteText(p) }}</p>
                <button [disabled]="busy() || !p.archive" (click)="exported.emit(p.id)">{{ t.projects.exportFirst }}</button>
                <button class="danger" [disabled]="busy()" (click)="confirming.set(null); deleted.emit(p.id)">{{ t.projects.deleteFinally }}</button>
                <button (click)="confirming.set(null)">{{ t.projects.keep }}</button>
              </div>
            }
          </li>
        }
      </ul>
    } @else {
      <p class="soft">{{ t.projects.reading }}</p>
    }
  `,
  styles: `
    :host { display: block; text-align: left; }
    ul { list-style: none; margin: 0; padding: 0; }
    li { border-top: 1px solid var(--line); padding: 9px 2px; }
    li.current .path { font-weight: 600; }
    .row { display: flex; gap: 14px; align-items: flex-start; }
    .what { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: 2px 8px; align-items: baseline; }
    .path { font-family: var(--mono); font-size: 12.5px; color: var(--ink); overflow-wrap: anywhere; }
    .line { flex-basis: 100%; font-size: 12.5px; color: var(--ink); }
    .soft { color: var(--soft); }
    .small { font-size: 12px; margin-top: 10px; }
    .tag { font-size: 11px; padding: 0 6px; border-radius: 8px; background: var(--panel); border: 1px solid var(--line); color: var(--soft); }
    .tag.gone { background: var(--look); border-color: var(--look-rule); color: var(--ink); }
    .acts { display: flex; gap: 6px; flex-shrink: 0; }
    .confirm { margin: 8px 0 2px; padding: 8px 12px; background: var(--look); border-left: 3px solid var(--look-rule); font-size: 12.5px; color: var(--ink); }
    .confirm p { margin: 0 0 8px; }
    .confirm button { margin-right: 6px; }
    button.danger { border-color: var(--look-rule); color: var(--look-edge); font-weight: 600; }
  `,
})
export class ProjectsComponent {
  readonly t = T();
  readonly list = input.required<ProjectList | null>();
  readonly busy = input(false);
  readonly inspect = output<EarlierProject>();
  readonly open = output<string>();
  readonly exported = output<string>();
  readonly deleted = output<string>();
  /** Which project's deletion is being asked about; only one at a time. */
  readonly confirming = signal<string | null>(null);

  readonly name = projectName;
  readonly state = stateLine;
  readonly when = whenLine;
  readonly deleteText = deleteText;
  readonly exportText = exportText;
}
