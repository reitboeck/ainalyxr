import type { PlaceDetail } from "./api.js";
import { T } from "./i18n/index.js";

/**
 * What stands beside a cited place whose quote does not stand where the AI names it: what happened,
 * with the lines, and what one can do. The same in the overview, at findings and in the report. The
 * service checks; here is only how it is said. ainalyxr moves and mends no place and decides nothing.
 */

export interface PlaceCheck extends PlaceDetail {
  status: string;
  /** The lines the AI named, or null when they cannot be read. */
  lines: readonly [number, number] | null;
  quote: string;
}

export interface PlaceSays {
  what: string;
  todo: string;
  /** Where the quote stands instead, to open. */
  found: [number, number] | null;
}

export const placeIsOk = (status: string): boolean => status === "ok" || status === "ok_multiline";

/** The lines an answer names, read as the core reads them ("12", "12-14"), or null. */
export function linesOf(zeilen: unknown): [number, number] | null {
  const m = /^\s*(\d+)\s*(?:[-–]\s*(\d+))?\s*$/.exec(String(zeilen ?? ""));
  return m ? [Number(m[1]), Number(m[2] ?? m[1])] : null;
}

/** Null when the quote stands where cited: there is nothing to say, which is never "true". */
export function placeSays(p: PlaceCheck, use: "finding" | "overview" | "followup"): PlaceSays | null {
  if (placeIsOk(p.status)) return null;
  const t = T().places;
  const cited = p.lines ? t.span(p.lines) : null;
  const found = p.found ?? null;
  let what: string;
  if (p.status === "bad_file") what = t.what.noFile;
  else if (p.status === "malformed") what = t.what.malformed;
  else if (cited === null) what = t.what.unreadableLines;
  else if (p.status === "bad_lines") what = p.fileLines !== undefined ? t.what.fileLines(cited, p.fileLines) : t.what.noLines(cited);
  else if (p.quote.trim() === "") what = t.what.noQuote(cited);
  else if (found && p.lines && found[0] === p.lines[0] && found[1] === p.lines[1]) what = t.what.foundHere(t.span(found));
  else if (found) what = t.what.found(cited, t.span(found));
  else if (p.status === "quote_within_5_lines") what = t.what.near(cited);
  else if (p.status === "quote_elsewhere_in_file") what = t.what.elsewhere(cited);
  else what = t.what.nowhere(cited);
  const todo = use === "finding" ? (found ? t.todo.findingLook(t.span(found)) : t.todo.finding)
    : use === "followup" ? (found ? t.todo.followupLook(t.span(found)) : t.todo.followup)
      : (found ? t.todo.overviewLook(t.span(found)) : t.todo.overview);
  return { what, todo, found };
}
