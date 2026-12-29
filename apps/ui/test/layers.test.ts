import { describe, expect, it } from "vitest";
import type { LayerCheck } from "../src/app/api.js";
import { breakPairs, layerNotes } from "../src/app/layers.js";

const check = (over: Partial<LayerCheck> = {}): LayerCheck => ({ layers: [], breaks: [], crossing: 4, unassigned: [], ambiguous: [], unknownPaths: [], unknownLayers: [], duplicateNames: [], unread: [], ...over });
const br = { from: "b/y.py", to: "a/x.py", line: 2, fromLayer: "unten", toLayer: "oben" };

const by = (notes: ReturnType<typeof layerNotes>, label: string) => notes.find((n) => n.label === label);

describe("wording of the layer comparison", () => {
  it("never says 'no contradiction' without what it means and its reach", () => {
    const notes = layerNotes(check());
    expect(by(notes, "Ergebnis")).toMatchObject({ warn: false, lead: true, text: "Kein Widerspruch gefunden. Importe von einer Schicht in eine andere, die ainalyxr gelesen hat: 4. Die Einteilung der KI erlaubt jeden davon." });
    expect(by(notes, "Was das bedeutet")?.text).toMatch(/stützt die Beschreibung der KI, mehr nicht.*nur einen Teil der Verbindungen/);
    const reach = by(notes, "Was der Abgleich nicht sieht");
    expect(reach?.text).toMatch(/nur Importe aus Python.*Laufzeit/);
    expect(reach?.lead).toBeUndefined();
  });

  it("does not call nothing read a confirmation", () => {
    const notes = layerNotes(check({ crossing: 0 }));
    expect(by(notes, "Ergebnis")?.text).toBe("Kein Import gelesen, der von einer Schicht in eine andere führt.");
    expect(by(notes, "Was das bedeutet")?.text).toMatch(/weder bestätigt noch widerlegt/);
  });

  it("says for a break what was found, what it means and what to do, and calls it no verdict", () => {
    const notes = layerNotes(check({ breaks: [br] }));
    expect(notes.slice(0, 3).map((n) => [n.label, n.lead])).toEqual([["Ergebnis", true], ["Was das bedeutet", true], ["Was zu tun ist", true]]);
    expect(notes[0]).toMatchObject({ warn: true, text: "Importe von einer Schicht in eine andere, die ainalyxr gelesen hat: 4. Die Einteilung der KI erlaubt davon 3, nicht erlaubt: 1 („unten“ benutzt „oben“)." });
    expect(notes[1]?.text).toMatch(/^An dieser Stelle passen.*Entweder hat die KI.*Oder der Code.*kein Urteil.*sagt die Zahl nicht\.$/);
    expect(notes[2]?.text).toMatch(/^Die Stelle aus der Liste öffnen/);
    expect(by(notes, "Was der Abgleich nicht sieht")).toBeDefined();
  });

  it("counts several breaks by the pair of layers, the most frequent first", () => {
    const other = { ...br, fromLayer: "mitte", line: 9 };
    const notes = layerNotes(check({ crossing: 10, breaks: [br, other, { ...other, line: 12 }] }));
    expect(notes[0]?.text).toMatch(/erlaubt davon 7, nicht erlaubt: 3 \(„mitte“ benutzt „oben“ 2-mal, „unten“ benutzt „oben“ 1-mal\)\.$/);
    expect(notes[1]?.text).toMatch(/^An diesen Stellen/);
    expect(notes[2]?.text).toMatch(/^Die Stellen aus der Liste öffnen/);
    expect(breakPairs([br, other, { ...other, line: 12 }])).toEqual([{ from: "mitte", to: "oben", count: 2 }, { from: "unten", to: "oben", count: 1 }]);
  });

  it("names everything left out of the comparison", () => {
    const text = layerNotes(check({ unread: ["a.s"], unassigned: ["m.py", "n.py"], ambiguous: ["k.py"], unknownPaths: ["weg"], unknownLayers: ["x"] })).map((n) => n.text).join("\n");
    for (const part of ["1 Datei (a.s)", "2 Dateien (m.py, n.py)", "k.py", "weg", "keine Schicht trägt: x"]) expect(text).toContain(part);
    const double = layerNotes(check({ duplicateNames: ["a"], breaks: [br] }));
    expect(double).toHaveLength(1);
    expect(double[0]).toMatchObject({ warn: true, lead: true });
  });
});
