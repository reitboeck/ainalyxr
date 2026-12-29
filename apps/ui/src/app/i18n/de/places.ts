/**
 * Deutsche Texte zu einer Fundstelle, deren Zitat nicht dort steht, wo die KI es nennt: was geschehen
 * ist und was sich tun lässt. Dieselben Texte im Lagebild, an Befunden und im Bericht.
 */
const span = (s: readonly [number, number]): string => (s[0] === s[1] ? `Zeile ${s[0]}` : `Zeile ${s[0]}–${s[1]}`);

export const places = {
  span,
  /** What happened, as one sentence. `cited` is null when the AI named no readable lines. */
  what: {
    found: (cited: string, found: string): string => `Die KI nennt ${cited}; wörtlich steht das Zitat in ${found}.`,
    /** A hint from a file comment: its line was moved to where the quote stands. */
    foundHere: (found: string): string => `Die KI nannte eine Zeile daneben; das Zitat steht in ${found}.`,
    near: (cited: string): string => `Die KI nennt ${cited}; wörtlich steht das Zitat wenige Zeilen daneben.`,
    elsewhere: (cited: string): string => `Die KI nennt ${cited}; wörtlich steht das Zitat an anderer Stelle der Datei.`,
    nowhere: (cited: string): string => `Die KI nennt ${cited}, aber das Zitat steht nirgends wörtlich in der Datei, auch nicht über Zeilenumbrüche hinweg.`,
    noQuote: (cited: string): string => `Die KI nennt ${cited}, aber kein Zitat.`,
    fileLines: (cited: string, n: number): string => `Die KI nennt ${cited}; die Datei hat ${n === 1 ? "eine Zeile" : `${n} Zeilen`}.`,
    noLines: (cited: string): string => `Die KI nennt ${cited}; diese Zeilen gibt es in der Datei nicht.`,
    unreadableLines: "Die Zeilenangabe der KI ist nicht lesbar.",
    noFile: "Die KI nennt eine Datei, die nicht im Aufruf war.",
    malformed: "Der Fundstelle fehlen Datei, Zeilen oder Zitat.",
  },
  /** What one can do; ainalyxr moves and mends nothing, and decides nothing. */
  todo: {
    findingLook: (found: string): string => `Sieh ${found} selbst an. ainalyxr verschiebt die Fundstelle nicht; das Urteil über den Befund bleibt deins.`,
    finding: "Diese Fundstelle trägt den Befund nicht. ainalyxr bessert sie nicht aus; das Urteil über den Befund bleibt deins.",
    overviewLook: (found: string): string => `An der genannten Stelle ist die Aussage nicht belegt; sieh ${found} selbst an. Du kannst den Projektüberblick neu anfragen.`,
    overview: "An dieser Stelle ist die Aussage nicht belegt. Du kannst den Projektüberblick neu anfragen.",
    followupLook: (found: string): string => `Sieh ${found} selbst an. ainalyxr verschiebt die Fundstelle nicht.`,
    followup: "Diese Fundstelle trägt die Antwort nicht. ainalyxr bessert sie nicht aus.",
  },
  open: (found: string): string => `${found} öffnen`,
};
