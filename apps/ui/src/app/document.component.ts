import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { T } from "./i18n/index.js";
import { linkTarget, type Block, type Inline, type ListBlock } from "./markdown.js";

/** Only bundled editorial text. Render the same safe subset in the book and at a point. */
@Component({
  selector: "av-document",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  styles: `
    :host { display: block; overflow-wrap: anywhere; }
    h1 { font-size: 22px; margin: 0 0 10px; } h2 { font-size: 17px; margin: 26px 0 8px; } h3 { font-size: 14.5px; margin: 18px 0 6px; } h4 { font-size: 13.5px; margin: 14px 0 4px; }
    p { margin: 0 0 9px; } ul, ol { margin: 0 0 9px; padding-left: 22px; } li { margin: 2px 0; }
    code { font-family: var(--mono); font-size: 12px; background: var(--sel); padding: 0 4px; border-radius: 4px; }
    pre { font-family: var(--mono); font-size: 12px; background: var(--sel); padding: 8px 10px; border-radius: 6px; overflow: auto; margin: 0 0 10px; white-space: pre; }
    table { border-collapse: collapse; margin: 0 0 12px; font-size: 12.5px; }
    th, td { border: 1px solid var(--line); padding: 4px 8px; text-align: left; vertical-align: top; }
    th { background: var(--sel); font-weight: 650; }
    a.in { color: var(--link); cursor: pointer; } a.in:hover { text-decoration: underline; }
    .out { border-bottom: 1px dotted var(--soft); cursor: help; }
  `,
  template: `
      @for (b of blocks(); track $index) {
        @switch (b.kind) {
          @case ("heading") {
            @switch (b.level) {
              @case (1) { <h1 [attr.id]="anchors() ? 'hb-' + b.id : null"><ng-container *ngTemplateOutlet="inl; context: { $implicit: b.inlines }" /></h1> }
              @case (2) { <h2 [attr.id]="anchors() ? 'hb-' + b.id : null"><ng-container *ngTemplateOutlet="inl; context: { $implicit: b.inlines }" /></h2> }
              @case (3) { <h3 [attr.id]="anchors() ? 'hb-' + b.id : null"><ng-container *ngTemplateOutlet="inl; context: { $implicit: b.inlines }" /></h3> }
              @default { <h4 [attr.id]="anchors() ? 'hb-' + b.id : null"><ng-container *ngTemplateOutlet="inl; context: { $implicit: b.inlines }" /></h4> }
            }
          }
          @case ("para") { <p><ng-container *ngTemplateOutlet="inl; context: { $implicit: b.inlines }" /></p> }
          @case ("list") { <ng-container *ngTemplateOutlet="lst; context: { $implicit: b }" /> }
          @case ("code") { <pre>{{ b.text }}</pre> }
          @case ("table") {
            <table>
              <thead><tr>@for (h of b.head; track $index) { <th><ng-container *ngTemplateOutlet="inl; context: { $implicit: h }" /></th> }</tr></thead>
              <tbody>
                @for (row of b.rows; track $index) {
                  <tr>@for (cell of row; track $index) { <td><ng-container *ngTemplateOutlet="inl; context: { $implicit: cell }" /></td> }</tr>
                }
              </tbody>
            </table>
          }
        }
      }
    <ng-template #lst let-list>
      @if (asList(list).ordered) {
        <ol>@for (item of asList(list).items; track $index) {
          <li><ng-container *ngTemplateOutlet="inl; context: { $implicit: item.inlines }" />
            @if (item.sub) { <ng-container *ngTemplateOutlet="lst; context: { $implicit: item.sub }" /> }</li>
        }</ol>
      } @else {
        <ul>@for (item of asList(list).items; track $index) {
          <li><ng-container *ngTemplateOutlet="inl; context: { $implicit: item.inlines }" />
            @if (item.sub) { <ng-container *ngTemplateOutlet="lst; context: { $implicit: item.sub }" /> }</li>
        }</ul>
      }
    </ng-template>

    <ng-template #inl let-items>
      @for (i of asInlines(items); track $index) {
        @switch (i.kind) {
          @case ("text") {<ng-container>{{ i.text }}</ng-container>}
          @case ("code") { <code>{{ i.text }}</code> }
          @case ("strong") { <b><ng-container *ngTemplateOutlet="inl; context: { $implicit: i.children }" /></b> }
          @case ("em") { <i><ng-container *ngTemplateOutlet="inl; context: { $implicit: i.children }" /></i> }
          @case ("link") {
            @let to = target(i.target);
            @if (to.kind === "anchor") {
              <a class="in" [href]="'#hb-' + to.id" (click)="$event.preventDefault(); go.emit(to.id)"><ng-container *ngTemplateOutlet="inl; context: { $implicit: i.children }" /></a>
            } @else {
              <span class="out" [title]="t.notFollowed(to.kind === 'outside' ? to.url : to.path + ' (' + t.document + ')')"><ng-container *ngTemplateOutlet="inl; context: { $implicit: i.children }" /></span>
            }
          }
        }
      }
    </ng-template>
  `,
})
export class DocumentComponent {
  readonly blocks = input.required<readonly Block[]>();
  readonly anchors = input(false);
  readonly go = output<string>();
  readonly t = T().shell.handbook;
  readonly target = linkTarget;

  // Template contexts are untyped; these only narrow them back to what the templates were given.
  asList(value: unknown): ListBlock { return value as ListBlock; }
  asInlines(value: unknown): readonly Inline[] { return value as readonly Inline[]; }
}
