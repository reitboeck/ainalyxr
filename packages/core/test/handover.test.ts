import { afterEach, describe, expect, it } from "vitest";
import { handover, setLanguage, type FindingView, type ReviewView } from "../src/index.js";

// Findings as text for the agent that wrote the code (decision 75): only what was chosen, places
// as path and lines without quotes, the claim said, and a text that looks like a secret held back.

const finding = (n: number, over: Partial<FindingView> = {}): FindingView => ({
  id: `f${n}`, n, point: "SE2", answerAt: "", text: `Aussage ${n}.`, v: "stimmt", at: null, earlier: false, stale: false,
  places: [{ path: "src/lager/Buchung.java", lines: [10, 12], quote: "geheimer Code", status: "ok" }], ...over,
});
const view = (findings: FindingView[]) => ({
  state: "abc123", findings,
  points: [{ id: "SE2", question: "Werden Eingaben geprüft?", verdict: "nicht" }],
}) as unknown as Pick<ReviewView, "findings" | "points" | "state">;

describe("findings as text for the agent", () => {
  afterEach(() => setLanguage("de"));

  it("gives what was chosen in that order, places as path and lines, never a quote of code", () => {
    const h = handover(view([finding(1), finding(2, { places: [{ path: "a.ts", lines: [4, 4], quote: "x", status: "ok" }] })]), ["f2", "f1"], false);
    expect(h.given).toEqual(["B2", "B1"]);
    expect(h.text).toContain("B2 zu SE2: Werden Eingaben geprüft?\nAussage 2.\nStellen: a.ts:4");
    expect(h.text).toContain("Stellen: src/lager/Buchung.java:10–12");
    expect(h.text.indexOf("B2 zu")).toBeLessThan(h.text.indexOf("B1 zu"));
    expect(h.text).not.toContain("geheimer Code");
    expect(h.text).toContain("Jeder Befund ist die Aussage einer KI, keine Feststellung.");
    expect(h.text).toContain("Nicht mitgegeben: Zitate aus dem Code, Begründungen des Prüfers und seine Urteile.");
    expect(h.text).not.toContain("Urteil des Prüfers");
  });

  it("gives the verdicts only when asked, and says a changed file", () => {
    const h = handover(view([finding(1, { stale: true })]), ["f1"], true);
    expect(h.text).toContain("Urteil des Prüfers zum Befund: stimmt. Urteil zum Prüfpunkt: nicht erfüllt.");
    expect(h.text).toContain("seit der Antwort geändert");
    expect(h.text).toContain("Nicht mitgegeben: Zitate aus dem Code, Begründungen des Prüfers.");
  });

  // decision 77: a finding taken over from a file comment says where it comes from.
  it("names the origin of a finding taken over from a file comment, and its own kind of change", () => {
    const from = { path: "src/lager/Buchung.java", sha256: "a".repeat(64), at: "x", index: 0 };
    const h = handover(view([finding(1, { from, stale: true })]), ["f1"], false);
    expect(h.text).toContain("Aussage 1.\nHerkunft: ein Hinweis aus dem Kommentar zu src/lager/Buchung.java, vom Prüfer diesem Prüfpunkt zugeordnet.\nStellen:");
    expect(h.text).toContain("seit ihrem Kommentar geändert");
    expect(h.text).not.toContain("seit der Antwort");
  });

  it("holds back a finding whose text looks like a secret, whole, and names it", () => {
    const h = handover(view([finding(1), finding(2, { text: 'Im Code steht password = "Beispiel-1234".' })]), ["f1", "f2"], false);
    expect(h.given).toEqual(["B1"]);
    expect(h.held).toEqual([{ finding: "B2", pattern: "assigned secret" }]);
    expect(h.text).not.toContain("Beispiel-1234");
    expect(h.text).toContain("Zurückgehalten, weil der Text nach einem Geheimnis aussieht: B2 (assigned secret).");
  });

  it("refuses nothing chosen or an unknown finding, and speaks English", () => {
    expect(() => handover(view([finding(1)]), [], false)).toThrow("Kein Befund ausgewählt.");
    expect(() => handover(view([finding(1)]), ["f9"], false)).toThrow("f9");
    setLanguage("en");
    expect(handover(view([finding(1)]), ["f1"], false).text).toContain("B1 at SE2: Werden Eingaben geprüft?");
  });
});
