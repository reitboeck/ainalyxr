/** German texts used across the interface. German is the source language: it decides which texts exist. */
export const common = {
  /** For dates and numbers through Intl. */
  locale: "de-DE",
  language: "Sprache",
  languageTitle: "Sprache von Oberfläche, Bericht, Prompts und Antworten. Gespeicherte Antworten, Notizen und Kataloge bleiben in ihrer Sprache.",
  scheme: "Farbe",
  schemeTitle: "Farbschema der Oberfläche und des Betrachters. Der Bericht als PDF bleibt hell. Die Farben für KI-Aussage, Fakt, Notiz, Hinweis und Zielumgebung bleiben unterscheidbar.",
  /** Keyed by the stored ids, which stay German in every language. */
  schemes: { tuerkis: "Türkis", blau: "Blau", violett: "Violett", petrol: "Petrol", klassisch: "Klassisch" },
  modes: { hell: "hell", dunkel: "dunkel", system: "wie das System" },
  modeTitle: "Hell, dunkel oder wie das System gerade eingestellt ist.",
  /** A number of tokens: millions with one decimal, else thousands. */
  tokens: (n: number): string =>
    n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(".", ",")} Mio.` : n < 500 ? "unter 1.000" : `${Math.round(n / 1000).toLocaleString("de-DE")}.000`,
  /** The part ainalyxr adds for files the plan left out; its stored name stays German. */
  restPart: "Übrige Dateien",
  /** An answer in another language than the one set; it is not translated. */
  /** The languages named in this one, for what is said about an answer in another. */
  langNames: { de: "Deutsch", en: "Englisch" },
  answerIn: (name: string): string => `Antwort auf ${name}, nicht übersetzt`,
  serviceStatus: (status: number): string => `Der Dienst antwortet mit ${status}.`,
  /** How the folder of the files directly in the root is shown; the service's marker for it is never translated. */
  rootDir: "(Wurzel)",
  rootFiles: "die Dateien direkt im Wurzelverzeichnis",
  noFolders: "keine Ordner",
};
