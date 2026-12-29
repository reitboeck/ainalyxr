import { language, type Lang } from "@ainalyxr/core";
import { de } from "./de.js";
import { en } from "./en.js";

/**
 * The service's own texts in the language the core is set to. Read them when needed, never
 * once at module load: the user can switch the language while the service runs. Only what is
 * shown or sent goes through here; stored and compared values stay in the code.
 */
export type ServiceTexts = typeof de;

const ALL: Readonly<Record<Lang, ServiceTexts>> = { de, en };

export const S = (): ServiceTexts => ALL[language()];
