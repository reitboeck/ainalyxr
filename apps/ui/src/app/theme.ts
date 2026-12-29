import { signal } from "@angular/core";

/**
 * The colour scheme of the page (user decision, 2026-12-05; decision 39): a hue and a
 * mode. The colours themselves live in styles.css; this module only sets which ones apply.
 *
 * Contracts worth knowing:
 * - The ids are those the service stores in settings.json (apps/service/src/settings.ts); a test
 *   compares both lists. They are values, never translated; the names shown come from the texts.
 * - "system" is resolved here and follows the system while the page is open, so <html> always
 *   carries a concrete mode: data-mode is "hell" or "dunkel", never "system".
 * - `theme` changes whenever the colours do; the viewer listens to it and gives Monaco a theme
 *   read from the same CSS variables, so the viewer has no colour list of its own.
 * - Switching needs no reload: nothing else on the page depends on the scheme.
 */

export const SCHEMES = ["tuerkis", "blau", "violett", "petrol", "klassisch"] as const;
export type Scheme = (typeof SCHEMES)[number];
export const MODES = ["hell", "dunkel", "system"] as const;
export type Mode = (typeof MODES)[number];

export const DEFAULT_SCHEME: Scheme = "petrol";
export const DEFAULT_MODE: Mode = "system";

export const isScheme = (value: unknown): value is Scheme => typeof value === "string" && (SCHEMES as readonly string[]).includes(value);
export const isMode = (value: unknown): value is Mode => typeof value === "string" && (MODES as readonly string[]).includes(value);

/** What is applied now; `resolved` is the mode "system" stands for at the moment. */
export interface Theme {
  readonly scheme: Scheme;
  readonly mode: Mode;
  readonly resolved: "hell" | "dunkel";
}

const darkQuery = (): MediaQueryList | null => (typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null);

export const resolve = (mode: Mode, systemDark: boolean): "hell" | "dunkel" => (mode === "system" ? (systemDark ? "dunkel" : "hell") : mode);

export const theme = signal<Theme>({ scheme: DEFAULT_SCHEME, mode: DEFAULT_MODE, resolved: resolve(DEFAULT_MODE, darkQuery()?.matches ?? false) });

let listening = false;

/** Sets the scheme on <html>; unknown values fall back to the defaults. */
export function applyTheme(scheme: unknown, mode: unknown): Theme {
  const query = darkQuery();
  const s = isScheme(scheme) ? scheme : DEFAULT_SCHEME;
  const m = isMode(mode) ? mode : DEFAULT_MODE;
  const next: Theme = { scheme: s, mode: m, resolved: resolve(m, query?.matches ?? false) };
  const root = document.documentElement;
  root.dataset["scheme"] = next.scheme;
  root.dataset["mode"] = next.resolved;
  theme.set(next);
  if (!listening && query) {
    listening = true;
    // Only "system" follows the system; a chosen light or dark stays as chosen.
    query.addEventListener("change", () => {
      const now = theme();
      if (now.mode === "system") applyTheme(now.scheme, now.mode);
    });
  }
  return next;
}

/** The Monaco API this module needs; kept narrow so that it can be tested without Monaco. */
export interface MonacoThemes {
  defineTheme(name: string, data: {
    base: "vs" | "vs-dark";
    inherit: boolean;
    rules: { token: string; foreground?: string }[];
    colors: Record<string, string>;
  }): void;
  setTheme(name: string): void;
}

/**
 * Gives Monaco a theme from the page's variables. Keywords take the accent, except in the
 * classic scheme, whose accent is close to the ochre of an AI statement; there keywords keep
 * Monaco's own colours, as before the schemes, so that code is not read as a model's mark.
 */
export function monacoTheme(editor: MonacoThemes, now: Theme, read: (name: string) => string): string {
  const name = `ainalyxr-${now.scheme}-${now.resolved}`;
  const v = (n: string): string => read(`--${n}`).trim();
  const accent = v("accent");
  editor.defineTheme(name, {
    base: now.resolved === "dunkel" ? "vs-dark" : "vs",
    inherit: true,
    rules: now.scheme === "klassisch" ? [] : [{ token: "keyword", foreground: accent.replace("#", "") }],
    colors: {
      "editor.background": v("panel"),
      "editor.foreground": v("ink"),
      "editorGutter.background": v("panel"),
      "editorLineNumber.foreground": v("soft"),
      "editorLineNumber.activeForeground": v("ink"),
      "editor.lineHighlightBackground": v("sel"),
      "editor.lineHighlightBorder": v("sel"),
      "editor.selectionBackground": `${accent}40`,
      "editor.inactiveSelectionBackground": `${accent}26`,
      "editorCursor.foreground": accent,
      "editorWidget.background": v("panel"),
      "editorWidget.border": v("line"),
    },
  });
  editor.setTheme(name);
  return name;
}

/** Reads a variable from the page as it is now. */
export const pageVariable = (name: string): string => getComputedStyle(document.documentElement).getPropertyValue(name);
