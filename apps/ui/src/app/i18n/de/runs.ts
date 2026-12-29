/** Deutsche Texte zum Lauf und seiner Grenze (Entscheidung 89). */
const n = (x: number): string => x.toLocaleString("de-DE");
const tok = (x: number): string => (x >= 1_000_000 ? `${(x / 1_000_000).toLocaleString("de-DE", { maximumFractionDigits: 1 })} Mio.` : x >= 1000 ? `${Math.round(x / 1000).toLocaleString("de-DE")}k` : n(x));

export const runs = {
  // The question before a call
  limitLabel: "Grenze für diesen Lauf (Tokens)",
  limitPlaceholder: "leer: keine Grenze",
  limitNote: "Ein Lauf ist alles, was diese Bestätigung startet. Vor jedem Aufruf rechnet ainalyxr Verbrauchtes, Laufendes und die Schätzung dieses Aufrufs zusammen; läge das über der Grenze, geht er nicht hinaus, und der Lauf hält an. Was gesendet ist, läuft zu Ende. Die Grenze ersetzt diese Frage nicht.",
  limitBad: "Bitte eine ganze Zahl von Tokens eingeben, oder das Feld leer lassen.",
  limitTooSmall: (first: number): string => `Die Grenze liegt unter der Schätzung des ersten Aufrufs (${tok(first)}); es würde nichts gesendet.`,
  limitReach: (go: number, of: number): string => (go >= of
    ? `Nach der Schätzung passen alle ${n(of)} Aufrufe unter die Grenze.`
    : `Nach der Schätzung gehen ${n(go)} von ${n(of)} Aufrufen hinaus, dann hält der Lauf an. Der echte Verbrauch kann davon abweichen.`),
  limitNone: (of: number): string => `Ohne Grenze gehen alle ${n(of)} Aufrufe hinaus.`,
  resumeTitle: "Lauf fortsetzen",
  resumeNote: "Fortgesetzt wird mit demselben Modell wie beim Lauf; ein anderes ginge nur mit einem neuen Lauf.",

  // The settings
  settingLabel: "Grenze je Lauf",
  settingNote: "Damit ist das Feld in der Frage vor mehreren Aufrufen vorbelegt. Leer: keine Grenze. Du kannst es in jeder Frage ändern.",
  settingSaved: "Gespeichert.",

  // The start page
  heldTitle: "Angehaltene Läufe",
  unreadable: "Die Datei der angehaltenen Läufe (laeufe.json) lässt sich nicht lesen. Ein neuer Lauf ersetzt sie; was sie enthielt, ist nicht bekannt.",
  heldPart: "Projektüberblicke der Teile",
  heldSynthesis: "Zusammenfassung in Stufen",
  heldCheck: (points: string): string => `Prüfpunkte ${points} in Gruppen`,
  restGroups: (names: string): string => `Noch ohne gespeicherte Antwort: ${names}.`,
  noRestGroups: "Jede Gruppe dieses Laufs hat eine gespeicherte Antwort.",
  heldLine: (what: string, at: string, limit: number, done: number, of: number): string =>
    `${what}: angehalten am ${at} an der Grenze von ${tok(limit)} Tokens; ${n(done)} von ${n(of)} Aufrufen gespeichert.`,
  spent: (reported: number, estimated: number): string =>
    `Verbraucht: ${tok(reported)} Tokens, wie die Anbieter sie gemeldet haben${estimated > 0 ? `, dazu ${tok(estimated)} geschätzt für Aufrufe ohne Meldung` : ""}.`,
  stopped: (names: string): string => `Nicht gesendet: ${names}.`,
  rest: (names: string): string => `Noch ohne aktuellen Projektüberblick: ${names}.`,
  noRest: "Jeder Teil dieses Laufs hat inzwischen einen aktuellen Projektüberblick.",
  changed: (what: string): string => `Fortsetzen geht nicht, seit dem Lauf hat sich geändert: ${what}. Starte neu.`,
  unverified: "Der frühere Lauf enthält keinen Nachweis zum Versandmaterial. Bitte starte ihn neu.",
  changes: { stand: "der Stand der Dateien oder der Umfang", modell: "das Modell", prompt: "der Prompt", material: "die Zuordnung, der Prüfmaßstab oder das mitgesendete Material", unbelegt: "die Nachweisbarkeit der ursprünglichen Anfrage" },
  synthesisAnew: "Eine Zusammenfassung in Stufen wird nicht fortgesetzt, sondern neu gestartet; ihre Zusammenfassungen der Gruppen sind kein Ergebnis.",
  model: (label: string): string => `Modell: ${label}.`,
  resume: "Fortsetzen …",
  dismiss: "Verwerfen",
  dismissTitle: "Den angehaltenen Lauf aus der Liste nehmen. Was er gespeichert hat, bleibt.",

  // Notices and the list of calls
  stoppedNotice: (labels: string): string => `Grenze des Laufs erreicht. Nicht gesendet: ${labels}. Der Lauf steht im Reiter „Prüfumfang“ unter „Angehaltene Läufe“.`,
  ended: "an der Grenze des Laufs angehalten, nichts gesendet",
};
