/** German texts of the area "notes". German is the source language: it decides which texts exist. */
export const notes = {
  /** The overview's questions as the app shows them: L5 and L6 stand in one section. */
  overview: {
    L1: "L1 Was macht das Produkt?",
    L2: "L2 Welche Funktionen hat es?",
    L3: "L3 Woraus besteht es?",
    L4: "L4 Wie ist es strukturiert?",
    L5: "L5 · L6 Komponenten und ihre Aufgabe",
    L7: "L7 Wie kommunizieren die Komponenten untereinander?",
    L8: "L8 Womit kommunizieren sie nach draußen?",
  },
  /** Why a note or the file of the notes is refused. */
  noText: "Die Notiz hat keinen Text.",
  empty: "Eine leere Notiz wird nicht gespeichert.",
  tooLong: (max: number) => `Die Notiz ist länger als ${max} Zeichen.`,
  badFilePlace: (where: string) => `${where}: Die Stelle in einer Datei ist nicht lesbar.`,
  unknownPlace: (where: string) => `${where}: unbekannte Stelle.`,
  badForm: "Die Datei der Notizen hat keine bekannte Form.",
  where: (n: number) => `Notiz ${n}`,
  notANote: (where: string) => `${where}: keine Notiz.`,
  badId: (where: string) => `${where}: Kennung fehlt oder kommt doppelt vor.`,
  noDate: (where: string) => `${where}: Datum fehlt.`,
  badChanged: (where: string) => `${where}: Datum der Änderung ist nicht lesbar.`,
  inner: (where: string, reason: string) => `${where}: ${reason}`,
  notAsWritten: (where: string) => `${where}: Der Text ist nicht so gespeichert, wie ainalyxr ihn schreibt.`,
  tooMany: (max: number) => `Mehr als ${max} Notizen nimmt ainalyxr zu einem Projekt nicht an.`,
  noFile: (path: string) => `Diese Datei gibt es im Projekt nicht: ${path}`,
  fewLines: (lines: number) => `Die Datei hat nur ${lines} Zeilen.`,
  gone: "Diese Notiz gibt es nicht mehr.",
};
