import { de } from "./de/index.js";
import { en } from "./en/index.js";

/**
 * The languages of the user interface; mirrors packages/core/src/i18n.ts, which the UI does not
 * import. German is the source language and decides which texts exist; every further language is
 * a folder typed by it, so that a missing text does not compile and nothing falls back silently.
 *
 * The language is set once, before the application is loaded (main.ts), and holds for the page:
 * switching it stores the setting with the service and reloads the page. So reading `T()` at
 * construction or even at module load is safe, and no template has to watch for a change.
 */

export const LANGUAGES = ["de", "en"] as const;
export type Lang = (typeof LANGUAGES)[number];
export const LANGUAGE_NAMES: Readonly<Record<Lang, string>> = { de: "Deutsch", en: "English" };
export const isLang = (value: unknown): value is Lang => typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);

export type Texts = typeof de;
const ALL: Readonly<Record<Lang, Texts>> = { de, en };

let current: Lang = "de";

export function setLanguage(lang: Lang): void {
  current = lang;
}

export function language(): Lang {
  return current;
}

export const T = (): Texts => ALL[current];
