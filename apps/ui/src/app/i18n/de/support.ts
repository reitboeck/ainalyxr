export const support = {
  title: "Angaben und Klärungen", current: "Offene Sachfragen im Arbeitsstand", past: "Offene Sachfragen beim gewählten Abschluss",
  history: "Damals offene Sachfragen", hidden: "Kein freigegebener Kurztext", decisive: "entscheidend", info: "informierend",
  target: { point: "Prüfpunkt", classification: "Prüfplan", frame: "Einsatz und Risiken" },
  status: { confirm: "Erneut bestätigen", open: "offen", partial: "teilweise geklärt", stale: "erneut prüfen", unchecked: "ungeprüft",
    resolved: "geklärt", downgraded: "herabgestuft" },
  count: (a: number, q: number, o: number, t: number, d: number) =>
    `Projektangaben ${a} · Sachfragen ${q}, davon offen ${o} · Betroffene Ziele ${t}, davon entscheidend ${d}`,
  other: (r: number, t: number, e: number) => `Aktive Weitergaberegeln ${r} · Testberichte ${t} · Einzelergebnisse ${e}`,
  hint: "Die vollständigen Texte sind lokal sichtbar und im ausdrücklich erstellten Projekt-ZIP enthalten.",
  show: "Lokalen Verlauf laden", hide: "Verlauf schließen", loading: "Lade Klärungen …", withdrawn: "Freigabe zurückgenommen",
  kind: { confirmation: "Bestätigung", statement: "Angabe", question: "Sachfrage", clarification: "Klärung", release: "Kurztext", restriction: "Weitergabe",
    test: "Testbericht", result: "Testergebnis" },
  certainty: { known: "bekannt", assumed: "vermutet" }, state: { unknown: "ungeklärt", denied: "verneint", lifted: "aufgehoben" },
  all: "alle", outcome: { withdrawn: "zurückgenommen", passed: "bestanden", failed: "fehlgeschlagen", gap: "Lücke", contradiction: "Widerspruch" },
  sufficient: "Als Nachweis für diesen Bereich bestätigt", insufficient: "Für diesen Bereich nicht als Nachweis bestätigt", reason: "Begründung", source: "Quelle", expected: "Erwarteter Nachweis",
  expertise: "Zuständig", occasion: "Anlass", basis: "Grundlage", proof: "Nachweis",
};
