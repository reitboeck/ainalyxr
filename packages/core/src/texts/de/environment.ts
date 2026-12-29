/** German texts of the area "environment". German is the source language: it decides which texts exist. */

/** One thing in words, or a number of them: "eine Stelle" or "3 Stellen". */
const count = (n: number, one: string, many: string) => (n === 1 ? one : `${n} ${many}`);

export const environment = {
  /** How the root of a catalogue file is named where a reason says where it cannot be read. */
  root: "Katalog",
  unknownKind: (where: string, kinds: string) => `${where}: unbekannte Art. ainalyxr liest: ${kinds}.`,
  oneKey: (where: string, keys: string) => `${where}: Eine Regel hat genau einen der Schlüssel ${keys}.`,
  ways: (where: string) => `${where}.wege: Erwartet wird „hinaus“ oder „herein“.`,
  emptyList: (where: string) => `${where}.erlaubte_pakete: Die Liste ist leer.`,
  notJson: "Die Datei ist kein gültiges JSON.",
  coverage: (where: string, min: number) => `${where}: eine ganze Zahl von ${min} bis 100 erwartet. Ein Katalog kann das Ziel der Abdeckung nur anheben.`,
  form: (root: string) => `${root}.ainalyxr_katalog: Erwartet wird die Zahl 1 oder 2. Eine andere Form liest diese Fassung von ainalyxr nicht.`,
  notFixed: (where: string, id: string) => `${where}.punkt: „${id}“ ist kein Punkt des festen Katalogs.`,
  twice: (where: string, id: string) => `${where}: „${id}“ steht doppelt.`,
  zuForm: (where: string, id: string) => `${where}.id: „${id}“ hat nicht die Form EN und eine Zahl, etwa EN1.`,
  empty: "Der Katalog macht keinen Punkt zur Pflicht, bringt keinen eigenen mit und hat kein Bild der Umgebung.",

  /** What ainalyxr calls a hit of each kind, and what it says when there is none. */
  words: {
    Netz: { hit: "einen Netzzugriff", none: "Netz" },
    Programme: { hit: "den Start eines Programms", none: "gestartete Programme" },
    Eingang: { hit: "einen lauschenden Eingang", none: "einen lauschenden Eingang" },
    Schreiben: { hit: "das Schreiben von Daten", none: "das Schreiben von Daten" },
    Nebenläufig: { hit: "Nebenläufigkeit", none: "Threads, Prozesse oder asynchrone Aufgaben" },
  },
  where: (n: number, files: number) => `${count(n, "eine Stelle", "Stellen")} in ${count(files, "einer Datei", "Dateien")}${n > 3 ? ", verlinkt sind die ersten drei" : ""}`,

  rule: {
    textOnly: "nur Text",
    forbid: (kind: string) => `Regel: verboten ist „${kind}“`,
    show: (kind: string) => `Regel: Stellen der Art „${kind}“ zeigen`,
    out: "Regel: Verbindungen nur entlang der Wege, die das Bild vom Knoten des Projekts zeigt",
    in: "Regel: erreichbar nur als der Dienst, als der das Projekt im Bild eingesetzt ist",
    allow: (names: string, more: number) => `Regel: erlaubt sind die Pakete ${names}${more > 0 ? ` und ${more} weitere` : ""}`,
  },

  /** One point of an environment against what was read. Never a verdict. */
  compare: {
    noRule: "Kein Abgleich: Der Katalog nennt hier keine Regel, die ainalyxr auswerten kann. Du beurteilst den Punkt selbst.",
    noPicture: "Kein Abgleich: Der Katalog hat kein Bild der Umgebung.",
    unset: "Kein Abgleich: Das Projekt ist im Bild auf keinen Knoten gesetzt.",
    unsetLimit: "Wo das Projekt laufen soll, steht nicht im Code. Setz es im Bild.",
    inLook: "Code und Bild sagen Verschiedenes darüber, ob etwas hereinkommt. Was davon gilt, entscheidest du am Prüfpunkt.",
    inLimit: "Verglichen ist die Namensliste „lauschender Eingang“ mit der Position im Bild, nicht Port und Protokoll.",
    noneLimit: "Nichts gefunden heißt nicht eingehalten.",
    blind: (n: number) => ` Nicht verglichen, weil der Name kein Protokoll nennt: ${count(n, "eine Stelle", "Stellen")}.`,
    waysLimit: (rest: string) => `„Kein Weg“ heißt: im Bild nicht eingezeichnet. Das Ziel liest ainalyxr nur, wo die Adresse wörtlich im Code steht.${rest}`,
    target: (target: string) => ` an ${target}`,
    off: (rows: string) => `Vom Knoten des Projekts zeigt das Bild keinen direkten Weg für: ${rows}.`,
    offLook: "Im Code steht eine Verbindung, für die das Bild keinen direkten Weg zeigt. Ob das den Punkt verletzt, entscheidest du am Prüfpunkt.",
    blindOnly: "ainalyxr hat Netzzugriffe gelesen, kennt aber ihr Protokoll nicht. Verglichen ist nichts.",
    noneComparable: "Namensliste: kein Treffer für eine Verbindung, die sich vergleichen lässt.",
    covered: (n: number, loose: number) => `${count(n, "Die gelesene Verbindung passt", "gelesene Verbindungen passen")} auf einen Weg vom Knoten${loose > 0 ? `, ${loose} davon nur dem Protokoll nach` : ""}.`,
    read: (what: string, where: string) => `ainalyxr hat ${what} gelesen: ${where}.`,
    forbidLook: "Die Zielumgebung verbietet das, und im Code steht eine Stelle. Ob sie den Punkt verletzt, entscheidest du am Prüfpunkt.",
    forbidLimit: "Ein Treffer der Namensliste belegt die Zeile, nicht das Verhalten.",
    none: (what: string) => `Namensliste: kein Treffer für ${what}.`,
    forbidNoneLimit: "Nichts gefunden heißt nicht eingehalten. Der Punkt bleibt offen, bis du ihn beurteilst.",
    showLimit: "ainalyxr zeigt die Stellen. Ob sie zur Regel passen, lässt sich aus dem Namen nicht lesen.",
    showNoneLimit: "Nichts gefunden heißt nicht, dass es keine Stelle gibt.",
    unread: (files: string) => ` Nicht lesbar und nicht verglichen: ${files}.`,
    noPackageFile: "Keine Projektdatei gefunden, aus der ainalyxr Fremdpakete liest.",
    noPackageLimit: (unread: string) => `Nichts gelesen heißt nicht eingehalten.${unread}`,
    names: (names: string, more: number) => `${names}${more > 0 ? ` und ${more} weitere` : ""}`,
    compared: (unread: string) => `Verglichen ist der Name aus der Projektdatei ohne Groß- und Kleinschreibung, nicht die Version und nicht, was ein Paket nachlädt.${unread}`,
    offList: (names: string) => `Nicht auf der Liste: ${names}.`,
    offListLook: "Die Projektdatei nennt ein Paket, das der Katalog nicht freigibt. Ob das den Punkt verletzt, entscheidest du am Prüfpunkt.",
    noPackages: (files: string) => `Die Projektdatei nennt kein Fremdpaket (${files}).`,
    allListed: (names: string) => `Alle gelesenen Fremdpakete stehen auf der Liste (${names}).`,
  },

  /** What differs between the catalogue an answer rested on and the one that lies there now. */
  changes: {
    point: (text: string, must: boolean, rule: string) => `„${text}“, ${must ? "Pflicht" : "informiert"}, ${rule}`,
    version: (before: string, now: string) => `Fassung ${before} → ${now}.`,
    coverage: (before: number, now: number) => `Ziel der Abdeckung ${before} % → ${now} %.`,
    name: (before: string, now: string) => `Name geändert: „${before}“ → „${now}“.`,
    owner: (before: string, now: string) => `Verantwortlich geändert: „${before}“ → „${now}“.`,
    about: "Die Beschreibung der Umgebung ist geändert.",
    tightNew: (id: string) => `${id} wird neu zur Pflicht gemacht.`,
    tightWhy: (id: string) => `${id}: Die Begründung ist geändert.`,
    tightGone: (id: string) => `${id} wird nicht mehr zur Pflicht gemacht.`,
    ownNew: (id: string, line: string) => `${id} neu: ${line}.`,
    ownChanged: (id: string, was: string, is: string) => `${id} geändert: war ${was}; ist ${is}.`,
    ownGone: (id: string, text: string) => `${id} entfällt: „${text}“.`,
  },
};
