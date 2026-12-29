/** German texts of the area "held". German is the source language: it decides which texts exist. */
export const held = {
  /** Keyed by the pattern names the service reports; the names themselves are never translated. */
  patterns: {
    "private key block": "privater Schlüssel",
    "sk- key": "Schlüssel, der mit sk- beginnt",
    "GitHub token": "Token von GitHub",
    "AWS access key": "Zugangsschlüssel von AWS",
    "Slack token": "Token von Slack",
    "JWT": "Möglicher Zugangsnachweis (JWT)",
    "assigned secret": "zugewiesenes Passwort oder Geheimnis",
  },
  title: (hits: number, labels: string): string =>
    `Nicht gesendet: ${hits === 1 ? "ein mögliches Geheimnis" : `${hits} mögliche Geheimnisse`}. Betroffen: ${labels}.`,
  sent: (labels: string, calls: number, to: string): string =>
    `${labels}: Gesendet wird, was vorher in der Frage stand, dabei auch diese Stellen im Klartext, in ${calls === 1 ? "einem Aufruf" : `${calls} Aufrufen`} an ${to}.`,
  place: (file: string, line: number, pattern: string): string => `${file}, Zeile ${line}: ${pattern}`,
  patternsOnly: "ainalyxr kennt nur feste Muster. Ob es echte Geheimnisse sind, beurteilst du; es kann weitere geben, die keinem Muster entsprechen.",
  answerStored: "Die Antwort kann solche Stellen wörtlich enthalten. Sie wird unverschlüsselt auf diesem Rechner gespeichert. Im Ergebnis steht, dass trotz der Treffer gesendet wurde.",
  onlyThis: (calls: number): string =>
    `Die Freigabe gilt nur für ${calls === 1 ? "diesen Aufruf" : "diese Aufrufe"}, diese Stellen und diesen Empfänger. Beim nächsten Mal hält ainalyxr wieder an.`,
  /** The token counts come formatted. */
  estimate: (input: string, output: string): string => `Geschätzter Verbrauch: ${input} Token Eingabe, ${output} Token Ausgabe.`,
  more: (n: number): string => `${n} weitere zeigen`,
  sendAnyway: "Versand trotz möglicher Geheimnisse prüfen …",
  close: "Schließen",
};
