import { InlineActionDirective } from "./inline-action.directive.js";
import { ChangeDetectionStrategy, Component, input, output, signal } from "@angular/core";
import type { ContradictionItem, MarkChange } from "./api.js";
import { T } from "./i18n/index.js";
import { dateText } from "./review.js";

/**
 * Marking a contradiction irrelevant (decision 85): the user's verdict, with a reason. A mark that
 * holds is shown with its reason and can be taken back; one that no longer holds (a file changed,
 * a new overview) says why, and the contradiction counts again. Clicks stay here: the line around
 * it opens the place.
 */
@Component({
  imports: [InlineActionDirective],
  selector: "av-mark",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: block; font-size: 12px; margin-top: 2px; }
    .why { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
    .why input { flex: 1 1 260px; min-width: 180px; font-size: 12px; padding: 2px 6px; }
    .why button { font-size: 12px; padding: 1px 8px; }
    .soft { color: var(--soft, #6b6b6b); }
    a { cursor: pointer; }
  `,
  template: `
    <div (click)="$event.stopPropagation()">
      @if (editing()) {
        <div class="why">
          <input [value]="reason()" (input)="reason.set(val($event))" (keydown.enter)="save()" maxlength="1000" [placeholder]="t.placeholder" [attr.aria-label]="t.reasonLabel" />
          <button [disabled]="reason().trim() === ''" (click)="save()">{{ t.save }}</button>
          <button (click)="editing.set(null)">{{ t.cancel }}</button>
        </div>
      } @else if (item().holds && item().mark; as m) {
        <span><span class="tag you">{{ t.tag }}</span> {{ m.reason }} <span class="soft">· {{ date(m.at) }}</span> <a avAction class="act" (click)="alter.emit({ key: item().key, token: item().token, reason: null })">{{ t.undo }}</a></span>
      } @else {
        @if (item().mark; as m) {
          <span class="soft">{{ t.reopened(m.reason, item().reopened.join("; ")) }} </span>
          <a avAction class="act" (click)="alter.emit({ key: item().key, token: item().token, reason: null })">{{ t.remove }}</a>
        }
        @if (item().blocked; as why) { <span class="soft">{{ why }}</span> }
        @if (item().markable) { <a avAction class="act" (click)="edit()">{{ item().mark ? t.again : t.mark }}</a> }
      }
    </div>
  `,
})
export class MarkComponent {
  readonly item = input.required<ContradictionItem>();
  /** Not named "change": the native change event of the input would arrive here too. */
  readonly alter = output<MarkChange>();
  readonly t = T().shell.mark;
  readonly editing = signal<ContradictionItem | null>(null);
  readonly reason = signal("");
  readonly date = dateText;

  edit(): void {
    this.reason.set(this.item().mark?.reason ?? "");
    this.editing.set(this.item());
  }
  save(): void {
    const reason = this.reason().trim();
    const before = this.editing();
    if (!before || reason === "") return;
    this.editing.set(null);
    this.alter.emit({ key: before.key, token: before.token, reason });
  }
  val(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
