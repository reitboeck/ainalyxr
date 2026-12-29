import { describe, expect, it } from "vitest";
import { locationKey, locationNote, placeNotes } from "../src/app/overview.js";

describe("the marks beside cited places of an overview", () => {
  it("keys a place exactly as the core does (packages/core/test/location-checks.test.ts)", () => {
    expect(locationKey({ datei: "a.py", zeilen: "2 - 3", zitat: "  os.environ\n['HOME'] " })).toBe("a.py|2-3|os.environ ['HOME']");
  });

  it("marks a quote that does not stand there and a place a summary formed, and nothing that holds", () => {
    const o = { checks: { "a.py|2|x": "ok", "a.py|9|y": "quote_not_found", "b.py|1|z": "ok" }, notFromParts: ["b.py|1|z"], offPath: [{ entry: 0, files: ["c.py"] }] };
    expect(locationNote(o, { datei: "a.py", zeilen: "2", zitat: "x" })).toBeNull();
    expect(locationNote(o, { datei: "a.py", zeilen: "9", zitat: "y" })).toBe("Die KI nennt Zeile 9, aber das Zitat steht nirgends wörtlich in der Datei, auch nicht über Zeilenumbrüche hinweg. An dieser Stelle ist die Aussage nicht belegt. Du kannst den Projektüberblick neu anfragen.");
    expect(locationNote(o, { datei: "b.py", zeilen: "1", zitat: "z" })).toMatch(/^Steht in keiner Antwort zu den Teilen/);
    expect(placeNotes(o)).toHaveLength(3);
    expect(placeNotes({ checks: {}, notFromParts: null, offPath: [] })).toEqual([]);
  });

  it("says where the quote stands instead, as the service found it", () => {
    const o = { checks: { "a.py|9|y": "quote_elsewhere_in_file" }, notFromParts: null, placeDetails: { "a.py|9|y": { found: [3, 4] as [number, number] } } };
    expect(locationNote(o, { datei: "a.py", zeilen: "9", zitat: "y" })).toBe("Die KI nennt Zeile 9; wörtlich steht das Zitat in Zeile 3–4. An der genannten Stelle ist die Aussage nicht belegt; sieh Zeile 3–4 selbst an. Du kannst den Projektüberblick neu anfragen.");
  });
});
