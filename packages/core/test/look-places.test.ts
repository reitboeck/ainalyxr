import { describe, expect, it } from "vitest";
import { anchorLooks } from "../src/index.js";

// A place under "look more closely" is checked by its quote like an explanation between the
// lines; a place whose quote is not near its line keeps its text but gets no line.

const text = "def a():\n    return open(p).read()\n\n\ndef b():\n    os.remove(p)\n";

describe("the places to look at more closely", () => {
  it("keeps a line whose quote stands there, moves one within three lines, and gives none to a quote not near it", () => {
    const info = { zweck: "z", hinsehen: [
      { zeile: 2, zitat: "open(p)", worauf: "liest" },
      { zeile: 4, zitat: "os.remove", worauf: "löscht" },
      { zeile: 1, zitat: "subprocess", worauf: "startet" },
      { zeile: 5, worauf: "alt, ohne Zitat" },
      { zeile: 99, worauf: "keine Zeile" },
    ] };
    expect(anchorLooks(text, info)).toEqual({ zweck: "z", hinsehen: [
      { zeile: 2, worauf: "liest", check: "ok" },
      { zeile: 6, worauf: "löscht", check: "moved" },
      { zeile: null, worauf: "startet", check: "not_found" },
      { zeile: 5, worauf: "alt, ohne Zitat", check: "line_only" },
      { zeile: null, worauf: "keine Zeile", check: "not_found" },
    ] });
  });

  it("leaves info without places, and no info, as it is", () => {
    expect(anchorLooks(text, { zweck: "z" })).toEqual({ zweck: "z" });
    expect(anchorLooks(text, null)).toBeNull();
    expect(anchorLooks(text, undefined)).toBeNull();
  });
});
