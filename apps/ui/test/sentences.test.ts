import { describe, expect, it } from "vitest";
import { joinItems } from "../src/app/sentences.js";

// Items an AI named are shown as written; only the separator between them is the app's.

describe("joinItems", () => {
  it("puts no semicolon after an item that ends a sentence", () => {
    expect(joinItems(["Zeile 1 ist eine Überschrift.", "Zeile 5 legt nichts fest."])).toBe("Zeile 1 ist eine Überschrift. Zeile 5 legt nichts fest.");
  });

  it("separates items without closing punctuation by a semicolon", () => {
    expect(joinItems(["Zeile 1", "Zeile 5"])).toBe("Zeile 1; Zeile 5");
  });

  it("treats a closing quote after the full stop as the end of a sentence", () => {
    expect(joinItems(["Sie sagt „nein.“", "weiter"])).toBe("Sie sagt „nein.“ weiter");
  });

  it("mixes both and never changes an item", () => {
    const items = ["eins", "zwei!", " drei "];
    const joined = joinItems(items);
    expect(joined).toBe("eins; zwei!  drei ");
    for (const item of items) expect(joined).toContain(item);
  });

  it("returns a single item unchanged and nothing for none", () => {
    expect(joinItems(["Nur das."])).toBe("Nur das.");
    expect(joinItems([])).toBe("");
  });
});
