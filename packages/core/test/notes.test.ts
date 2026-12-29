import { describe, expect, it } from "vitest";
import { changedNotes, noteNow, readNoteChange, readNotes, type FileNow, type StoredNotes } from "../src/notes.js";

const hash = (c: string) => c.repeat(64);
const file: FileNow = (path) => (path === "a.py" ? { sha256: hash("a"), lines: 10 } : null);
let n = 0;
const id = () => `n${++n}`;
const empty: StoredNotes = { notes: [] };

describe("a change of the notes", () => {
  it("is read only in a known form", () => {
    expect(readNoteChange({ add: { anchor: { kind: "project" }, text: "x" } })).toEqual({ add: { anchor: { kind: "project" }, text: "x" } });
    expect(readNoteChange({ add: { anchor: { kind: "file", path: "a.py", lines: [3, 2] }, text: "x" } })).toBeNull();
    expect(readNoteChange({ add: { anchor: { kind: "file", path: "a.py", lines: [0, 2] }, text: "x" } })).toBeNull();
    expect(readNoteChange({ add: { anchor: { kind: "overview", key: "L6" }, text: "x" } })).toBeNull(); // L6 stands with L5
    expect(readNoteChange({ add: { anchor: { kind: "classification", id: "trennung" }, text: "x" } })).not.toBeNull();
    expect(readNoteChange({ remove: "n1", change: { id: "n1", text: "x" } })).toBeNull();
  });

  it("binds a note at a file to the file as it is now, whatever hash the request brings", () => {
    const change = readNoteChange({ add: { anchor: { kind: "file", path: "a.py", lines: [2, 4], sha256: hash("f") }, text: "x" } })!;
    const notes = changedNotes(empty, change, "2026-12-04T10:00:00Z", id, file);
    expect(notes.notes[0]?.anchor).toEqual({ kind: "file", path: "a.py", lines: [2, 4], sha256: hash("a") });
  });

  it("keeps the place, the hash and the date written when the text changes", () => {
    const one = changedNotes(empty, { add: { anchor: { kind: "file", path: "a.py", lines: null }, text: "alt" } }, "2026-12-04T10:00:00Z", id, file);
    const two = changedNotes(one, { change: { id: one.notes[0]!.id, text: "neu" } }, "2026-12-04T11:00:00Z", id, () => ({ sha256: hash("b"), lines: 10 }));
    expect(two.notes[0]).toMatchObject({ text: "neu", at: "2026-12-04T10:00:00Z", changed: "2026-12-04T11:00:00Z", anchor: { sha256: hash("a") } });
  });
});

describe("stored notes", () => {
  it("are read whole or refused, never repaired", () => {
    expect(readNotes(null)).toEqual({ notes: [] });
    const note = { id: "n1", at: "2026-12-04T10:00:00Z", changed: null, anchor: { kind: "project" }, text: "x" };
    expect(readNotes({ notes: [note] }).notes).toHaveLength(1);
    expect(() => readNotes({ notes: [note, note] })).toThrow(/doppelt/);
    expect(() => readNotes({ notes: [{ ...note, text: " x " }] })).toThrow(/nicht so gespeichert/);
    expect(() => readNotes({ notes: [{ ...note, anchor: { kind: "file", path: "a.py", lines: null } }] })).toThrow(/nicht lesbar/);
    expect(() => readNotes({ list: [] })).toThrow(/keine bekannte Form/);
  });

  it("say of a note at a file whether it was written to the file as it is now", () => {
    const at = (sha256: string, path = "a.py") => ({ id: "n", at: "", changed: null, text: "x", anchor: { kind: "file" as const, path, sha256, lines: null } });
    expect(noteNow(at(hash("a")), file)).toBe("gleich");
    expect(noteNow(at(hash("b")), file)).toBe("geändert");
    expect(noteNow(at(hash("a"), "weg.py"), file)).toBe("fehlt");
  });
});
