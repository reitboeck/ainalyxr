/** German texts of the area "plan". German is the source language: it decides which texts exist. */
export const plan = {
  /** What the part of the files no part of the plan took holds; its name is a stored key and stays German (plan.ts). */
  restContent: "Dateien im Umfang, die der Plan keinem Teil zugeordnet hat.",
  invalid: (field: string): string => `Die Antwort der Sichtung enthält ungültige Angaben im Feld „${field}“ und wird vollständig verworfen.`,
  restNote: "vom Plan nicht zugeordnet",
  tooLarge: "zu groß für einen Aufruf, nach Pfad geteilt",
};
