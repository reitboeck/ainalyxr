import { describe, expect, it } from "vitest";
import type { NoteView } from "../src/app/api.js";
import { isAt, noteGroups, notesAtLine, nowText, placeText, selectedLines } from "../src/app/notes.js";

const sha = "a".repeat(64);
const note = (over: Partial<NoteView>): NoteView => ({ id: "n", at: "2026-12-04T10:00:00Z", changed: null, anchor: { kind: "project" }, text: "x", version: "v1", now: "gleich", ...over });

describe("the notes of the reviewer in the app", () => {
  it("say where they stand", () => {
    expect(placeText({ kind: "file", path: "a.py", sha256: sha, lines: [3, 3] })).toBe("a.py, Zeile 3");
    expect(placeText({ kind: "file", path: "a.py", sha256: sha, lines: null })).toBe("Zur Datei a.py");
    expect(placeText({ kind: "overview", key: "L5" })).toBe("Projektüberblick, Komponenten und ihre Aufgabe");
    expect(placeText({ kind: "classification", id: "S4" }, { S4: "Verarbeitet Geheimnisse" })).toBe("Prüfplan, Verarbeitet Geheimnisse (S4)");
    expect(placeText({ kind: "classification", id: "tests" }, { tests: "Tests vorhanden" })).toBe("Prüfplan, Tests vorhanden");
  });

  it("say when they were written to an earlier state of their file, and never of another place", () => {
    const at = { kind: "file" as const, path: "a.py", sha256: sha, lines: [1, 2] as [number, number] };
    expect(nowText(note({ anchor: at, now: "geändert" }))).toMatch(/früheren Stand/);
    expect(nowText(note({ anchor: at, now: "fehlt" }))).toMatch(/nicht mehr/);
    expect(nowText(note({ anchor: at }))).toBe("");
  });

  it("are found at their place: a file takes the notes on the whole file and on its lines", () => {
    const lines = { kind: "file" as const, path: "a.py", sha256: sha, lines: [1, 2] as [number, number] };
    expect(isAt(lines, { kind: "file", path: "a.py" })).toBe(true);
    expect(isAt(lines, { kind: "file", path: "b.py" })).toBe(false);
    expect(isAt({ kind: "overview", key: "L4" }, { kind: "overview", key: "L5" })).toBe(false);
  });

  it("are listed by place: project, overview, classification, files by path and line", () => {
    const groups = noteGroups([
      note({ id: "f2", anchor: { kind: "file", path: "a.py", sha256: sha, lines: [9, 9] } }),
      note({ id: "c", anchor: { kind: "classification", id: "S10" } }),
      note({ id: "f1", anchor: { kind: "file", path: "a.py", sha256: sha, lines: null } }),
      note({ id: "o", anchor: { kind: "overview", key: "L8" } }),
      note({ id: "c0", anchor: { kind: "classification", id: "S2" } }),
    ]);
    expect(groups.map((g) => [g.title, g.notes.map((n) => n.id)])).toEqual([
      ["Zum Projektüberblick", ["o"]], ["Zum Prüfplan", ["c0", "c"]], ["Zu Dateien", ["f1", "f2"]],
    ]);
  });

  it("take the lines a selection covers, not the line it ends at the start of", () => {
    expect(selectedLines({ startLineNumber: 4, startColumn: 1, endLineNumber: 7, endColumn: 1 })).toEqual([4, 6]);
    expect(selectedLines({ startLineNumber: 4, startColumn: 3, endLineNumber: 4, endColumn: 3 })).toEqual([4, 4]);
    expect(selectedLines({ startLineNumber: 4, startColumn: 1, endLineNumber: 4, endColumn: 1 })).toEqual([4, 4]);
  });
});

// decision 53: a click on a note's bar opens the notes that cover that line.
describe("the notes at a line of the code", () => {
  it("are those whose lines cover it, never notes on the whole file", () => {
    const at = (id: string, lines: [number, number] | null) => note({ id, anchor: { kind: "file", path: "a.py", sha256: sha, lines } });
    const list = [at("b", [10, 12]), at("a", [11, 11]), at("w", null), at("c", [20, 20])];
    expect(notesAtLine(list, 11).map((n) => n.id).sort()).toEqual(["a", "b"]);
    expect(notesAtLine(list, 12).map((n) => n.id)).toEqual(["b"]);
    expect(notesAtLine(list, 13)).toEqual([]);
  });
});
