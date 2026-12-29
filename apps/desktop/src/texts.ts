/**
 * The texts of the desktop shell's main process: menu, dialogs and errors. German is the
 * source language; every further language is typed by it, so that none is missing or extra.
 *
 * The main process does not run the core, so it keeps the language itself: it asks the service
 * host for ainalyxr's settings when it starts and takes the language over when the user switches.
 * Anything unknown is German. Read the texts when needed (`D()`), never once at module load.
 */

export const de = {
  notRunning: "Der Dienst der App ist beendet. Bitte das Projekt neu öffnen.",
  refused: "Unzulässiger Aufruf.",
  notFound: "Nicht gefunden.",
  notSaved: (message: string): string => `Nicht gesichert: ${message}`,
  noPdf: (message: string): string => `Der Bericht ließ sich nicht als PDF erzeugen: ${message}`,
  dialogs: {
    open: { title: "Projekt öffnen", button: "Öffnen" },
    exportProject: { title: "Projekt exportieren", button: "Sichern", filter: "ZIP-Archiv" },
    report: { title: "Bericht sichern", button: "Sichern", filter: "PDF" },
  },
  /** The name a report is offered under; a file name, so plain lower case. */
  reportFile: { report: "bericht", project: "projekt" },
  /** Fixed text of the PDF footer. It goes into HTML the print engine renders, so it holds nothing of a project. */
  pdf: { report: "Prüfbericht, Zwischenstand ohne Urteil", page: "Seite", of: "von" },
  menu: {
    file: "Ablage",
    recent: "Zuletzt geöffnet …",
    settings: "Einstellungen …",
    edit: "Bearbeiten",
    cut: "Ausschneiden",
    copy: "Kopieren",
    paste: "Einfügen",
    selectAll: "Alles auswählen",
    view: "Ansicht",
    resetZoom: "Originalgröße",
    zoomIn: "Größer",
    zoomOut: "Kleiner",
    fullScreen: "Vollbild",
    /** The windows of the page, named as on its stripes and tabs. */
    windows: {
      files: "Dateien", scope: "Umfang", outline: "Gliederung",
      about: "Zur Datei", map: "Projektüberblick", follow: "Folgen",
      jobs: "Analysen", msgs: "Meldungen", breaks: "Widersprüche",
    },
    window: "Fenster",
    minimize: "Im Dock ablegen",
    close: "Schließen",
    help: "Hilfe",
    handbook: "Handbuch",
    about: "Über ainalyxr",
  },
  quit: {
    draft: "Ungespeicherte Eingaben beim Beenden verwerfen?", returnToDraft: "Zurück", discard: "Verwerfen und beenden",
    keep: "Weiterlaufen lassen",
    end: "Beenden",
    running: (running: number): string => (running === 1 ? "Eine Analyse läuft noch." : `${running} Analysen laufen noch.`),
    detail: "Wird ainalyxr jetzt beendet, gehen sie verloren. Was sie bis dahin verbraucht haben, bleibt verbraucht.",
  },
};

export const en: typeof de = {
  notRunning: "The app's service has ended. Please open the project again.",
  refused: "Call not allowed.",
  notFound: "Not found.",
  notSaved: (message) => `Not saved: ${message}`,
  noPdf: (message) => `The report could not be made as a PDF: ${message}`,
  dialogs: {
    open: { title: "Open project", button: "Open" },
    exportProject: { title: "Export project", button: "Save", filter: "ZIP archive" },
    report: { title: "Save report", button: "Save", filter: "PDF" },
  },
  reportFile: { report: "report", project: "project" },
  pdf: { report: "Review report, interim state without verdict", page: "Page", of: "of" },
  menu: {
    file: "File",
    recent: "Recently opened …",
    settings: "Settings …",
    edit: "Edit",
    cut: "Cut",
    copy: "Copy",
    paste: "Paste",
    selectAll: "Select all",
    view: "View",
    resetZoom: "Actual size",
    zoomIn: "Larger",
    zoomOut: "Smaller",
    fullScreen: "Full screen",
    windows: {
      files: "Files", scope: "Scope", outline: "Outline",
      about: "About the file", map: "Project overview", follow: "Consequences",
      jobs: "Analyses", msgs: "Messages", breaks: "Contradictions",
    },
    window: "Window",
    minimize: "Minimise",
    close: "Close",
    help: "Help",
    handbook: "Handbook",
    about: "About ainalyxr",
  },
  quit: {
    draft: "Discard unsaved entries on quit?", returnToDraft: "Go back", discard: "Discard and quit",
    keep: "Keep running",
    end: "Quit",
    running: (running) => (running === 1 ? "An analysis is still running." : `${running} analyses are still running.`),
    detail: "If ainalyxr quits now, they are lost. What they have consumed until then stays consumed.",
  },
};

export type DesktopLang = "de" | "en";
const ALL: Readonly<Record<DesktopLang, typeof de>> = { de, en };
let current: DesktopLang = "de";

/** Takes a language the service named; anything else, a missing answer included, is German. */
export function setDesktopLanguage(lang: unknown): DesktopLang {
  current = lang === "en" ? "en" : "de";
  return current;
}

export const D = (): typeof de => ALL[current];
