/** German texts of the area "frame". German is the source language: it decides which texts exist. */
export const frame = {
  /** The simple situations, by their key (the key is stored and stays the same in every language). */
  situations: {
    einzel: {
      name: "Einzelplatz ohne Netz",
      say: "Ein Rechner, ein Benutzer, keine Verbindung zu anderen.",
      about: "Das Programm läuft auf einem einzelnen Rechner eines Benutzers. Der Rechner hat keine Verbindung zu anderen Rechnern, und niemand verbindet sich mit ihm.",
    },
    "einzel-internet": {
      name: "Einzelplatz mit Internetanschluss",
      say: "Ein Rechner, ein Benutzer; das Programm darf ins Internet, niemand verbindet sich mit ihm.",
      about: "Das Programm läuft auf einem einzelnen Rechner eines Benutzers. Der Rechner hat einen Anschluss ans Internet, und das Programm erreicht Dienste dort. Niemand verbindet sich mit dem Rechner.",
    },
    mobil: {
      name: "Tablet oder Smartphone",
      say: "Eine App auf einem mobilen Gerät eines Benutzers; sie darf ins Netz, niemand verbindet sich mit ihr.",
      about: "Das Programm läuft als App auf einem Tablet oder Smartphone eines Benutzers. Das Gerät ist oft unterwegs und in fremden Netzen, es kann verloren gehen oder gestohlen werden, und die App wird an viele ausgeliefert. Sie erreicht Dienste im Netz. Niemand verbindet sich mit dem Gerät.",
    },
    platz: {
      name: "Arbeitsplatz im Intranet",
      say: "Läuft beim Benutzer und nutzt Dienste im eigenen Netz.",
      about: "Das Programm läuft auf dem Arbeitsplatz eines Benutzers im eigenen Netz. Es erreicht Dienste dort. Niemand verbindet sich mit dem Arbeitsplatz.",
    },
    dienst: {
      name: "Dienst im Intranet",
      say: "Läuft auf einem Server und wird aus dem eigenen Netz genutzt.",
      about: "Das Programm läuft als Dienst auf einem Server im eigenen Netz. Erreichbar ist es von Rechnern dort, nicht aus dem Internet. Es erreicht Dienste im eigenen Netz.",
    },
    internet: {
      name: "Dienst, aus dem Internet erreichbar",
      say: "Läuft auf einem Server und ist für jeden erreichbar.",
      about: "Das Programm läuft als Dienst auf einem Server und ist aus dem Internet für jeden erreichbar. Es erreicht Dienste im eigenen Netz und im Internet.",
    },
  },
  /** The situations' own points; a point of the same number is the same point in every situation. */
  points: {
    SN1: "Geht nicht ins Netz",
    SN2: "Nimmt keine Verbindungen an",
    SN3: "Verbindungen nur zu Diensten im eigenen Netz",
    SN4: "Anmeldung an jedem Eingang",
    SN5: "Nichts geht unverschlüsselt über das Netz",
  },
  /** Why a situation makes a point of the fixed catalogue mandatory. */
  why: {
    RE4: "Einen Dienst benutzen mehrere zugleich; ohne Grenzen legt ihn eine einzelne Anfrage lahm.",
    RE1: "Das Programm hängt an Diensten im Netz, die ausfallen können.",
    SE2: "Jeder Eingang ist für Fremde erreichbar; wo das Vertrauen endet, muss feststehen.",
    DF1: "Was ein Fremder eingibt, ist bis zu jedem Ausgang zu verfolgen.",
    SC2: "Ein öffentlich erreichbarer Dienst wird mit jeder bekannten Schwachstelle seiner Pakete angreifbar.",
    DS2: "Ein mobiles Gerät geht verloren oder wird gestohlen; was darauf liegt, muss nach seinem Schutzbedarf geschützt sein.",
    DF2: "Eine App wird an viele ausgeliefert; ein eingebautes Geheimnis kann jeder aus ihr auslesen.",
  },
  owner: "ainalyxr, eingebaut",
  /** How the version of the situations is shown; the version that binds a confirmation is fixed and stays German. */
  version: "Fassung 3",
  unknown: "noch nicht bekannt",
  catalogueLabel: (name: string, version: string) => `${name} · Fassung ${version}`,
  optionSay: (version: string, owner: string) => `Fassung ${version} · von ${owner}`,
  problem: {
    notSet: "Die Zielumgebung ist nicht festgelegt.",
    gone: (key: string) => `Der gewählte Katalog „${key}“ liegt nicht mehr vor oder ist nicht mehr lesbar. Seine Punkte zählen nicht mit. Leg die Zielumgebung neu fest.`,
    lost: "Die gesetzte Position gibt es im Bild nicht mehr. Setz das Projekt neu.",
    notPlaced: "Das Projekt ist im Bild der Umgebung auf keinen Knoten gesetzt.",
  },
};
