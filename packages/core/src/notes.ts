import { POINTS, QUESTIONS } from "./classification.js";
import { T } from "./i18n.js";

/**
 * Notes of the reviewer: free text with a date, at the project, at a file or some of its
 * lines, at a question of the overview, at a question of the classification, or at a check
 * point. A note is
 * no finding, has no status and no verdict, and it goes to no model: no prompt is built from
 * it. It is ainalyxr's data about the project, so it goes into the export and the report, and
 * it is deleted with the project's data.
 *
 * A note at a file is bound to the file's hash as it was when the note was written. When the
 * file changes, the note stays where it was written and is marked as written to an earlier
 * state; it is never moved to other lines.
 */

/** The overview's questions as the app shows them: L5 and L6 stand in one section. */
export const NOTE_OVERVIEW_KEYS = ["L1", "L2", "L3", "L4", "L5", "L7", "L8"] as const;
export type NoteOverviewKey = (typeof NOTE_OVERVIEW_KEYS)[number];
/** Each label is read in the language set at the time it is read; the keys stay the same. */
export const NOTE_OVERVIEW_LABELS: Readonly<Record<NoteOverviewKey, string>> = Object.defineProperties({} as Record<NoteOverviewKey, string>,
  Object.fromEntries(NOTE_OVERVIEW_KEYS.map((key) => [key, { get: () => T().notes.overview[key], enumerable: true }])));

export type NoteAnchor =
  | { readonly kind: "project" }
  /** `lines`: first and last line, or null for the whole file. `sha256`: the file as it was when the note was written. */
  | { readonly kind: "file"; readonly path: string; readonly sha256: string; readonly lines: readonly [number, number] | null }
  | { readonly kind: "overview"; readonly key: NoteOverviewKey }
  | { readonly kind: "classification"; readonly id: string }
  | { readonly kind: "point"; readonly id: string };

export interface Note {
  readonly id: string;
  /** When it was written. */
  readonly at: string;
  /** When its text was last changed; null if never. */
  readonly changed: string | null;
  readonly anchor: NoteAnchor;
  readonly text: string;
}

export interface StoredNotes { readonly notes: readonly Note[] }

/** What the user asks for. A file anchor comes without a hash: the service binds it to the file as it is now. */
export type NoteChange =
  | { readonly add: { readonly anchor: NewAnchor; readonly text: string } }
  | { readonly change: { readonly id: string; readonly text: string } }
  | { readonly remove: string };

export type NewAnchor =
  | { readonly kind: "project" }
  | { readonly kind: "file"; readonly path: string; readonly lines: readonly [number, number] | null }
  | { readonly kind: "overview"; readonly key: NoteOverviewKey }
  | { readonly kind: "classification"; readonly id: string }
  | { readonly kind: "point"; readonly id: string };

/** Longer notes belong into a document of their own; the report prints each note whole. */
export const NOTE_MAX_CHARS = 4000;
export const NOTE_MAX_COUNT = 2000;

/** A refused change, with the reason in words for the user. */
export class NoteRefused extends Error {}

/** The text as typed, with its line breaks; only the ends are trimmed and line ends unified. */
export function noteText(value: unknown): string {
  if (typeof value !== "string") throw new NoteRefused(T().notes.noText);
  const text = value.replace(/\r\n?/g, "\n").trim();
  if (text === "") throw new NoteRefused(T().notes.empty);
  if (text.length > NOTE_MAX_CHARS) throw new NoteRefused(T().notes.tooLong(NOTE_MAX_CHARS));
  return text;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isLine = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 1;

function linesOfAnchor(value: unknown): [number, number] | null | undefined {
  if (value === null || value === undefined) return null;
  if (!Array.isArray(value) || value.length !== 2 || !isLine(value[0]) || !isLine(value[1]) || value[1] < value[0]) return undefined;
  return [value[0], value[1]];
}

/** The anchor of a new note in a known form, or null. Whether the place exists is checked by `changedNotes`. */
export function readNewAnchor(value: unknown): NewAnchor | null {
  if (!isObject(value)) return null;
  switch (value["kind"]) {
    case "project":
      return { kind: "project" };
    case "file": {
      const lines = linesOfAnchor(value["lines"]);
      return typeof value["path"] === "string" && value["path"] !== "" && lines !== undefined ? { kind: "file", path: value["path"], lines } : null;
    }
    case "overview":
      return NOTE_OVERVIEW_KEYS.includes(value["key"] as NoteOverviewKey) ? { kind: "overview", key: value["key"] as NoteOverviewKey } : null;
    case "classification":
      return QUESTIONS.some((q) => q.id === value["id"]) ? { kind: "classification", id: value["id"] as string } : null;
    case "point":
      // A point of the catalogue, GD0, or one of a target environment's own (EN and a number).
      return typeof value["id"] === "string" && (value["id"] === "GD0" || POINTS.some((p) => p.id === value["id"]) || /^EN\d{1,3}$/.test(value["id"])) ? { kind: "point", id: value["id"] } : null;
    default:
      return null;
  }
}

/** A change as the user asked for it, or null when it has no known form. */
export function readNoteChange(value: unknown): NoteChange | null {
  if (!isObject(value)) return null;
  const keys = Object.keys(value);
  if (keys.length !== 1) return null;
  if (isObject(value["add"])) {
    const anchor = readNewAnchor(value["add"]["anchor"]);
    return anchor && typeof value["add"]["text"] === "string" ? { add: { anchor, text: value["add"]["text"] } } : null;
  }
  if (isObject(value["change"])) {
    const { id, text } = value["change"];
    return typeof id === "string" && typeof text === "string" ? { change: { id, text } } : null;
  }
  if (typeof value["remove"] === "string") return { remove: value["remove"] };
  return null;
}

function readAnchor(value: unknown, where: string): NoteAnchor {
  if (isObject(value) && value["kind"] === "file") {
    const lines = linesOfAnchor(value["lines"]);
    if (typeof value["path"] === "string" && value["path"] !== "" && typeof value["sha256"] === "string" && /^[0-9a-f]{64}$/.test(value["sha256"]) && lines !== undefined) {
      return { kind: "file", path: value["path"], sha256: value["sha256"], lines };
    }
    throw new NoteRefused(T().notes.badFilePlace(where));
  }
  const anchor = readNewAnchor(value);
  if (!anchor) throw new NoteRefused(T().notes.unknownPlace(where));
  return anchor as NoteAnchor;
}

/**
 * The stored notes, whole or not at all. A damaged file is refused and never repaired: the
 * service then shows the reason and writes nothing over it, so that no note is lost unsaid.
 */
export function readNotes(raw: unknown): StoredNotes {
  if (raw === null || raw === undefined) return { notes: [] };
  const t = T().notes;
  if (!isObject(raw) || !Array.isArray(raw["notes"])) throw new NoteRefused(t.badForm);
  const ids = new Set<string>();
  const notes = raw["notes"].map((item, index): Note => {
    const where = t.where(index + 1);
    if (!isObject(item)) throw new NoteRefused(t.notANote(where));
    const { id, at, changed, anchor, text } = item;
    if (typeof id !== "string" || id === "" || ids.has(id)) throw new NoteRefused(t.badId(where));
    ids.add(id);
    if (typeof at !== "string" || Number.isNaN(Date.parse(at))) throw new NoteRefused(t.noDate(where));
    if (changed !== null && changed !== undefined && (typeof changed !== "string" || Number.isNaN(Date.parse(changed)))) throw new NoteRefused(t.badChanged(where));
    let clean: string;
    try {
      clean = noteText(text);
    } catch (error) {
      throw new NoteRefused(t.inner(where, (error as Error).message));
    }
    if (clean !== text) throw new NoteRefused(t.notAsWritten(where));
    return { id, at, changed: typeof changed === "string" ? changed : null, anchor: readAnchor(anchor, where), text: clean };
  });
  return { notes };
}

/** What the service knows of a file now: its hash and its number of lines, or null if the project has no such file. */
export type FileNow = (path: string) => { readonly sha256: string; readonly lines: number } | null;

/**
 * The notes after one change, or a refusal with the reason. A new note at a file is bound to
 * the file as it is now; a line range must lie within it. Changing a text keeps the place and
 * the hash the note was written to: what was noted about an earlier state stays marked so.
 */
export function changedNotes(stored: StoredNotes, change: NoteChange, now: string, newId: () => string, file: FileNow): StoredNotes {
  if ("add" in change) {
    if (stored.notes.length >= NOTE_MAX_COUNT) throw new NoteRefused(T().notes.tooMany(NOTE_MAX_COUNT));
    const text = noteText(change.add.text);
    const wanted = change.add.anchor;
    let anchor: NoteAnchor;
    if (wanted.kind === "file") {
      const known = file(wanted.path);
      if (!known) throw new NoteRefused(T().notes.noFile(wanted.path));
      if (wanted.lines && wanted.lines[1] > known.lines) throw new NoteRefused(T().notes.fewLines(known.lines));
      anchor = { kind: "file", path: wanted.path, sha256: known.sha256, lines: wanted.lines };
    } else anchor = wanted;
    return { notes: [...stored.notes, { id: newId(), at: now, changed: null, anchor, text }] };
  }
  if ("change" in change) {
    const text = noteText(change.change.text);
    if (!stored.notes.some((n) => n.id === change.change.id)) throw new NoteRefused(T().notes.gone);
    return { notes: stored.notes.map((n) => (n.id === change.change.id ? (n.text === text ? n : { ...n, text, changed: now }) : n)) };
  }
  if (!stored.notes.some((n) => n.id === change.remove)) throw new NoteRefused(T().notes.gone);
  return { notes: stored.notes.filter((n) => n.id !== change.remove) };
}

/**
 * A note's file against the project now. "gleich": the file is as it was when the note was
 * written. "geändert": it has changed since, so the note was written to an earlier state.
 * "fehlt": the project has no such file now. Notes at other places have no file and are "gleich".
 */
export type NoteNow = "gleich" | "geändert" | "fehlt";

export function noteNow(note: Note, file: FileNow): NoteNow {
  if (note.anchor.kind !== "file") return "gleich";
  const known = file(note.anchor.path);
  return known === null ? "fehlt" : known.sha256 === note.anchor.sha256 ? "gleich" : "geändert";
}
