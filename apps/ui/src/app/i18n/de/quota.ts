/** German texts of the area "quota". German is the source language: it decides which texts exist. */
export const quota = {
  /** Keyed by the window ids the client reports; the ids themselves are never translated. */
  windows: { five_hour: "5 Stunden", seven_day: "Woche", seven_day_opus: "Woche, nur Opus", seven_day_sonnet: "Woche, nur Sonnet", overage: "zusätzliche Nutzung" },
  /** `time` and `date` come formatted for the language. */
  today: (time: string): string => `${time} Uhr`,
  otherDay: (date: string, time: string): string => `${date}, ${time} Uhr`,
  windowOver: (label: string): string => `${label}: seither zurückgesetzt`,
  windowNotNamed: (label: string): string => `${label}: Anteil nicht genannt`,
  windowLeft: (label: string, left: number): string => `${label}: noch ${left} %`,
  shortUnknown: "Kontingent: unbekannt",
  /** The status bar cell; when the client said so stands in its title (decision 79). */
  short: (windows: string): string => `Kontingent: ${windows}`,
  shortTitle: (windows: string, at: string): string => `Kontingent: ${windows} (Stand ${at})`,
  rejected: "Der letzte Aufruf wurde abgelehnt, weil das Kontingent erreicht war.",
  warning: "Der Client hat zuletzt gewarnt, dass das Kontingent knapp wird.",
  overage: "Der Client hat zuletzt Nutzung über das Kontingent hinaus gemeldet; sie kann gesondert abgerechnet werden.",
  low: (label: string, left: number, resets: string | null): string =>
    `${label}: ${left === 0 ? "nichts mehr übrig" : `nur noch ${left} % übrig`}${resets ? `, neu ab ${resets}` : ""}.`,
  lineNotYetCodex: "Restkontingent: noch nicht bekannt. ainalyxr fragt Codex bei „Neu suchen“ und nach jedem Codex-Aufruf.",
  lineNotYet: "Restkontingent: noch nicht bekannt. Claude nennt es erst mit einem Aufruf.",
  lineSilent: (at: string): string => `Restkontingent: unbekannt. Der letzte Aufruf (${at}) hat dazu nichts gemeldet, zum Beispiel weil er über einen API-Schlüssel lief.`,
  lineNoWindow: (at: string): string => `Restkontingent: unbekannt. Der Client hat zuletzt (${at}) kein Fenster genannt.`,
  lineResets: (at: string): string => ` (neu ab ${at})`,
  line: (at: string, windows: string): string =>
    `Restkontingent laut Client, Stand ${at}: ${windows}. Wie viel dieser Aufruf davon braucht, lässt sich aus Token nicht errechnen.`,
  // quota.component.ts
  title: "Kontingent bei Claude",
  notYet: "Noch nicht bekannt. Claude nennt es erst mit einem Aufruf; ohne Aufruf lässt es sich nicht abfragen.",
  silent: (at: string): string => `Unbekannt. Der letzte Aufruf (${at}) hat dazu nichts gemeldet. So ist es bei einem API-Schlüssel.`,
  titleCodex: "Kontingent bei Codex",
  notYetCodex: "Noch nicht bekannt. ainalyxr fragt Codex bei „Neu suchen“ und nach jedem Codex-Aufruf, ohne Modellaufruf.",
  noteCodex: (at: string): string =>
    `Angabe von Codex über dessen App-Server, abgefragt ${at}, ohne Modellaufruf und ohne Projektinhalt. Andere Nutzung desselben Kontos seither fehlt. Codex nennt Fenster nur nach ihrer Länge; welche Grenzen es sonst gibt, sagt es nicht.`,
  overSince: "seit der Meldung zurückgesetzt, neuer Stand unbekannt",
  notNamed: "Anteil nennt diese Version des Clients nicht",
  left: (left: number): string => `noch ${left} %`,
  resets: (at: string): string => `neu ab ${at}`,
  noWindow: "Der Client hat kein Fenster genannt.",
  note: (at: string): string =>
    `Angabe des Clients, Stand ${at}, vom Beginn der letzten Antwort; was diese Antwort verbraucht hat, kann fehlen. Andere Nutzung desselben Kontos seither fehlt ebenfalls. Nach dem Wechsel des Kontos gilt der Wert erst wieder ab dem nächsten Aufruf. Weitere Grenzen, die der Client nicht nennt, sind möglich.`,
};
