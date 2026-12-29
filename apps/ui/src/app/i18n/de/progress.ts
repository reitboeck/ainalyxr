/** German texts of the area "progress". German is the source language: it decides which texts exist. */
export const progress = {
  // progress.ts
  /** Keyed by the keys of the answer forms; the keys themselves are never translated. */
  sections: {
    L1: "Was das Produkt macht", L2: "Funktionen", L3: "Woraus es besteht", L4: "Aufbau", L5: "Komponenten",
    L6: "Aufgaben der Komponenten", L7: "Verbindungen", L8: "Wirkungen nach außen", sicherheit: "Sicherheit der Antwort",
    projekt: "Projekt", bereiche: "Bereiche", endungen: "Endungen", teile: "Teile", hinweise: "Hinweise",
    datei: "Die Datei im Ganzen", abschnitte: "Kommentare", nicht_gesehen: "Nicht gesehen",
  },
  cancellingPrepare: "Wird abgebrochen. Was der Anbieter dafür gerade vorbereitet, wird noch aufgeräumt",
  cancelling: "Wird abgebrochen",
  running: "Läuft",
  /** Keyed by the phases the service reports. */
  phases: {
    vorbereiten: "Wird vorbereitet",
    wartet: (place: number): string => `Wartet, bis ein Platz frei ist; noch nichts gesendet${place > 0 ? ` (Platz ${place} in der Schlange)` : ""}`,
    uebergebenLive: "An den Agenten übergeben, wartet auf das Modell",
    uebergeben: "Übergeben. Dieser Anbieter meldet sich erst mit der fertigen Antwort",
    begonnen: "Das Modell arbeitet, noch kein Text",
    antwort: (section: string | null): string => `Die Antwort entsteht${section === null ? "" : `: ${section}`}`,
    pruefen: "Antwort vollständig, wird geprüft",
  },
  /** Numbers come formatted for the language; `n` decides the plural. */
  atLine: (line: string, lines: string): string => `bei Zeile ${line} von ${lines}`,
  filesNamed: (n: number, count: string, last: string | null): string =>
    `${n === 1 ? "eine Datei" : `${count} Dateien`} genannt${last === null ? "" : `, zuletzt ${last}`}`,
  chars: (count: string): string => `${count} Zeichen`,
  silence: (duration: string): string => `seit ${duration} keine Meldung vom Agenten`,
  // progress.component.ts
  elapsed: "vergangene Zeit",
  askCancel: "Abbrechen? Von diesem Aufruf wird nichts gespeichert.",
  yesCancel: "Ja, abbrechen",
  keepRunning: "Weiterlaufen lassen",
  cancel: "Abbrechen",
  cancelLabel: (label: string): string => `${label} abbrechen`,
  askCancelAll: (n: number): string => `Alle ${n} Analysen abbrechen? Von diesen Aufrufen wird nichts gespeichert.`,
  yesCancelAll: "Ja, alle abbrechen",
  cancelAll: (n: number): string => `Alle ${n} abbrechen`,
  // notices.ts
  /** Keyed by the job kinds; the kinds themselves are never translated. */
  jobs: {
    triage: (_target: string): string => "Sichtung",
    overview: (_target: string): string => "Projektüberblick des ganzen Projekts",
    part: (target: string): string => `Projektüberblick des Teils „${target}“`,
    synthesis: (target: string): string => { const m = /^#(\d+)\/(\d+)\/(\d+)$/.exec(target); return m ? `Zusammenfassung, Stufe ${m[1]}, Gruppe ${m[2]} von ${m[3]}` : "Zusammenfassung"; },
    explain: (target: string): string => `Kommentar zu ${target}`,
    check: (target: string): string => `Frage zu ${target.includes(",") ? "den Prüfpunkten" : "Prüfpunkt"} ${target}`,
    fix: (_target: string): string => "Arbeitsanweisungen zu Widersprüchen",
    sort: (_target: string): string => "Einordnung der Markdown-Dateien",
    split: (target: string): string => `Zerlegung der Vorgabe${target ? ` (${target})` : ""}`,
    /** The target is the place asked at: "kommentar|path|part|index" or "befund|id" (decision 91). */
    challenge: (target: string) => "Gegenprüfung " + target,
    followup: (target: string): string => { const m = /^kommentar\|(.*)\|[^|]*\|[^|]*$/.exec(target); return m ? `Rückfrage zum Kommentar zu ${m[1]}` : "Rückfrage zu einem Befund"; },
  },
  from: (root: string): string => ` (aus ${root})`,
  /** `at` comes formatted for the language. */
  failure: (label: string, at: string, error: string | null): string => `${label}, gestartet um ${at} Uhr: ${error ?? "Der Aufruf ist gescheitert."}`,
  cancelledSent: (labels: string): string =>
    `Abgebrochen: ${labels}. Davon wird nichts gespeichert; ein früheres Ergebnis bleibt. Was bis dahin verbraucht wurde, bleibt verbraucht; wie viel das ist und ob der Anbieter sofort aufhört, weiß ainalyxr nicht.`,
  cancelledUnsent: (labels: string): string => `Abgebrochen, bevor etwas gesendet wurde: ${labels}.`,
  // tools.ts
  toolOut: "ausgenommen",
  toolOutBy: (dir: string): string => `ausgenommen mit ${dir}`,
  toolNoneScoped: "nicht ausgenommen, aber keine Datei davon im Umfang",
  toolScoped: (scoped: number, files: number): string => `im Umfang: ${scoped} von ${files} Dateien`,
  and: "und",
  toolsLimit: (names: string): string => `Gesucht wird nur nach ${names}, an festen Merkmalen und ohne KI.`,
  toolsNone: (limit: string): string => `Kein Analysewerkzeug erkannt. ${limit} Das heißt nicht, dass keines im Verzeichnis liegt.`,
  toolsFound: (limit: string): string =>
    `Ein Werkzeug ist nicht das Produkt und deshalb vorab ausgenommen; mit dem Haken nimmst du es herein. ${limit} ` +
    "Ergebnisse einer Analyse, dekompilierten Code und die nachgebaute Software erkennt ainalyxr nicht: Die nimmst du oben bei den Ordnern aus.",
  toolsAllOut: (total: number): string => (total === 1 ? "Es ist ausgenommen" : "Alle sind ausgenommen"),
  toolsNoneOut: "Keines ist ausgenommen",
  toolsSomeOut: (out: number, notOut: number): string => {
    const count = (n: number) => (n === 1 ? "eines" : String(n));
    return `Davon ${out === 1 ? "ist" : "sind"} ${count(out)} ausgenommen, ${count(notOut)} nicht`;
  },
  toolsLine: (total: number, state: string): string => `Analysewerkzeuge erkannt: ${total}. ${state}; siehe „Umfang“.`,
};
