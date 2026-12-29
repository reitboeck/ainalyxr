import { de } from "./texts/de/index.js";
import { en } from "./texts/en/index.js";

/**
 * The languages of ainalyxr (user decision, 2026-12-04): German is the source language, English the
 * first further one, and more must be possible without rebuilding anything but their texts.
 *
 * Contracts worth knowing:
 * - A language is built in and checked, never loaded at run time: a prompt in an unchecked
 *   language would reach a model unchecked. Adding one means a folder `texts/<id>` typed by the
 *   German one (a missing or extra text does not compile) and an entry here.
 * - One language holds for the whole service at a time; the service sets it from ainalyxr's
 *   settings and when the user switches. This is module state on purpose: the service runs for one
 *   person, and every text of the core, prompts included, would otherwise need it passed through
 *   every call. A call takes the language at its start; what it stores carries it.
 * - Only what is shown or sent changes with the language. Stored values, identifiers, the keys of
 *   an answer form and the tokens a rule or answer is compared with stay the same in every
 *   language, so a stored project reads the same after a switch.
 * - Nothing is translated after the fact: an answer of a model, a note and a catalogue keep the
 *   language they were written in.
 */

export const LANGUAGES = ["de", "en"] as const;
export type Lang = (typeof LANGUAGES)[number];

/** Each language named in itself, so that it can be found whatever is set. */
export const LANGUAGE_NAMES: Readonly<Record<Lang, string>> = { de: "Deutsch", en: "English" };

export const isLang = (value: unknown): value is Lang => typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);

export type CoreTexts = typeof de;
const ALL: Readonly<Record<Lang, CoreTexts>> = { de, en };

let current: Lang = "de";

export function setLanguage(lang: Lang): void {
  current = lang;
}

export function language(): Lang {
  return current;
}

/** The texts of the language now set. Read them when needed, never once at module load. */
export const T = (): CoreTexts => ALL[current];

/** The texts of one language, for what is bound to a language other than the current one. */
export const textsIn = (lang: Lang): CoreTexts => ALL[lang];
