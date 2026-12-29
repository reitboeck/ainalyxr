/** English texts of the area "notes"; the type makes every German text required here. */
import type { notes as de } from "../de/notes.js";

export const notes: typeof de = {
  overview: {
    L1: "L1 What does the product do?",
    L2: "L2 Which functions does it have?",
    L3: "L3 What does it consist of?",
    L4: "L4 How is it structured?",
    L5: "L5 · L6 Components and their task",
    L7: "L7 How do the components communicate with each other?",
    L8: "L8 What do they communicate with outside?",
  },
  noText: "The note has no text.",
  empty: "An empty note is not saved.",
  tooLong: (max: number) => `The note is longer than ${max} characters.`,
  badFilePlace: (where: string) => `${where}: the place in a file cannot be read.`,
  unknownPlace: (where: string) => `${where}: unknown place.`,
  badForm: "The file of the notes has no known form.",
  where: (n: number) => `Note ${n}`,
  notANote: (where: string) => `${where}: not a note.`,
  badId: (where: string) => `${where}: identifier missing or given twice.`,
  noDate: (where: string) => `${where}: date missing.`,
  badChanged: (where: string) => `${where}: the date of the change cannot be read.`,
  inner: (where: string, reason: string) => `${where}: ${reason}`,
  notAsWritten: (where: string) => `${where}: the text is not stored the way ainalyxr writes it.`,
  tooMany: (max: number) => `ainalyxr does not accept more than ${max} notes for one project.`,
  noFile: (path: string) => `The project has no such file: ${path}`,
  fewLines: (lines: number) => `The file has only ${lines} lines.`,
  gone: "This note no longer exists.",
};
