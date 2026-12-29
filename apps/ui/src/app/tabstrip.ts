/**
 * Paging through a row of tabs that does not fit, like the arrows beside the sheet tabs of a
 * spreadsheet (user request, 2026-12-05; decision 50). The row scrolls sideways without
 * a scrollbar; an arrow moves it by one tab: the next tab hidden or cut on that side comes fully
 * into view. Pure geometry, so that it can be tested without a page.
 */

/** A tab's left and right edge in the row's own coordinates (offsetLeft, offsetLeft + offsetWidth). */
export interface Span { readonly left: number; readonly right: number }

/** Whether there is anything to page to on either side; a pixel of rounding counts as nothing. */
export function tabEdges(scrollLeft: number, clientWidth: number, scrollWidth: number): { left: boolean; right: boolean } {
  return { left: scrollLeft > 1, right: scrollLeft + clientWidth < scrollWidth - 1 };
}

/**
 * Where the row is to be scrolled so that the next tab on that side is wholly in view: to the left,
 * the last tab that begins before the visible part starts at its left edge; to the right, the first
 * tab that ends after the visible part ends at its right edge. Null when nothing lies beyond.
 */
export function stepTarget(direction: "left" | "right", spans: readonly Span[], scrollLeft: number, clientWidth: number): number | null {
  if (direction === "left") {
    const before = spans.filter((s) => s.left < scrollLeft - 1);
    const tab = before[before.length - 1];
    return tab === undefined ? null : Math.max(0, tab.left);
  }
  const end = scrollLeft + clientWidth;
  const tab = spans.find((s) => s.right > end + 1);
  return tab === undefined ? null : tab.right - clientWidth;
}
