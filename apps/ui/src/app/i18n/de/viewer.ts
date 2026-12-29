/** German texts of the area "viewer". German is the source language: it decides which texts exist. */
export const viewer = {
  component: "Komponente",
  lines: (n: number): string => `${n} Zeilen`,
  /** The language of a file Monaco does not know. */
  text: "Text",
  noteHint: "Markier Zeilen im Code; die Notiz gilt für sie.",
  /** `lines` names the selected lines, as the notes put them. */
  noteAt: (lines: string): string => `Notiz zu ${lines}`,
  withComment: "Code mit KI-Kommentar",
  outline: "Nur Überblick",
  codeOnly: "Nur Code",
  noteFile: "Notiz zur ganzen Datei",
  failed: (error: string): string => `Der Betrachter ließ sich nicht laden: ${error}`,
  /** The start of a new note at lines. */
  noteStart: (lines: string): string => `Zu ${lines}`,
  contradiction: (from: string, to: string): string => `Widerspruch: ${from} → ${to}`,
  breakWho: (line: number): string => `Fakt · Import in Zeile ${line} · Schichten laut KI`,
  breakText: (from: string, to: string, path: string): string =>
    `Nach den Schichten des Projektüberblicks darf „${from}“ nicht „${to}“ benutzen; diese Zeile importiert ${path}. Kein Urteil: Falsch sein kann die Zuordnung oder der Import.`,
  sectionWho: (look: boolean, first: number, last: number): string => `${look ? "Hinsehen" : "Kommentar"} · KI · Zeilen ${first}–${last}`,
  note: "Notiz",
  noteWho: (lines: string, date: string): string => `Deine Notiz · ${lines} · ${date}`,
  /** The tooltip of a note's bar beside the line numbers. */
  noteBar: (lines: string): string => `Notiz zu ${lines}: Klick klappt sie auf oder zu`,
};
