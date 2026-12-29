import { planName, pointName } from "./names.js";
import type { NewAnchor, NoteAnchor, NoteOverviewKey, NoteView } from "./api.js";
import { T } from "./i18n/index.js";

/**
 * Texts and order of the reviewer's notes. A note is the reviewer's own text: no finding, no
 * status, no verdict, and it goes to no model. Where it stands is said with it, and a note at a
 * file that has changed since says that it was written to an earlier state.
 */

export const noteHint = (): string => T().notes.hint;

export const OVERVIEW_NOTE_KEYS: readonly NoteOverviewKey[] = ["L1", "L2", "L3", "L4", "L5", "L7", "L8"];
export const overviewNoteLabel = (key: NoteOverviewKey): string => T().notes.overview[key];
/** The order of the classification's questions, as the core lists them. */
const CLASS_ORDER = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "S10", "S11", "S12", "S13", "tests", "trennung", "ausschluss"];

/** A place to show notes of: one at a file takes all notes of that file, on whole and on lines. */
export type NotePlace = { kind: "project" } | { kind: "file"; path: string } | { kind: "overview"; key: NoteOverviewKey } | { kind: "classification"; id: string } | { kind: "point"; id: string };

export function isAt(anchor: NoteAnchor, place: NotePlace): boolean {
  switch (place.kind) {
    case "project": return anchor.kind === "project";
    case "file": return anchor.kind === "file" && anchor.path === place.path;
    case "overview": return anchor.kind === "overview" && anchor.key === place.key;
    case "classification": return anchor.kind === "classification" && anchor.id === place.id;
    case "point": return anchor.kind === "point" && anchor.id === place.id;
  }
}

/** The place of a new note: at a file the whole file, unless lines are chosen. */
export function newAnchorOf(place: NotePlace): NewAnchor {
  return place.kind === "file" ? { kind: "file", path: place.path, lines: null } : place;
}

export function linesText(lines: readonly [number, number]): string {
  return lines[0] === lines[1] ? T().notes.line(lines[0]) : T().notes.lines(lines[0], lines[1]);
}

/** Where a note stands, in words. `titles`: the questions of the classification and of the check points by id, where known. */
export function placeText(anchor: NoteAnchor, titles: Readonly<Record<string, string>> = {}): string {
  const t = T().notes;
  switch (anchor.kind) {
    case "project": return t.atProject;
    case "file": return anchor.lines === null ? t.atFile(anchor.path) : t.atLines(anchor.path, linesText(anchor.lines));
    case "overview": return t.atOverview(overviewNoteLabel(anchor.key));
    case "classification": {
      const title = titles[anchor.id];
      return t.atClassification(/^S\d+$/.test(anchor.id) ? (title || planName(anchor.id)) + " (" + anchor.id + ")" : title ?? planName(anchor.id));
    }
    case "point": {
      const title = titles[anchor.id];
      return t.atPoint(anchor.id, title || (Object.hasOwn(T().names.points, anchor.id) ? pointName(anchor.id) : null));
    }
  }
}

/** What a note at a file says about the file now; empty when it was written to the file as it is. */
export function nowText(note: Pick<NoteView, "now" | "anchor">): string {
  if (note.anchor.kind !== "file" || note.now === "gleich") return "";
  return note.now === "fehlt" ? T().notes.fileGone : T().notes.fileChanged;
}

export function noteDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? T().notes.unknownDate : T().notes.clock(date.toLocaleString(T().common.locale, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }));
}

export function dateLine(note: Pick<NoteView, "at" | "changed">): string {
  return T().notes.dateLine(noteDate(note.at), note.changed ? noteDate(note.changed) : null);
}

export interface NoteGroup { title: string; notes: NoteView[] }

/** The check points in the catalogue's order; points of the environment (EN…) follow by number. */
const POINT_ORDER = ["GD0", "CX1", "CX2", "MA1", "MA2", "MI1", "MI2", "MI3", "NA1", "NA2", "NA3", "LY1", "LY2", "DS1", "DS2", "DS3", "DF1", "DF2", "DF3",
  "RE1", "RE2", "RE3", "RE4", "RE5", "SE1", "SE2", "SE3", "SE4", "SC1", "SC2", "SC3", "TE1", "TE2", "TE3", "UB1", "UB2", "UB3"];
const pointRank = (id: string) => { const i = POINT_ORDER.indexOf(id); return i >= 0 ? i : POINT_ORDER.length + Number(/\d+/.exec(id)?.[0] ?? 0); };

const rank = (n: NoteView): [number, string, number, number] => {
  const a = n.anchor;
  switch (a.kind) {
    case "project": return [0, "", 0, 0];
    case "overview": return [1, "", OVERVIEW_NOTE_KEYS.indexOf(a.key), 0];
    case "classification": { const i = CLASS_ORDER.indexOf(a.id); return [2, "", i < 0 ? CLASS_ORDER.length : i, 0]; }
    case "point": return [3, "", pointRank(a.id), 0];
    case "file": return [4, a.path, a.lines?.[0] ?? 0, a.lines?.[1] ?? 0];
  }
};

/** Every note by its place: project, overview, classification, check points, files; within a place by line and date. */
export function sortedNotes(list: readonly NoteView[]): NoteView[] {
  return [...list].sort((x, y) => {
    const a = rank(x);
    const b = rank(y);
    return a[0] - b[0] || a[1].localeCompare(b[1]) || a[2] - b[2] || a[3] - b[3] || x.at.localeCompare(y.at);
  });
}

export function noteGroups(list: readonly NoteView[]): NoteGroup[] {
  const sorted = sortedNotes(list);
  const t = T().notes.groups;
  const groups: NoteGroup[] = [
    { title: t.project, notes: sorted.filter((n) => n.anchor.kind === "project") },
    { title: t.overview, notes: sorted.filter((n) => n.anchor.kind === "overview") },
    { title: t.classification, notes: sorted.filter((n) => n.anchor.kind === "classification") },
    { title: t.point, notes: sorted.filter((n) => n.anchor.kind === "point") },
    { title: t.file, notes: sorted.filter((n) => n.anchor.kind === "file") },
  ];
  return groups.filter((g) => g.notes.length > 0);
}

/** The first and last line of a selection in the viewer; a selection that ends at the start of a line does not take that line. */
export function selectedLines(sel: { startLineNumber: number; startColumn: number; endLineNumber: number; endColumn: number }): [number, number] {
  const last = sel.endLineNumber > sel.startLineNumber && sel.endColumn === 1 ? sel.endLineNumber - 1 : sel.endLineNumber;
  return [sel.startLineNumber, Math.max(sel.startLineNumber, last)];
}

/** The notes at lines that cover a line, in the order of the notes column; notes on the whole file have no line. */
export function notesAtLine(list: readonly NoteView[], line: number): NoteView[] {
  return sortedNotes(list).filter((n) => n.anchor.kind === "file" && n.anchor.lines !== null && n.anchor.lines[0] <= line && line <= n.anchor.lines[1]);
}
