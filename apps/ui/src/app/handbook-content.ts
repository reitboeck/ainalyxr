import deExamples from "../../../../docs/de/technik/pruefbeispiele.md";
import enExamples from "../../../../docs/en/engineering/pruefbeispiele.md";
import { lessons } from "./point-help.js";
import de from "../../../../docs/de/handbuch.md";
import en from "../../../../docs/en/user-guide.md";
import type { Lang } from "./i18n/index.js";

/**
 * The handbook in each language, bundled at build time from the same Markdown files that
 * stand in the repository under docs/. Nothing is loaded at run time.
 */
export const HANDBOOK: Readonly<Record<Lang, string>> = { de, en };

export const LESSONS = { de: lessons(deExamples), en: lessons(enExamples) };
