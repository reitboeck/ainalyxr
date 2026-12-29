/** German texts of the area "notes". German is the source language: it decides which texts exist. */
export const notes = {
  /** Appends the clock to a date and time already formatted by Intl. */
  clock: (dateTime: string): string => `${dateTime} Uhr`,
  unknownDate: "unbekannt",
  dateLine: (at: string, changed: string | null): string => `${at}${changed !== null ? `, geändert ${changed}` : ""}`,

  hint: "Notizen gehen an kein Modell. Sie stehen im Bericht und im Export; was du hier notierst, kann mit dem PDF weitergegeben werden.",
  overview: {
    L1: "Was macht das Produkt?",
    L2: "Welche Funktionen hat es?",
    L3: "Woraus besteht es?",
    L4: "Wie ist es strukturiert?",
    L5: "Komponenten und ihre Aufgabe",
    L7: "Wie kommunizieren die Komponenten untereinander?",
    L8: "Womit kommunizieren sie nach draußen?",
  },
  line: (n: number): string => `Zeile ${n}`,
  lines: (first: number, last: number): string => `Zeilen ${first}–${last}`,

  /** Where a note stands. */
  atProject: "Zum Projekt",
  atFile: (path: string): string => `Zur Datei ${path}`,
  atLines: (path: string, lines: string): string => `${path}, ${lines}`,
  atOverview: (label: string): string => `Projektüberblick, ${label}`,
  atClassification: (question: string): string => `Prüfplan, ${question}`,
  atPoint: (id: string, title: string | null): string => `Prüfpunkt ${title ? title + " (" + id + ")" : id}`,

  fileGone: "Die Datei gibt es im Projekt nicht mehr.",
  fileChanged: "Zu einem früheren Stand der Datei geschrieben; sie hat sich seither geändert.",

  groups: { project: "Zum Projekt", overview: "Zum Projektüberblick", classification: "Zum Prüfplan", point: "Zu Prüfpunkten", file: "Zu Dateien" },

  /** The block of notes at a place. */
  tag: "Notiz",
  tagNew: "Neue Notiz",
  changeLabel: "Notiz ändern",
  save: "Speichern",
  cancel: "Abbrechen",
  wholeFile: "zur ganzen Datei",
  wholeFileNew: "Zur ganzen Datei",
  change: "ändern",
  delete: "löschen",
  confirmDelete: "Diese Notiz löschen? Das lässt sich nicht rückgängig machen.",
  doDelete: "Löschen",
  keep: "Nicht löschen",
  add: "Notiz hinzufügen",
  at: (where: string): string => `Zu ${where}`,
  here: "dieser Stelle",
};
