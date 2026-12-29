import type { Delivery, Worksheet } from "../../../../packages/core/src/practice.js";
import type { Lang } from "./i18n/index.js";
import { names as de } from "./i18n/de/names.js";
import { names as en } from "./i18n/en/names.js";
import { practiceText } from "./practice-texts.js";

// The attempt can be in a different language from the app. A release, a
// document and a test can share a reference without sharing its meaning.
type Titles = Record<string, [string, string]>;
const catalogue = { de, en };
export const releases = { K1:"R-17", K2:"R-23", K3:"R-31", X:"R-31" } as const;

const stages = {
  "K1": ["Die Kundenfrage prüfen", "Investigate the customer’s question"],
  "K2": ["Die Korrektur überprüfen", "Check the update"],
  "K3": ["Kundendienst und Technik antworten", "Reply to customer service and engineering"],
  "X": ["Freiwillige Gegenprobe mit einer neuen Prüfmappe", "Optional cross-check with a separate set of documents"],
} satisfies Record<Delivery, [string, string]>;

const documents = {
  "01": ["Erneute Auskunft der Suche", "Repeat search response"],
  "02": ["Direkte Kontrolle nach dem Löschlauf", "Direct check after cleanup"],
  "03": ["Kontrolle nach erneuter Verarbeitung", "Check after reprocessing"],
  "04": ["Test mit einer neuen Meldung", "Test with a new message"],
  "05": ["Test mit bereits wartenden Meldungen", "Test with queued messages"],
  "06": ["Gleichzeitige Verarbeitung in einem Prozess", "Concurrent processing in one process"],
  "07": ["Gleichzeitige Verarbeitung auf zwei Instanzen", "Concurrent processing on two instances"],
  "08": ["Verspätete Antwort beim regulären Eingang", "Delayed reply during regular intake"],
  "09": ["Nachtests zur Datenspeicherung", "Storage retests"],
  "10": ["Test zur Reihenfolge der Statusmeldungen", "Test of status message order"],
  "11": ["Abschließendes Testverzeichnis", "Final test register"],
  "b1": ["Betriebsauskunft zur ersten Version", "Deployment details for the initial version"],
  "b2": ["Betriebsauskunft zur Korrektur", "Deployment details for the update"],
  "b3": ["Betriebsauskunft zur dritten Lieferung", "Deployment details for the third release"],
  "c2": ["Gegenprüfung zur Verarbeitung der Korrektur", "Second opinion on processing after the update"],
  "c3": ["Gegenprüfung zur dritten Lieferung", "Second opinion on the third release"],
  "f0": ["Ursprüngliche Anlage", "Original annex"],
  "f1": ["Bestätigter Nachtrag zur Anlage", "Confirmed supplement to the annex"],
  "f2": ["Auskunft der Fachstelle zum Anzeigezeitraum", "Business owner’s clarification of the display period"],
  "g": ["Erster Vorschlag für einzelne Anforderungen", "First proposed list of requirements"],
  "g2": ["Zweiter Vorschlag für einzelne Anforderungen", "Second proposed list of requirements"],
  "l1": ["Projektüberblick zur ersten Version", "Overview of the initial version"],
  "l2": ["Projektüberblick zur Korrektur", "Overview of the update"],
  "l3": ["Projektüberblick zur dritten Lieferung", "Overview of the third release"],
  "p2": ["Einschätzung zur Korrektur", "Assessment of the update"],
  "p3": ["Einschätzung zur dritten Lieferung", "Assessment of the third release"],
  "v": ["Dateiauswahl vor dem Nachtrag", "File selection before the supplement"],
  "z": ["Einschätzung zur Betriebsanzeige", "Assessment of the status display"],
  "brief": ["Erste Anfrage des Kundendienstes", "Initial customer service enquiry"],
  "root": ["Projektvorgaben im Hauptordner", "Project requirements in the root folder"],
  "manual": ["Betriebshandbuch", "Operations manual"],
  "G1": ["Bericht zu den ersten beiden Tests", "Report on the first two tests"],
  "V": ["Daten und Schnittstellen", "Data and interfaces"],
  "P": ["Auftrag abschließen", "Complete an order"],
  "S": ["Kundensuche", "Customer search"],
  "L": ["Löschfrist und planmäßiger Lauf", "Deletion deadline and scheduled run"],
  "B": ["Statusmeldungen anzeigen", "Display status messages"],
  "J": ["Dienste verbinden", "Connect services"],
  "T": ["Quelltext der beiden ersten Tests", "Source of the first two tests"],
  "D1": ["Nachrichten verarbeiten · erste Version", "Process messages · initial version"],
  "L1": ["Daten löschen · erste Version", "Delete data · initial version"],
  "M1": ["Verarbeitung starten · erste Version", "Start processing · initial version"],
  "K2": ["Mitteilung zur Korrektur", "Update notice"],
  "D2": ["Nachrichten verarbeiten · Korrektur", "Process messages · update"],
  "L2": ["Daten löschen · Korrektur", "Delete data · update"],
  "M2": ["Verarbeitung starten · Korrektur", "Start processing · update"],
  "K3": ["Mitteilung zur dritten Lieferung", "Third release notice"],
  "D3": ["Nachrichten verarbeiten · dritte Lieferung", "Process messages · third release"],
  "L3": ["Daten löschen · dritte Lieferung", "Delete data · third release"],
  "M3": ["Verarbeitung starten · dritte Lieferung", "Start processing · third release"],
  "x": ["Unterlagen der unabhängigen Übergabe", "Separate handover documents"],
  "answerX": ["Auflösung zur unabhängigen Übergabe", "Worked answer for the separate handover"],
  "answer1": ["Auflösung zu Auftrag und Vorgaben", "Worked answer on the assignment and requirements"],
  "answer2": ["Auflösung zur ersten Prüfung", "Worked answer for the first review"],
  "answer3": ["Auflösung zur Korrektur", "Worked answer for the update"],
  "answer4": ["Auflösung zu den Datenwegen der dritten Lieferung", "Worked answer on data paths in the third release"],
  "answer5": ["Auflösung zur Betriebsanzeige", "Worked answer on the status display"],
} satisfies Titles;

const results = {
  "G1-H": ["Hauptablage nach dem Löschlauf", "Primary store after cleanup"],
  "G1-S": ["Kundensuche nach dem Löschlauf", "Customer search after cleanup"],
  "N1a": ["Direkte Kontrolle nach dem Löschlauf", "Direct check after cleanup"],
  "N1b": ["Kontrolle nach erneuter Verarbeitung", "Check after reprocessing"],
  "N2-Neu": ["Neu eingetroffene Meldung", "New message"],
  "N2-Alt": ["Bereits wartende Meldung", "Queued message"],
  "N2-Lokal": ["Gleichzeitige Verarbeitung in einem Prozess", "Concurrent processing in one process"],
  "N2-Parallel": ["Gleichzeitige Verarbeitung auf zwei Instanzen", "Concurrent processing on two instances"],
  "N2-E": ["Späte Antwort beim regulären Eingang", "Delayed reply during regular intake"],
  "N3-M": ["Übernahme vorhandener Daten beim Update", "Existing data during the update"],
  "N3-L": ["Löschlauf und dauerhafte Ablagen", "Scheduled cleanup and persistent stores"],
  "N3-W": ["Erneute Zustellung nach dem Lauf", "Redelivery after cleanup"],
  "N3-P": ["Vor dem Löschlauf begonnener Schreibvorgang", "Write started before cleanup"],
  "N3-E": ["Späte Antwort beim regulären Eingang", "Delayed reply during regular intake"],
  "N3-F": ["Späte Antwort bei freigegebener Wiederholung", "Delayed reply during an authorised retry"],
  "N3-Z": ["Fristgrenze und unbestätigte Aufträge", "Deadline and unconfirmed orders"],
  "N3-S": ["Suche und direkte Kontrolle im Vergleich", "Search compared with direct inspection"],
  "Z3": ["Reihenfolge der Statusmeldungen", "Order of status messages"],
} satisfies Titles;

const criteria = {
  G: ["Ersten Vorschlag als Ganzes prüfen", "Review the first proposal as a whole"],
  "R7 05": ["Wartende Arbeit beim Formatwechsel prüfen", "Check queued work during the format change"],
  "R7 06": ["Schreibzugriffe aller Instanzen prüfen", "Check writes across all instances"],
  "R7 07–08": ["Reihenfolge der Meldungen und Anzeige prüfen", "Check message order and the display"],
} satisfies Titles;

function title(map: Titles, lang: Lang, id: string) {
  return Object.hasOwn(map,id) ? map[id]![lang === "de" ? 0 : 1] : undefined;
}
function lookup(map: Record<string,string>, id: string) {
  return Object.hasOwn(map,id) ? map[id] : undefined;
}

export function assignment(lang: Lang, stage: Delivery) {
  return title(stages, lang, stage)!;
}

const refs: Record<string,string> = {
  "02":"N1a", "03":"N1b", "04":"N2-Neu", "05":"N2-Alt", "06":"N2-Lokal",
  "07":"N2-Parallel", "08":"N2-E", "09":"N3", "10":"Z3", x:"X",
  brief:"K1 · V0", root:"AGENTS.md", b1:"B1.1", b2:"B1.2", b3:"B1.3", f2:"F2",
  g:"G", g2:"G", v:"V · V0", p2:"P2", p3:"P3", c2:"P2", c3:"P3", z:"Z",
  l1:"L · K1", l2:"L · K2", l3:"L · K3",
};
// Some reports remain in later handovers. Their release always travels with them.
const versions: Record<string,Delivery> = {
  brief:"K1", G1:"K1", "01":"K1", "02":"K1", "03":"K1", b1:"K1",
  K2:"K2", b2:"K2", "04":"K2", "05":"K2", "06":"K2", "07":"K2", "08":"K2",
  K3:"K3", b3:"K3", "09":"K3", "10":"K3", x:"X",
};
export function documentRef(lang: Lang, id: string) {
  if (id === "f0" || id === "f1") return id.toUpperCase()+" · AGENTS."+lang+(id==="f1"?".md":"");
  if (id === "manual") return "docs/betrieb.md";
  if (["01","11"].includes(id)) return "";
  return lookup(refs,id) ?? id;
}
export function documentTitle(lang: Lang, id: string) {
  const name = title(documents,lang,id) ?? id;
  const stage = Object.hasOwn(versions,id) ? versions[id] : undefined;
  return stage ? name+" · "+releases[stage] : name;
}

export function practicePoint(lang: Lang, id: string, sheet: Worksheet) {
  if (/^GD-[1-9]\d*$/.test(id)) {
    const task = sheet.tasks[Number(id.slice(3))-1];
    return task ? task.question+" · "+task.ref+" ("+id+")" : id;
  }
  return title(criteria,lang,id) ?? lookup(catalogue[lang].points,id) ?? practiceText(lang,id);
}

export function practiceQuestion(lang: Lang, id: string) {
  return lookup(catalogue[lang].questions,id) ?? id;
}

export function practiceEffect(lang: Lang, id: string) {
  // The exercise has no environment editor or release decision.
  if (["S9","S10","S13"].includes(id)) return practiceText(lang,"effect"+id);
  return lookup(catalogue[lang].effects,id) ?? "";
}
export function testTitle(lang: Lang, test: string) {
  const name = title(results,lang,test);
  if (!name) return test;
  const version = test.startsWith("N2-") ? releases.K2 :
    test.startsWith("N3-") || test === "Z3" ? releases.K3 : releases.K1;
  return name+" · "+version;
}

export function evidenceLabel(lang: Lang, id: string) {
  if (Object.hasOwn(results,id)) return testTitle(lang,id);
  if (Object.hasOwn(documents,id)) return documentTitle(lang,id);
  return practiceText(lang,id);
}

export function enquiry(lang: Lang, id: string) {
  const key = /^b\d$/.test(id) ? "operations" : /^l\d$/.test(id) ? "picture" : /^c\d$/.test(id) ? "counterclaim" : id;
  return practiceText(lang,key);
}

// Before issue, only the question may be shown. An unavailable annex may
// first require requesting its original. Avoid announcing later documents.
export function prerequisites(lang: Lang, sheet: Worksheet, gaps: string[]) {
  const scope: string[] = [];
  const questions: string[] = [];
  for (const id of gaps) {
    if (id === "V0") return [practiceText(lang,id)];
    if (id==="g2" && sheet.issued.includes(id)) questions.push(practiceText(lang,"adoptionNeeded"));
    else if (sheet.issued.includes(id)) scope.push(documentTitle(lang,id));
    else questions.push(enquiry(lang,id==="f1" && !sheet.issued.includes("f0") ? "f0" : id));
  }
  if (scope.length) questions.unshift(practiceText(lang,"scope")+" · "+scope.join(", "));
  return questions;
}
