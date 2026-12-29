/** What crosses between window, main process and service host. Nothing else does. */

import { de } from "./texts.js";

export const channels = { call: "ainalyxr:call", pickDirectory: "ainalyxr:pick-directory", saveExport: "ainalyxr:save-export", savePdf: "ainalyxr:save-pdf", reload: "ainalyxr:reload", menu: "ainalyxr:menu" } as const;

/** What the menu may ask the window to show; nothing else is sent that way. */
export const MENU_ITEMS = [
  "projects",
  // Language and colours, in a dialog of the page (decision 52).
  "settings",
  // The handbook, in a dialog of the page; the same Markdown as docs/ in the repository.
  "handbook",
  // "About ainalyxr", a dialog of the page with the word mark (decision 76).
  "about",
  // The windows of the page, shown from the View menu; the page reads them with `menuWindow` (apps/ui/src/app/layout.ts).
  "win:left:files", "win:left:scope", "win:left:outline",
  "win:right:about", "win:right:map", "win:right:follow",
  "win:bottom:jobs", "win:bottom:msgs", "win:bottom:breaks",
] as const;

/** A stored project's key as the service names it; the window is not trusted to give anything else. */
export const readProjectId = (value: unknown): string | null => (typeof value === "string" && /^[0-9a-f]{16}$/.test(value) ? value : null);

export interface CallRequest { readonly method: "GET" | "POST"; readonly path: string; readonly body: Record<string, unknown> | null }
export type CallAnswer = { readonly ok: true; readonly data: unknown } | { readonly ok: false; readonly error: string };

/** Checks a request from the window; the window shows foreign text and is not trusted. */
export function readRequest(value: unknown): CallRequest | null {
  if (typeof value !== "object" || value === null) return null;
  const { method, path, body = null } = value as Record<string, unknown>;
  if (method !== "GET" && method !== "POST") return null;
  if (typeof path !== "string" || path.length > 8192 || !path.startsWith("/api/")) return null;
  if (body !== null && (typeof body !== "object" || Array.isArray(body))) return null;
  // The same bound as the web server's.
  if (body !== null && JSON.stringify(body).length > 1_000_000) return null;
  return { method, path, body: body as Record<string, unknown> | null };
}

export type ToHost =
  | { readonly kind: "call"; readonly id: number; readonly request: CallRequest }
  | { readonly kind: "running"; readonly id: number }
  | { readonly kind: "stop"; readonly id: number };
export interface FromHost { readonly id: number; readonly answer: CallAnswer }

/** The name a report is offered under: the project's folder, sanitised, and the day; the words in the language shown. */
export function reportName(root: string | null, day: string, words: { readonly report: string; readonly project: string } = de.reportFile): string {
  const folder = (root ?? "").split(/[\\/]/).filter((piece) => piece !== "").pop() ?? "";
  const label = folder.replace(/[^\p{L}\p{N}._-]+/gu, "_").slice(0, 60) || words.project;
  return `ainalyxr-${words.report}-${label}-${day}.pdf`;
}

/**
 * How the window is printed to PDF. The footer is a fixed text with page numbers: nothing of
 * the project goes into it, because the footer is HTML that the print engine renders. Its
 * words come from the shell's fixed texts of one language (texts.ts), never from the window.
 */
export const pdfOptions = (words: { readonly report: string; readonly page: string; readonly of: string }) => ({
  pageSize: "A4" as const,
  printBackground: true,
  preferCSSPageSize: true,
  displayHeaderFooter: true,
  headerTemplate: "<span></span>",
  footerTemplate: '<div style="font: 7.5px system-ui, sans-serif; color: #5d6470; width: 100%; text-align: center;">'
    + `ainalyxr · ${words.report} · ${words.page} <span class="pageNumber"></span> ${words.of} <span class="totalPages"></span></div>`,
});

export const PDF_OPTIONS = pdfOptions(de.pdf);
