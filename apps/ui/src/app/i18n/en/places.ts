/** English texts on a cited place whose quote does not stand where the AI names it; the type makes every German text required here. */
import type { places as de } from "../de/places.js";

const span = (s: readonly [number, number]): string => (s[0] === s[1] ? `line ${s[0]}` : `lines ${s[0]}–${s[1]}`);

export const places: typeof de = {
  span,
  what: {
    found: (cited: string, found: string): string => `The AI names ${cited}; the quote stands word for word at ${found}.`,
    foundHere: (found: string): string => `The AI named a line beside it; the quote stands at ${found}.`,
    near: (cited: string): string => `The AI names ${cited}; the quote stands word for word a few lines away.`,
    elsewhere: (cited: string): string => `The AI names ${cited}; the quote stands word for word elsewhere in the file.`,
    nowhere: (cited: string): string => `The AI names ${cited}, but the quote stands nowhere word for word in the file, not even across line breaks.`,
    noQuote: (cited: string): string => `The AI names ${cited}, but no quote.`,
    fileLines: (cited: string, n: number): string => `The AI names ${cited}; the file has ${n === 1 ? "one line" : `${n} lines`}.`,
    noLines: (cited: string): string => `The AI names ${cited}; the file has no such lines.`,
    unreadableLines: "The AI's lines cannot be read.",
    noFile: "The AI names a file that was not in the call.",
    malformed: "The cited place lacks a file, lines or a quote.",
  },
  todo: {
    findingLook: (found: string): string => `Look at ${found} yourself. ainalyxr does not move the cited place; the verdict on the finding stays yours.`,
    finding: "This cited place does not carry the finding. ainalyxr does not mend it; the verdict on the finding stays yours.",
    overviewLook: (found: string): string => `At the place named, the statement is not evidenced; look at ${found} yourself. A new overview asks anew.`,
    overview: "At this place, the statement is not evidenced. A new overview asks anew.",
    followupLook: (found: string): string => `Look at ${found} yourself. ainalyxr does not move the cited place.`,
    followup: "This cited place does not carry the answer. ainalyxr does not mend it.",
  },
  open: (found: string): string => `Open ${found}`,
};
