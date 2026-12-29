import { describe, expect, it } from "vitest";
import { contradictionsOf, contradictionText, emptyReview, locationDetails, placeDetail, quoteSpans, readCheckAnswer, readReview, withAnswers } from "../src/index.js";

// What the check of a cited place says besides its status, so that a text can say what happened:
// where the quote stands instead, or how many lines the file has. Read without AI; nothing is
// moved or mended, and the model's answer stays as it was.

const text = "Regeln für den Abgleich:\nDer Bestand wird\ngezählt.\n\n\n\n\n\n\n\nDer Bestand wird gezählt.\nEnde\n";
const texts = new Map([["a.md", text]]);
const at = (zeilen: string, zitat: string) => ({ datei: "a.md", zeilen, zitat });

describe("where a quote stands in a file", () => {
  it("is every place, also across line breaks, in file order", () => {
    expect(quoteSpans(text, "Der Bestand wird gezählt.")).toEqual([[2, 3], [11, 11]]);
    expect(quoteSpans(text, "steht nicht da")).toEqual([]);
    expect(quoteSpans(text, "  ")).toEqual([]);
  });
});

describe("the detail of a check", () => {
  it("names the place nearest to the lines the AI named, when the quote stands elsewhere", () => {
    expect(placeDetail(texts, at("12", "Der Bestand wird gezählt."), "quote_within_5_lines")).toEqual({ found: [11, 11] });
    expect(placeDetail(texts, at("1", "Der Bestand wird gezählt."), "quote_elsewhere_in_file")).toEqual({ found: [2, 3] });
  });

  it("names how many lines the file has when the lines named are not in it", () => {
    expect(placeDetail(texts, at("40", "x"), "bad_lines")).toEqual({ fileLines: 12 });
  });

  it("says nothing more where the status says all", () => {
    expect(placeDetail(texts, at("1", "Regeln"), "ok")).toEqual({});
    expect(placeDetail(texts, at("1", "erfunden"), "quote_not_found")).toEqual({});
    expect(placeDetail(texts, { datei: "b.md", zeilen: "1", zitat: "x" }, "bad_file")).toEqual({});
    expect(placeDetail(texts, { datei: "a.md" }, "malformed")).toEqual({});
  });

  it("is given by key only for places it says more of, and leaves out a file changed since", () => {
    const answer = { L1: { fundstellen: [at("1", "Regeln"), at("12", "Der Bestand wird gezählt."), at("40", "x")] } };
    expect(locationDetails(texts, answer)).toEqual({ "a.md|12|Der Bestand wird gezählt.": { found: [11, 11] }, "a.md|40|x": { fileLines: 12 } });
    expect(locationDetails(texts, answer, new Set(["a.md"]))).toEqual({});
  });
});

describe("a finding's places", () => {
  it("keep where the quote stood in the file as sent, beside the model's lines, which stay as they were", () => {
    const parsed = readCheckAnswer({ punkte: [{ punkt: "MA1", abweichung: "ja", begruendung: "x", nicht_gesehen: [], befunde: [{ aussage: "Zählt doppelt.", einstieg: "Aufruf", weg: "Abgleich", schutz: "Kein Filter erkennbar", wirkung: "Doppelte Ausgabe", annahmen: "Bei Wiederholung", fundstellen: [at("12", "Der Bestand wird gezählt."), at("40", "x")] }] }] }, ["MA1"], texts);
    const places = parsed[0]!.findings[0]!.places;
    expect(places.map((p) => [p.lines, p.status, p.found, p.fileLines])).toEqual([[[12, 12], "quote_within_5_lines", [11, 11], undefined], [[40, 40], "bad_lines", undefined, 12]]);
    const stored = withAnswers(emptyReview(), parsed, { at: "t", files: {}, state: "s", run: null, newId: () => "f1" });
    expect(readReview(JSON.parse(JSON.stringify(stored))).findings[0]!.places[0]!.found).toEqual([11, 11]);
  });

  it("are refused whole when a stored detail cannot be read; a place stored before has none and is read", () => {
    const finding = (place: object) => ({ ...emptyReview(), findings: [{ id: "f", n: 1, point: "MA1", answerAt: "t", text: "x", places: [{ path: "a.md", lines: [1, 1], quote: "x", status: "quote_not_found", ...place }], v: "offen", at: null }], nextFinding: 2 });
    expect(() => readReview(finding({ found: [3, 2] }))).toThrow();
    expect(() => readReview(finding({ fileLines: -1 }))).toThrow();
    expect(readReview(finding({})).findings[0]!.places[0]!.found).toBeUndefined();
  });
});

describe("a contradiction at a cited place of the overview", () => {
  it("says where the quote stands instead, and keeps its key", () => {
    const answer = { L1: { fundstellen: [at("12", "Der Bestand wird gezählt.")] } };
    const checks = { "a.md|12|Der Bestand wird gezählt.": "quote_within_5_lines" as const };
    const [plain] = contradictionsOf(answer, [], checks);
    const [said] = contradictionsOf(answer, [], checks, locationDetails(texts, answer));
    expect(said!.key).toBe(plain!.key);
    expect(contradictionText(plain!)).not.toMatch(/Wörtlich steht es/);
    expect(contradictionText(said!)).toMatch(/Das Zitat steht bis zu fünf Zeilen daneben\. Wörtlich steht es in Zeile 11\.$/);
  });
});
