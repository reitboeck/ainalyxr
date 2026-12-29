import { describe, expect, it } from "vitest";
import type { ClassRow, ReportData } from "../src/app/api.js";
import { contradictionsText, filesText, guidanceReport, locationsText, notExamined, projectLabel, valueText } from "../src/app/report.js";

const summary = (over: Partial<ReportData["summary"]> = {}) => ({
  totals: { files: 10, scoped: 6, scopedLines: 300, scopedBytes: 9000 },
  gaps: [{ path: "bin/x", reason: "Binärdatei" }],
  classification: null,
  plan: null,
  files: [
    { path: "a.py", lines: 1, bytes: 1, kind: "code", inScope: true, explained: "aktuell", effects: [] },
    { path: "b.py", lines: 1, bytes: 1, kind: "code", inScope: true, explained: "veraltet", effects: [] },
    { path: "c.py", lines: 1, bytes: 1, kind: "code", inScope: true, explained: null, effects: [] },
  ],
  ...over,
}) as unknown as ReportData["summary"];

const data = (over: Partial<ReportData> = {}): ReportData => ({
  made: "2026-12-04T12:00:00Z", summary: summary(), overview: null, calls: [], formerParts: 0, comments: [], left: [], prompts: [], contradictions: [], fixes: null, ...over,
});

describe("what a report says was not examined", () => {
  it("names that nothing ran and that there is no verdict, before anything else", () => {
    const said = notExamined(data());
    expect(said[0]).toMatch(/Nichts aus dem Projekt wurde ausgeführt/);
    expect(said[1]).toMatch(/Prüfpunkte und Urteile gibt es noch nicht/);
  });

  it("names an unverified comment separately from a changed file", () => {
    const row = { ...summary().files[0]!, explained: "unbelegt" as const };
    const lines = notExamined(data({ summary: summary({ files: [row] }) }));
    expect(lines).toContain("Ein Kommentar ist ungeprüft. Sein damaliger Kontext ist unbekannt.");
    expect(lines.join(" ")).not.toContain("Kontext geändert");
  });

  it("names what lies outside the scope, what was not read, what has no overview and which comments are missing or stale", () => {
    const said = notExamined(data()).join("\n");
    expect(said).toContain("4 von 10 Dateien liegen nicht im Umfang");
    expect(said).toContain("Nicht gelesen: bin/x (Binärdatei)");
    expect(said).toContain("Es gibt keinen Projektüberblick");
    expect(said).toContain("1 von 3 Quelldateien im Umfang ist nicht kommentiert");
    expect(said).toContain("Bei einem Kommentar hat sich die Datei oder ihr Kontext geändert");
    // Two comments exist and none was taken into the report.
    expect(said).toContain("2 vorhandene Kommentare sind in diesen Bericht nicht aufgenommen");
  });

  it("names check points without the user's verdict, stale verdicts and a missing or stale decision", () => {
    const cls = { points: [], rows: [], fixed: { at: "x" }, read: { blind: [] } };
    const pt = (verdict: string, stale: string[] = []) => ({ verdict, stale });
    const review = (decision: object | null) => ({ view: { points: [pt("risiko"), pt("auto"), pt("offen"), pt("erfuellt", ["a.py"])], decision }, error: null, ask: {} });
    const said = notExamined(data({ summary: summary({ classification: cls, review: review(null) } as never) })).join("\n");
    expect(said).toContain("2 von 4 Prüfpunkten tragen kein Urteil des Prüfers.");
    expect(said).toContain("1 Urteil ruht auf einer veralteten Grundlage und zählt für die Freigaberegel nicht.");
    expect(said).toContain("Ob der Code in die Zielumgebung darf, ist nicht entschieden.");
    const stale = notExamined(data({ summary: summary({ classification: cls, review: review({ v: "darf", stale: ["b.py ist neu im Umfang"] }) } as never) })).join("\n");
    expect(stale).toContain("Die Entscheidung ist veraltet: b.py ist neu im Umfang.");
    const broken = notExamined(data({ summary: summary({ classification: cls, review: { view: null, error: "Nicht lesbar.", ask: {} } } as never) })).join("\n");
    expect(broken).toContain("Die gespeicherte Prüfung ist nicht lesbar; Urteile und Entscheidung fehlen in diesem Bericht. Nicht lesbar.");
  });

  it("names stale calls and files asked for without a comment", () => {
    const said = notExamined(data({ left: ["z.py"], calls: [{ prompt: "explain", what: "Kommentar zu b.py", run: { model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at: "" }, state: null, files: [], status: "veraltet" }] })).join("\n");
    expect(said).toContain("Zu z.py gibt es keinen Kommentar.");
    expect(said).toContain("Kommentar zu b.py: veraltet.");
  });
});

describe("the texts of a report", () => {
  it("say of the files of a call whether they are still the same", () => {
    expect(filesText({ files: null })).toBe("Dateiliste unbekannt");
    expect(filesText({ files: [] })).toBe("keine Datei, nur die Struktur");
    expect(filesText({ files: [{ path: "a", sha256: "", now: "gleich" }, { path: "b", sha256: "", now: "gleich" }] })).toBe("2 Dateien, alle unverändert");
    expect(filesText({ files: [{ path: "a", sha256: "", now: "geändert" }, { path: "b", sha256: "", now: "fehlt" }] })).toBe("2 Dateien, 1 seither geändert, 1 nicht mehr da");
  });

  it("never turn a missing answer into a no", () => {
    const row = { value: null, labels: {} } as unknown as ClassRow;
    expect(valueText(row)).toBe("keine Angabe");
    expect(valueText({ ...row, value: false })).toBe("Nein");
  });

  it("say that a found quote proves only that it stands there", () => {
    expect(locationsText({ ok: 3, quote_not_found: 1 })).toMatch(/^3 von 4 Fundstellen .* nicht dass die Aussage stimmt\. 1 steht dort nicht/);
    expect(locationsText({})).toBe("Die Antwort nennt keine Fundstelle.");
  });

  it("count contradictions as the app does, and say when there was nothing to hold the imports against", () => {
    expect(contradictionsText({ layers: null, locations: { ok: 2 } })).toMatch(/^Keiner gefunden\. Die Antwort nennt keine Schichten/);
    const layers = { breaks: [{}, {}] } as unknown as NonNullable<Parameters<typeof contradictionsText>[0]["layers"]>;
    expect(contradictionsText({ layers, locations: { ok: 1, quote_not_found: 1 } })).toBe(
      "2 Importe gehen in eine Schicht, die der Projektüberblick dafür nicht nennt (unter L4); 1 Fundstelle, deren Zitat nicht an der genannten Stelle steht; welche, sagt ainalyxr noch nicht.");
  });

  it("name the project by its folder", () => {
    expect(projectLabel("/Users/a/ledger/")).toBe("ledger");
    expect(projectLabel("C:\\work\\tracker")).toBe("tracker");
  });
});

describe("the guidance in the report (stage 2)", () => {
  const st = (id: string, extra: object = {}) => ({ id, kind: "verhalten", proposedKind: "verhalten", kindReason: "", must: false, tragend: false, struck: null, questionChanged: false, found: true, ...extra });
  const split = (accepted: object | null, current: boolean) => ({
    view: {
      need: "normal", replaced: 0, blockers: [], current, accepted,
      runs: [{ by: "ki" }, { by: "ohne-ki" }],
      files: [{ path: "README.md", lines: 40, statements: 3, uncoveredLines: 7, splitAt: "t", excluded: null }, { path: "OLD.md", lines: 9, statements: 0, uncoveredLines: 0, splitAt: null, excluded: { reason: "Archiv", at: "t" } }],
      statements: [
        st("GD1", { tragend: true, must: true }),
        st("GD2", { kind: "sonst", proposedKind: "sicherheit", kindReason: "nur Stil" }),
        st("GD3", { struck: { reason: "doppelt", at: "t" } }),
        st("GD4", { kind: "ausschluss", proposedKind: "ausschluss", must: true, questionChanged: true, found: false }),
      ],
    },
    error: null, ask: {},
  });

  it("states acceptance, files, kinds and every change of the user's with its reason", () => {
    const g = guidanceReport(split({ at: "2026-12-05T10:00:00Z", ids: ["GD1", "GD2", "GD4"], need: "normal", stale: [] }, true) as never)!;
    expect(g.head[0]).toMatch(/^Angenommen am .*: 3 Aussagen, davon 2 Pflicht\./);
    expect(g.head[1]).toBe("Vorgeschlagen 1-mal von einer KI und 1-mal ohne KI.");
    expect(g.files).toEqual(["README.md: 40 Zeilen, 3 Aussagen, 7 Zeilen mit Text ohne Aussage", "OLD.md: nicht im Maßstab, Archiv"]);
    expect(g.kinds).toEqual(["Ausschluss: 1, davon 1 Pflicht", "Verhalten: 1, davon 1 Pflicht", "Stack, Verteilung, Konvention: 1"]);
    expect(g.changes).toEqual([
      "GD2: Art Sicherheit und Geheimnisse → Stack, Verteilung, Konvention, nur Stil",
      "GD3 gestrichen: doppelt",
      "Als tragend gekennzeichnet: GD1",
      "Prüffrage geändert: GD4",
      "Zitat steht nicht (mehr) an der Stelle: GD4",
    ]);
  });

  it("names under what was not examined a guidance not accepted, a stale acceptance, lines without a statement and files taken out", () => {
    const none = notExamined(data({ summary: summary({ split: split(null, false) } as never) })).join("\n");
    expect(none).toContain("Einzelne Anforderungen wurden noch nicht übernommen");
    expect(none).toContain("OLD.md ist nicht im Maßstab: Archiv");
    const stale = notExamined(data({ summary: summary({ split: split({ at: "t", ids: [], need: "normal", stale: ["README.md hat sich seit dem Annehmen geändert"] }, false) } as never) })).join("\n");
    expect(stale).toContain("Die Annahme der Vorgabe ist veraltet (README.md hat sich seit dem Annehmen geändert)");
    expect(stale).toContain("7 Zeilen mit Text in einer Vorgabedatei gehören zu keiner Aussage.");
  });
});
