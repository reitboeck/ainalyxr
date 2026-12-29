import { describe, expect, it } from "vitest";
import { stepTarget, tabEdges, type Span } from "../src/app/tabstrip.js";

// Five tabs of 100 px in a row 250 px wide.
const spans: Span[] = [0, 1, 2, 3, 4].map((i) => ({ left: i * 100, right: i * 100 + 100 }));

describe("paging through the tabs", () => {
  it("knows whether there is anything on either side", () => {
    expect(tabEdges(0, 250, 500)).toEqual({ left: false, right: true });
    expect(tabEdges(120, 250, 500)).toEqual({ left: true, right: true });
    expect(tabEdges(250, 250, 500)).toEqual({ left: true, right: false });
    // A row that fits pages nowhere.
    expect(tabEdges(0, 600, 500)).toEqual({ left: false, right: false });
  });

  it("brings the next cut or hidden tab wholly into view, one per click", () => {
    // At the start the third tab is cut at 250: it is brought in, its right edge at the end.
    expect(stepTarget("right", spans, 0, 250)).toBe(50);
    expect(stepTarget("right", spans, 50, 250)).toBe(150);
    expect(stepTarget("right", spans, 250, 250)).toBeNull();
    // Back: the tab cut on the left starts at the left edge.
    expect(stepTarget("left", spans, 150, 250)).toBe(100);
    expect(stepTarget("left", spans, 100, 250)).toBe(0);
    expect(stepTarget("left", spans, 0, 250)).toBeNull();
  });
});
