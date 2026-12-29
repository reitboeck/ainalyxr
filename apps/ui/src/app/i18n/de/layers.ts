/** German texts of the area "layers". German is the source language: it decides which texts exist. */
export const layers = {
  /** Up to five paths, then how many more. */
  some: (shown: string, more: number): string => `${shown}${more > 0 ? ` und ${more} weitere` : ""}`,
  files: (n: number): string => (n === 1 ? "1 Datei" : `${n} Dateien`),
  pair: (from: string, to: string, count: number | null): string => `„${from}“ benutzt „${to}“${count !== null ? ` ${count}-mal` : ""}`,
  morePairs: (n: number): string => ` und ${n} weitere Paare`,
  duplicates: (names: string): string => `Nicht abgeglichen: Die Antwort nennt Schichten doppelt (${names}). Am Namen allein lassen sie sich nicht unterscheiden.`,
  counted: (n: number): string => `Importe von einer Schicht in eine andere, die ainalyxr gelesen hat: ${n}.`,
  labels: { result: "Ergebnis", meaning: "Was das bedeutet", todo: "Was zu tun ist", reach: "Was der Abgleich nicht sieht" },
  breaks: (counted: string, allowed: number, n: number, pairs: string): string => `${counted} Die Einteilung der KI erlaubt davon ${allowed}, nicht erlaubt: ${n} (${pairs}).`,
  breaksMeaning: (n: number): string =>
    `${n === 1 ? "An dieser Stelle" : "An diesen Stellen"} passen die Einteilung der KI und der Code nicht zusammen. Entweder hat die KI die Schichten ungenau beschrieben; dann stimmt der Projektüberblick hier nicht. Oder der Code hält die Schichtung hier nicht ein; dann ist es eine Abhängigkeit, die es nach dem genannten Muster nicht geben sollte. Welches von beiden zutrifft, kann ainalyxr nicht unterscheiden: Es ist ein Widerspruch zwischen Aussage und Code, kein Urteil. Wie schwer er wiegt, sagt die Zahl nicht.`,
  breaksTodo: (n: number): string =>
    `${n === 1 ? "Die Stelle aus der Liste öffnen; der Import steht dort markiert im Code." : "Die Stellen aus der Liste öffnen; der Import steht dort jeweils markiert im Code."} Zu klären ist, ob die Datei zu der Schicht gehört, der die KI sie zugeordnet hat, und ob der Import gewollt ist.`,
  noCrossing: "Kein Import gelesen, der von einer Schicht in eine andere führt.",
  noCrossingMeaning: "Die Einteilung der KI ist damit weder bestätigt noch widerlegt. Über die Schichten sagt der Abgleich nichts.",
  clear: (counted: string): string => `Kein Widerspruch gefunden. ${counted} Die Einteilung der KI erlaubt jeden davon.`,
  clearMeaning: "Die Beschreibung der Schichten deckt sich mit den gelesenen Importen. Das stützt die Beschreibung der KI, mehr nicht: Es zeigt nicht, dass das Muster eingehalten ist, denn der Abgleich sieht nur einen Teil der Verbindungen, und nicht, dass die Einteilung sinnvoll ist.",
  reach: "Gelesen sind nur Importe aus Python, Java, TypeScript und JavaScript. Verbindungen, die erst zur Laufzeit entstehen, etwa über Injektion, Reflexion oder Ereignisse, sind nicht dabei.",
  unread: (files: string, some: string): string => `Nicht abgeglichen, weil ainalyxr die Importe dieser Sprache nicht liest: ${files} (${some}).`,
  unassigned: (files: string, some: string): string => `In keiner Schicht und deshalb nicht abgeglichen: ${files} (${some}).`,
  ambiguous: (files: string, some: string): string => `Von zwei Schichten beansprucht und deshalb nicht abgeglichen: ${files} (${some}).`,
  unknownPaths: (some: string): string => `Pfade der Antwort, unter denen keine beschriebene Datei liegt: ${some}.`,
  unknownLayers: (names: string): string => `Unter „darf benutzen“ stehen Namen, die keine Schicht trägt: ${names}.`,
};
