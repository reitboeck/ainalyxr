import { describe, expect, it } from "vitest";
import type { StoredProject } from "../src/app/api.js";
import { exportText, deleteText, projectName, stateLine, whenLine } from "../src/app/projects.js";

const project = (over: Partial<StoredProject> = {}): StoredProject => ({
  id: "be9d6eb716955768", root: "/p/ledger", exists: true, openedAt: null, changedAt: null,
  frame: { threat: false, environment: false }, triage: false, parts: 0, overview: false, classification: "keine", review: { verdicts: 0, decision: null }, comments: 0, notes: 0, files: 1, bytes: 300, ...over,
});

describe("a project in the list", () => {
  it("says what ainalyxr keeps about it and nothing it does not know", () => {
    expect(stateLine(project())).toBe("Einsatz und Risiken offen");
    expect(stateLine(project({ frame: { threat: true, environment: true }, triage: true, parts: 13, overview: true, classification: "festgelegt", comments: 1 })))
      .toBe("Einsatz und Risiken festgelegt · Prüfumfang · Projektüberblicke von 13 Teilen · Projektüberblick · Prüfplan festgelegt · 1 Kommentar");
    expect(stateLine(project({ frame: { threat: true, environment: false }, parts: 1, classification: "begonnen" }))).toBe("Einsatz und Risiken teilweise festgelegt · Projektüberblick eines Teils · Prüfplan in Arbeit");
    expect(stateLine(project({ classification: "festgelegt", review: { verdicts: 4, decision: "darfnicht" } }))).toBe("Einsatz und Risiken offen · Prüfplan festgelegt · 4 Urteile · Einsatz abgelehnt");
    expect(stateLine(project({ review: null }))).toBe("Einsatz und Risiken offen · Prüfung (Datei nicht lesbar)");
  });

  it("names when it was opened, and says so when that was not recorded", () => {
    expect(whenLine(project({ openedAt: "2026-12-04T18:14:00.000Z" }))).toMatch(/^zuletzt geöffnet am 4\.12\.2026, \d\d:14$/);
    expect(whenLine(project({ changedAt: "2026-12-04T18:14:00.000Z" }))).toMatch(/^zuletzt geändert am .*; wann es geöffnet wurde, ist nicht vermerkt$/);
    expect(whenLine(project())).toBe("noch nichts gespeichert");
  });

  it("before deleting, says what goes, that it cannot be undone, and what stays", () => {
    const text = deleteText(project({ files: 12, bytes: 100_000, triage: true }));
    expect(text).toContain("12 Dateien (98 KB) mit Einsatz und Risiken offen · Prüfumfang");
    expect(text).toContain("nicht rückgängig");
    expect(text).toContain("Verzeichnis des Projekts");
    // The notes go with it, so they are named; and so is a file of notes that cannot be read.
    expect(deleteText(project({ notes: 3 }))).toContain("Einsatz und Risiken offen · 3 Notizen");
    expect(stateLine(project({ notes: null }))).toBe("Einsatz und Risiken offen · Notizen (Datei nicht lesbar)");
  });

  it("is named by its key when ainalyxr has no path for it", () => {
    expect(projectName(project({ root: null }))).toBe("Ordner be9d6eb716955768 ohne Angabe des Verzeichnisses");
  });
});

it("lists cycles before deletion and distinguishes published export size from total disk use", () => {
  const p = project({ files: 9, bytes: 8000, archive: { files: 7, bytes: 4096, states: 2, cycles: 1, active: true } });
  expect(exportText(p)).toContain("7 Dateien · 4 KB");
  expect(deleteText(p)).toContain("9 Dateien");
  expect(deleteText(p)).toContain("2 Prüfstände · 1 Folgeprüfung · Folgeprüfung läuft");
  expect(exportText(project({ archive: null }))).toContain("Export gesperrt");
});
