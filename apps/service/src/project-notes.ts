import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  changedNotes, noteNow, NoteRefused, T, readNoteChange, readNotes, reviewKey,
  type FileEntry, type FileNow, type Note, type StoredNotes,
} from "@ainalyxr/core";
import { publish, withProjectLock } from "./project-storage.js";
import { S } from "./texts/index.js";

// Compare the persisted note, including its anchor and text, even within the same millisecond.
const version = (note: Note) => createHash("sha256").update(reviewKey(note)).digest("hex");

export class ProjectNotes {
  private noteWrites: Promise<unknown> = Promise.resolve();
  private readonly fileNow: FileNow;

  constructor(private readonly dataDir: string, files: readonly FileEntry[]) {
    const index = new Map(files.map((f) => [f.path, f]));
    this.fileNow = (path) => index.get(path) ?? null;
  }

  private get notesFile(): string {
    return join(this.dataDir, "notes.json");
  }

  /** None when there is no file yet. A file that is there and not readable is refused, never taken as empty. */
  private async storedNotes(): Promise<StoredNotes> {
    let text: string;
    try {
      text = await readFile(this.notesFile, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return { notes: [] };
      throw new NoteRefused(S().project.notesUnreadable);
    }
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new NoteRefused(S().project.notesMalformed);
    }
    if (raw === null) throw new NoteRefused(T().notes.badForm);
    return readNotes(raw);
  }

  /**
   * The notes with their file against the project now. A damaged file of notes shows no note
   * and says so; nothing is written over it, so that the notes in it are not lost unsaid.
   */
  async read() {
    try {
      const stored = await this.storedNotes();
      return { list: stored.notes.map((note) => ({ ...note, version: version(note), now: noteNow(note, this.fileNow) })), error: null };
    } catch (error) {
      return { list: [], error: S().project.notesNotShown((error as Error).message, this.notesFile) };
    }
  }

  /**
   * Adds, changes or removes one note. Notes are no part of any prompt: nothing here is read
   * when a call is built. Written beside the old file and then renamed, so that an end halfway
   * leaves the notes as they were.
   */
  change(input: unknown, expected?: string, isOpen?: () => boolean): Promise<void> {
    const change = readNoteChange(input);
    if (!change) return Promise.reject(new NoteRefused(S().project.unknownNotesChange));
    const done = this.noteWrites.then(() => withProjectLock(this.dataDir, async () => {
      const stored = await this.storedNotes();
      if (isOpen?.() === false) throw new NoteRefused(S().project.noteConflict);
      if (!("add" in change)) {
        const id = "change" in change ? change.change.id : change.remove;
        const previous = stored.notes.find((n) => n.id === id);
        // Missing notes are refused by the domain with their own explanation.
        if (previous && version(previous) !== expected) throw new NoteRefused(S().project.noteConflict);
      }
      const next = changedNotes(stored, change, new Date().toISOString(), randomUUID, this.fileNow);
      await publish(this.notesFile, JSON.stringify(next, null, 1));
    }));
    this.noteWrites = done.catch(() => undefined);
    return done;
  }
}
