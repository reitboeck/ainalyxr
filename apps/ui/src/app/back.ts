/**
 * Where closing the last open file leads (user request, 2026-12-05; decision 66): back to
 * the page that was in front before the viewer, when that page can still be shown; otherwise to the
 * overview, or the start page. Without this, a file opened from the check points closed onto the
 * overview, which was not where the user came from.
 */
export type Page = "status" | "frame" | "start" | "overview" | "file" | "classify" | "env" | "review" | "close";

/** What can be shown at the moment of closing. */
export interface Shown { readonly overview: boolean; readonly classification: boolean; readonly environment: boolean; readonly review: boolean }

export function pageAfterClose(before: Page | null, shown: Shown): Page {
  const fallback: Page = shown.overview ? "overview" : "start";
  switch (before) {
    case "status": case "frame": case "start": return before;
    case "overview": return fallback;
    case "classify": return shown.classification ? before : fallback;
    case "env": return shown.environment ? before : fallback;
    case "review": case "close": return shown.review ? before : fallback;
    default: return fallback;
  }
}
