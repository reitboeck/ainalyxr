import { T } from "./i18n/index.js";
import { whenPieces } from "./when.js";
import { ChangeDetectionStrategy, Component, computed, Directive, ElementRef, HostListener, inject, input, type OnDestroy } from "@angular/core";

/**
 * A hint that shows at once on hover or focus (decision 58), instead of the browser's
 * own `title`, which comes late. One element for the whole page, placed fixed beside the target so
 * that no scrolling pane cuts it off. Its text is set as text, never as HTML.
 */
@Directive({ selector: "[avTip]", host: { tabindex: "0" } })
export class TipDirective implements OnDestroy {
  readonly avTip = input<string>("");
  private readonly host = inject(ElementRef<HTMLElement>);
  private static box: HTMLDivElement | null = null;

  @HostListener("mouseenter") @HostListener("focus") show(): void {
    const text = this.avTip();
    if (!text) return;
    const box = (TipDirective.box ??= Object.assign(document.createElement("div"), { className: "av-tip", role: "tooltip" }));
    if (!box.isConnected) document.body.append(box);
    box.textContent = text;
    box.hidden = false;
    const at = (this.host.nativeElement as HTMLElement).getBoundingClientRect();
    const width = box.offsetWidth;
    const height = box.offsetHeight;
    const left = Math.max(6, Math.min(at.left, window.innerWidth - width - 6));
    const below = at.bottom + 6 + height <= window.innerHeight;
    box.style.left = `${left}px`;
    box.style.top = `${below ? at.bottom + 6 : Math.max(6, at.top - 6 - height)}px`;
  }

  @HostListener("mouseleave") @HostListener("blur") hide(): void {
    if (TipDirective.box) TipDirective.box.hidden = true;
  }

  ngOnDestroy(): void {
    this.hide();
  }
}

/**
 * A condition such as "gilt, wenn: S2 oder S3", with only the ids underlined; each explains itself
 * on hover from the hint the core built ("S2: Nimmt Verbindungen an · S3: …").
 */
@Component({
  selector: "av-when",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TipDirective],
  template: `@for (piece of pieces(); track $index) {@if (piece.tip) {<span class="av-hint" [avTip]="piece.tip">{{ readable(piece.text) }}</span>} @else {{{ piece.text }}}}`,
})
export class WhenComponent {
  readonly text = input.required<string>();
  readonly hint = input<string>("");

  readable(id: string) { return T().interview.rows[Number(id.slice(1)) - 1] ?? id; }
  readonly pieces = computed(() => whenPieces(this.text(), this.hint()));
}
