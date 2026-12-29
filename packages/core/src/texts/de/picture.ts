/** German texts of the area "picture". German is the source language: it decides which texts exist. */

/** A number and a word: "1 Zone", "3 Zonen". */
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const picture = {
  /** How a picture from the app is named where a reason says where it cannot be read. */
  root: "Bild",
  notIdent: (where: string, id: string) => `${where}: „${id}“ ist keine Kennung. Erlaubt sind Kleinbuchstaben, Ziffern und Bindestrich, höchstens 40 Zeichen.`,
  twice: (where: string, value: string) => `${where}: „${value}“ steht doppelt.`,
  notZone: (where: string, zone: string) => `${where}: „${zone}“ ist keine Zone dieses Bildes.`,
  serviceTwice: (where: string, id: string) => `${where}: „${id}“ steht doppelt. Die Kennung eines Dienstes gilt im ganzen Bild.`,
  port: (where: string) => `${where}: Erwartet wird eine ganze Zahl von 1 bis 65535.`,
  notNode: (where: string, id: string) => `${where}: „${id}“ ist kein Knoten dieses Bildes.`,
  notService: (where: string, id: string) => `${where}: „${id}“ ist kein Dienst dieses Bildes. Ein Weg führt zu einem Dienst.`,
  ownNode: (where: string) => `${where}: Der Weg führt zu einem Dienst des eigenen Knotens.`,
  wayTwice: (where: string, from: string, to: string) => `${where}: Der Weg von „${from}“ nach „${to}“ steht doppelt.`,
  noForm: "Das Bild hat keine bekannte Form.",
  unknownService: (id: string) => `Unbekannter Dienst: ${id}`,

  lost: "Die gesetzte Position gibt es im Bild nicht mehr. Setz das Projekt neu.",
  or: " oder ",
  noProtocol: "Protokoll nicht gelesen",
  local: "Das Ziel ist der eigene Rechner. Dafür braucht es im Bild keinen Weg.",
  unknown: "Nicht verglichen: ainalyxr kennt zu diesem Namen kein Protokoll und liest kein Ziel.",
  unset: "Nicht verglichen: Das Projekt ist im Bild auf keinen Knoten gesetzt.",
  fit: (names: string) => `Weg eingezeichnet zu ${names}. Die Adresse im Code steht im Bild an diesem Knoten.`,
  proto: (names: string) => `Dem Protokoll nach passt der Weg zu ${names}. Wohin der Code wirklich geht, ist nicht gelesen.`,
  and: " und ",
  via: (chain: string, target: string) => `Kein direkter Weg. Über ${chain} führt einer zu ${target}. Ob der Code den Zwischenknoten benutzt und ob dieser weiterreicht, sagt weder das Bild noch der Code.`,
  noneFromNode: (at: string) => `Kein Weg vom Knoten. Den Dienst gibt es im Bild bei ${at}.`,
  noneNamed: (protocol: string, target: string) => `Kein Weg. Im Bild trägt kein Knoten mit ${protocol} den Namen ${target}.`,
  noneOffered: (protocol: string) => `Kein Weg. Im Bild bietet kein Knoten ${protocol} an.`,

  inbound: {
    unsetTitle: "nicht verglichen",
    unsetText: "Das Projekt ist im Bild auf keinen Knoten gesetzt.",
    noWayTitle: "kein Weg hin",
    noWayText: "Nach der Namensliste nimmt das Projekt Verbindungen an, ist hier aber nicht als Dienst eingesetzt. Im Bild führt kein Weg zu ihm.",
    noneTitle: "nicht als Dienst eingesetzt",
    noneText: "Namensliste: kein Treffer für einen lauschenden Eingang. Das heißt nicht, dass nichts hereinkommt.",
    nobody: "niemandem",
    via: (node: string, relay: string) => `${node} über ${relay}`,
    reach: (direct: string, far: string | null) =>
      `Unmittelbar erreichbar von: ${direct}.${far !== null ? ` Mittelbar: ${far}. Ob ein Zwischenknoten weiterreicht, sagt das Bild nicht.` : ""}`,
    setTitle: (name: string) => `eingesetzt als ${name}`,
    okText: (service: string) => `Im Bild ist das Projekt der Dienst ${service}. Port und Protokoll im Code sind nicht verglichen.`,
    lookText: (service: string) => `Im Bild ist das Projekt der Dienst ${service}, aber die Namensliste hat nichts gefunden, das Verbindungen annimmt.`,
  },
  out: {
    nothing: "nichts gelesen, das sich vergleichen lässt",
    fit: (n: number) => `${count(n, "gelesene Verbindung passt", "gelesene Verbindungen passen")} auf einen Weg`,
    noWay: (n: number) => `${count(n, "Verbindung", "Verbindungen")} ohne Weg`,
    through: (n: number) => `${n} nur über einen Zwischenknoten`,
  },
  idle: (service: string) => `zu ${service}`,
  summary: {
    notService: "Nicht als Dienst eingesetzt: Im Bild führt kein Weg zum Projekt.",
    noWayIn: "Als Dienst eingesetzt, aber im Bild führt kein Weg hin.",
    reach: (near: string, wide: string | null) => `Erreichbar aus: ${near}.${wide !== null ? ` Mittelbar aus: ${wide}.` : ""}`,
  },
  changes: {
    added: "Der Katalog hat neu ein Bild der Umgebung.",
    removed: "Der Katalog hat kein Bild der Umgebung mehr.",
    sizes: (zones: number, nodes: number, services: number, ways: number) =>
      `${count(zones, "Zone", "Zonen")}, ${count(nodes, "Knoten", "Knoten")}, ${count(services, "Dienst", "Dienste")}, ${count(ways, "Weg", "Wege")}`,
    names: (names: string, more: number) => `${names}${more > 0 ? ` und ${more} weitere` : ""}`,
    changed: (before: string, now: string, fresh: string | null, gone: string | null) =>
      `Das Bild der Umgebung ist geändert: war ${before}; ist ${now}.${fresh !== null ? ` Neu: ${fresh}.` : ""}${gone !== null ? ` Entfallen: ${gone}.` : ""}`,
  },
};
