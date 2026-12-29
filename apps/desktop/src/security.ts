import { isAbsolute, relative, resolve, sep } from "node:path";
import type { WebPreferences } from "electron";

/**
 * The window shows source text of unknown origin. It gets no Node, no other page, no
 * network and no permission; what it may ask goes through two checked channels.
 */

export const scheme = "ainalyxr";
export const entryUrl = `${scheme}://app/index.html`;

export function webPreferences(preload: string): WebPreferences {
  return {
    preload, contextIsolation: true, nodeIntegration: false, nodeIntegrationInWorker: false, nodeIntegrationInSubFrames: false,
    sandbox: true, webSecurity: true, allowRunningInsecureContent: false, webviewTag: false, navigateOnDragDrop: false,
    // Would fetch dictionaries over the network.
    spellcheck: false,
  };
}

/** Requests of the window that stay inside the app. */
export function staysInside(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url);
    if (protocol === `${scheme}:`) return hostname === "app";
    // Monaco's worker and the inlined fonts; a blob belongs to the page that made it.
    return protocol === "data:" || (protocol === "blob:" && url.startsWith(`blob:${scheme}://app/`));
  } catch {
    return false;
  }
}

/** Where a request of the app's scheme is on disk; null for anything outside the UI folder. */
export function assetPath(root: string, requestUrl: string): string | null {
  let path: string;
  try {
    const url = new URL(requestUrl);
    if (url.protocol !== `${scheme}:` || url.hostname !== "app") return null;
    path = decodeURIComponent(url.pathname).replace(/^\/+/, "");
  } catch {
    return null;
  }
  if (path.includes("\0")) return null;
  const base = resolve(root);
  const full = resolve(base, path === "" ? "index.html" : path);
  const inside = relative(base, full);
  return inside === "" || inside === ".." || inside.startsWith(`..${sep}`) || isAbsolute(inside) ? null : full;
}

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
};
export const contentType = (extension: string): string => types[extension] ?? "application/octet-stream";

/** The app's own page in its main frame; a frame inside it or another page may not ask. */
export function isOwnPage(frame: { readonly url: string; readonly parent: unknown } | null): boolean {
  return frame !== null && frame.parent === null && frame.url.split(/[?#]/)[0] === entryUrl;
}

/** Copying out of the viewer is the one thing the page needs a permission for. */
export const allowedPermission = (permission: string): boolean => permission === "clipboard-sanitized-write";
