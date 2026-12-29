import { describe, expect, it } from "vitest";
import { validChallenge, readChallenge, readCheckAnswer } from "../src/index.js";

const texts = new Map([["book.ts", "const n = 2;\nwrite(n);\n"]]);
const place = { datei: "book.ts", zeilen: "2", zitat: "write(n)" };
const answer = { ergebnis: "widerspruch", antwort: "Der Wert wird geschrieben.", fundstellen: [place], nicht_gesehen: [] };

describe("a countercheck only verifies what it can cite", () => {
  it("keeps the result separate from the outcome of checking a quote", () => {
    expect(readChallenge(answer, texts).supported).toBe(true);
    for (const fundstellen of [[], [{ ...place, zeilen: "1" }], [{ ...place, datei: "other.ts" }], [{ ...place, zitat: "no" }]]) {
      expect(readChallenge({ ...answer, fundstellen }, texts)).toMatchObject({ result: "widerspruch", supported: false });
    }
    for (const ergebnis of ["unklar", "kein_gegenbeleg"]) {
      expect(readChallenge({ ...answer, ergebnis }, texts)).toMatchObject({ result: ergebnis, supported: false });
    }
  });

  it("rejects a malformed answer as a whole, including a malformed second place", () => {
    for (const broken of [{ antwort: " " }, { ergebnis: "stimmt" }, { nicht_gesehen: null },
      { fundstellen: Array(6).fill(place) }, { fundstellen: [place, {}] }, { fundstellen: [place, { ...place, zitat: false }] }]) {
      expect(() => readChallenge({ ...answer, ...broken }, texts)).toThrow();
    }
  });

  it("rejects a stored claim of verified counterevidence without the checked place", () => {
    const record = { status: "done" as const, finding: "f1", point: "MA1", n: 1, files: { "book.ts": "hash" },
      run: {}, context: "input", answer: readChallenge(answer, texts) };
    expect(validChallenge(record)).toBe(true);
    expect(validChallenge({ ...record, answer: { ...record.answer, places: [] } })).toBe(false);
  });

  it("requires all five non-empty fields even when a previous point is complete", () => {
    const detail = { einstieg: "A", weg: "B", schutz: "C", wirkung: "D", annahmen: "Keine bekannt" };
    const finding = { ...detail, aussage: "Hinweis", fundstellen: [place] };
    const row = { punkt: "MA1", abweichung: "ja", begruendung: "Prüfen", befunde: [finding], nicht_gesehen: [] };
    expect(readCheckAnswer({ punkte: [row] }, ["MA1"], texts)[0]?.findings[0]?.detail).toEqual(detail);
    const broken = { ...finding, fundstellen: [place, { ...place, zitat: 42 }] };
    expect(() => readCheckAnswer({ punkte: [{ ...row, befunde: [broken] }] }, ["MA1"], texts)).toThrow(/MA1/);
    for (const key of Object.keys(detail)) {
      for (const value of ["  ", null, 2, undefined]) {
        const second = { ...row, punkt: "RE2", befunde: [{ ...finding, [key]: value }] };
        expect(() => readCheckAnswer({ punkte: [row, second] }, ["MA1", "RE2"], texts)).toThrow(/RE2/);
      }
    }
  });
});
