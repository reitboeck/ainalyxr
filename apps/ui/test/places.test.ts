import { describe, expect, it } from "vitest";
import { linesOf, placeSays, type PlaceCheck } from "../src/app/places.js";
import { placeStatus } from "../src/app/review.js";

/**
 * What stands beside a cited place whose quote does not stand where the AI names it: what happened,
 * with the lines, and what one can do. ainalyxr moves and mends nothing; the verdict stays the user's.
 */

const place = (over: Partial<PlaceCheck>): PlaceCheck => ({ status: "quote_not_found", lines: [12, 12], quote: "x = 1", ...over });

describe("what is said beside a cited place", () => {
  it("is nothing where the quote stands, which is never 'true'", () => {
    expect(placeSays(place({ status: "ok" }), "finding")).toBeNull();
    expect(placeSays(place({ status: "ok_multiline" }), "overview")).toBeNull();
  });

  it("names the lines the AI named and where the quote stands, with a way to look there", () => {
    const s = placeSays(place({ status: "quote_within_5_lines", found: [15, 16] }), "finding")!;
    expect(s.what).toBe("Die KI nennt Zeile 12; wörtlich steht das Zitat in Zeile 15–16.");
    expect(s.todo).toMatch(/^Sieh Zeile 15–16 selbst an\. ainalyxr verschiebt die Fundstelle nicht; das Urteil über den Befund bleibt deins\.$/);
    expect(s.found).toEqual([15, 16]);
  });

  it("says a quote stands nowhere, not even across line breaks, and that the place does not carry the finding", () => {
    const s = placeSays(place({}), "finding")!;
    expect(s.what).toMatch(/nirgends wörtlich in der Datei, auch nicht über Zeilenumbrüche hinweg/);
    expect(s.todo).toMatch(/^Diese Fundstelle trägt den Befund nicht/);
    expect(s.found).toBeNull();
  });

  it("tells the other faults apart", () => {
    const what = (over: Partial<PlaceCheck>) => placeSays(place(over), "finding")!.what;
    expect(what({ status: "bad_lines", lines: [120, 130], fileLines: 98 })).toBe("Die KI nennt Zeile 120–130; die Datei hat 98 Zeilen.");
    expect(what({ status: "bad_lines", lines: null })).toBe("Die Zeilenangabe der KI ist nicht lesbar.");
    expect(what({ status: "bad_file" })).toBe("Die KI nennt eine Datei, die nicht im Aufruf war.");
    expect(what({ status: "malformed", lines: null })).toBe("Der Fundstelle fehlen Datei, Zeilen oder Zitat.");
    expect(what({ quote: " " })).toBe("Die KI nennt Zeile 12, aber kein Zitat.");
  });

  it("without a detail stored, as for a finding from before, says it without the lines", () => {
    expect(placeSays(place({ status: "quote_within_5_lines" }), "finding")!.what).toBe("Die KI nennt Zeile 12; wörtlich steht das Zitat wenige Zeilen daneben.");
    expect(placeSays(place({ status: "quote_elsewhere_in_file" }), "finding")!.what).toBe("Die KI nennt Zeile 12; wörtlich steht das Zitat an anderer Stelle der Datei.");
  });

  it("for a hint whose line was moved to its quote, says that", () => {
    expect(placeSays(place({ status: "quote_within_5_lines", found: [12, 12] }), "finding")!.what).toBe("Die KI nannte eine Zeile daneben; das Zitat steht in Zeile 12.");
  });

  it("in the overview points to a new overview, never to a verdict", () => {
    expect(placeSays(place({}), "overview")!.todo).toBe("An dieser Stelle ist die Aussage nicht belegt. Du kannst den Projektüberblick neu anfragen.");
  });

  it("reads lines as the core does", () => {
    expect(linesOf("12")).toEqual([12, 12]);
    expect(linesOf(" 3 – 5 ")).toEqual([3, 5]);
    expect(linesOf("zwölf")).toBeNull();
  });
});

describe("the short tag beside a place", () => {
  it("tells the faults apart instead of one 'does not stand there'", () => {
    expect(["ok", "bad_file", "bad_lines", "malformed", "quote_within_5_lines", "quote_elsewhere_in_file", "quote_not_found"].map(placeStatus)).toEqual([
      "Zitat steht dort", "Datei war nicht im Aufruf", "Zeilen gibt es nicht", "Fundstelle unvollständig", "Zitat steht wenige Zeilen daneben", "Zitat steht anderswo in der Datei", "Zitat steht nirgends in der Datei",
    ]);
  });
});
