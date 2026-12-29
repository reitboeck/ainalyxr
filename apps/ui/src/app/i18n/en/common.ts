/** English texts used across the interface; the type makes every German text required here. */
import type { common as de } from "../de/common.js";

export const common: typeof de = {
  locale: "en-GB",
  language: "Language",
  languageTitle: "Language of the interface, the report, the prompts and the answers. Stored answers, notes and catalogues keep their language.",
  scheme: "Colour",
  schemeTitle: "Colour scheme of the interface and the viewer. The report as PDF stays light. The colours of AI statement, fact, note, warning and target environment stay distinguishable.",
  schemes: { tuerkis: "Turquoise", blau: "Blue", violett: "Violet", petrol: "Petrol", klassisch: "Classic" },
  modes: { hell: "light", dunkel: "dark", system: "as the system" },
  modeTitle: "Light, dark, or as the system is set at the moment.",
  tokens: (n: number): string =>
    n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} million` : n < 500 ? "under 1,000" : `${Math.round(n / 1000).toLocaleString("en-GB")},000`,
  restPart: "Remaining files",
  langNames: { de: "German", en: "English" },
  answerIn: (name: string): string => `answer in ${name}, not translated`,
  serviceStatus: (status: number): string => `The service answers with ${status}.`,
  rootDir: "(root)",
  rootFiles: "the files directly in the root directory",
  noFolders: "no folders",
};
