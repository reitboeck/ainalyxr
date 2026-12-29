/** English texts of the area "notes"; the type makes every German text required here. */
import type { notes as de } from "../de/notes.js";

export const notes: typeof de = {
  clock: (dateTime: string): string => dateTime,
  unknownDate: "unknown",
  dateLine: (at: string, changed: string | null): string => `${at}${changed !== null ? `, changed ${changed}` : ""}`,

  hint: "Notes go to no model. They stand in the report and in the export; what you note here can be passed on with the PDF.",
  overview: {
    L1: "What does the product do?",
    L2: "Which functions does it have?",
    L3: "What does it consist of?",
    L4: "How is it structured?",
    L5: "Components and their task",
    L7: "How do the components communicate with each other?",
    L8: "What do they communicate with outside?",
  },
  line: (n: number): string => `line ${n}`,
  lines: (first: number, last: number): string => `lines ${first}–${last}`,

  atProject: "On the project",
  atFile: (path: string): string => `On the file ${path}`,
  atLines: (path: string, lines: string): string => `${path}, ${lines}`,
  atOverview: (label: string): string => `Overview, ${label}`,
  atClassification: (question: string): string => `Review plan, ${question}`,
  atPoint: (id: string, title: string | null): string => `Check point ${title ? title + " (" + id + ")" : id}`,

  fileGone: "The file no longer exists in the project.",
  fileChanged: "Written to an earlier state of the file; it has changed since.",

  groups: { project: "On the project", overview: "On the overview", classification: "On the review plan", point: "On check points", file: "On files" },

  tag: "Note",
  tagNew: "New note",
  changeLabel: "Change note",
  save: "Save",
  cancel: "Cancel",
  wholeFile: "on the whole file",
  wholeFileNew: "On the whole file",
  change: "change",
  delete: "delete",
  confirmDelete: "Delete this note? This cannot be undone.",
  doDelete: "Delete",
  keep: "Do not delete",
  add: "Add note",
  at: (where: string): string => `At ${where}`,
  here: "this place",
};
