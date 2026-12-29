import { Directive, ElementRef, inject } from "@angular/core";

/** Existing inline actions have a click handler but no URL. Keep real
 * links native and dispatch the same local action once from the keyboard. */
@Directive({
  selector: "a[avAction]:not([href])",
  host: {
    role: "button", tabindex: "0",
    "(keydown)": "press($event)",
    "(keyup)": "release($event)",
    "(blur)": "armed = false",
  },
})
export class InlineActionDirective {
  private readonly element = inject<ElementRef<HTMLAnchorElement>>(ElementRef);
  protected armed = false;
  protected press(event: KeyboardEvent) {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    if (event.repeat) return;
    if (event.key === " ") this.armed = true;
    else this.element.nativeElement.click();
  }
  protected release(event: KeyboardEvent) {
    if (event.key !== " " || !this.armed) return;
    this.armed = false;
    this.element.nativeElement.click();
  }
}
