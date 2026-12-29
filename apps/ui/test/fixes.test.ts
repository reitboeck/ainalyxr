import { describe, expect, it } from "vitest";
import type { Fixes } from "../src/app/api.js";
import { fixGroups, stillCopyable } from "../src/app/fixes.js";

type Result = NonNullable<Fixes["result"]>;
const result = {
  run: { at: "today" }, items: [
    { id: "W1", canCopy: false, marked: { reason: "Test", at: "later" } },
    { id: "W2", canCopy: true, instruction: { task: "Abklären" } },
    { id: "W3", canCopy: false, skipped: "Grund" },
  ],
} as Result;

describe("work instructions after a reviewer's mark", () => {
  it("keeps the original numbers when the app and report separate earlier statements", () => {
    expect(fixGroups(result).map((g) => [g.earlier, g.items.map((i) => i.id)])).toEqual([
      [false, ["W2", "W3"]], [true, ["W1"]],
    ]);
  });

  it("checks again before copying, even if a replacement uses the same W number", () => {
    const item = result.items[1]!;
    expect(stillCopyable(item, "today", result)).toBe(true);
    expect(stillCopyable(result.items[0]!, "today", result)).toBe(false);
    expect(stillCopyable(item, "yesterday", result)).toBe(false);
    expect(stillCopyable(item, "today", { ...result, items: [{ ...item, canCopy: false }] })).toBe(false);
    expect(stillCopyable(item, "today", { ...result, items: [{ ...item, text: "Neu" }] })).toBe(false);
    expect(stillCopyable(item, "today", null)).toBe(false);
  });
});
