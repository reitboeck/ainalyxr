/** English texts of the area "viewer"; the type makes every German text required here. */
import type { viewer as de } from "../de/viewer.js";

export const viewer: typeof de = {
  component: "Component",
  lines: (n: number): string => (n === 1 ? "1 line" : `${n} lines`),
  text: "Text",
  noteHint: "Mark lines in the code; the note applies to them.",
  noteAt: (lines: string): string => `Note on ${lines}`,
  withComment: "Code with AI comment",
  outline: "Outline only",
  codeOnly: "Code only",
  noteFile: "Note on the whole file",
  failed: (error: string): string => `The viewer could not be loaded: ${error}`,
  noteStart: (lines: string): string => `On ${lines}`,
  contradiction: (from: string, to: string): string => `Contradiction: ${from} → ${to}`,
  breakWho: (line: number): string => `Fact · import in line ${line} · layers by the AI`,
  breakText: (from: string, to: string, path: string): string =>
    `By the layers of the overview, “${from}” may not use “${to}”; this line imports ${path}. Not a verdict: either the assignment or the import may be wrong.`,
  sectionWho: (look: boolean, first: number, last: number): string => `${look ? "Look here" : "Comment"} · AI · lines ${first}–${last}`,
  note: "Note",
  noteWho: (lines: string, date: string): string => `Your note · ${lines} · ${date}`,
  noteBar: (lines: string): string => `Note on ${lines}: a click opens or closes it`,
};
