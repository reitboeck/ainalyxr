/** German texts of the area "misc". German is the source language: it decides which texts exist. */
export const misc = {
  /** Why a file of ainalyxr's own fixed form cannot be read (strict.ts); `where` is the place in the file. */
  strict: {
    object: (where: string) => `${where}: Hier wird ein Objekt erwartet.`,
    unknownKey: (where: string, key: string, known: string) => `${where}: unbekannter Schlüssel „${key}“. Bekannt sind: ${known}.`,
    text: (where: string) => `${where}: Hier wird ein Text erwartet.`,
    tooLong: (where: string, max: number) => `${where}: länger als ${max} Zeichen.`,
    list: (where: string) => `${where}: Hier wird eine Liste erwartet.`,
    tooMany: (where: string, max: number) => `${where}: mehr als ${max} Einträge.`,
    boolean: (where: string) => `${where}: Erwartet wird true oder false.`,
  },
  /** Analysis tools recognised in a reviewed directory: what each is, and the mark it was recognised by. */
  tools: {
    ghidraInstalled: "Ghidra, installiert",
    ghidraInstalledMark: "ghidraRun und Ghidra/application.properties",
    ghidraProject: "Ghidra-Projekt",
    ghidraProjectMark: (file: string, folder: string) => `${file} mit dem Ordner ${folder}`,
    reaInstalled: "REA, installiert",
    reaSource: "REA, Quelltext",
    reaSourceMark: (pkg: string) => `package.json mit dem Namen ${pkg}`,
    reaOnlyMark: (pkg: string) => `package.json mit ${pkg} als einziger Abhängigkeit`,
    foreignModulesMark: "ein Ordner node_modules",
    foreignRootMark: (licence: string, pkg: string) => `eigene ${licence} und eigene ${pkg} im selben Ordner`,
  },
  /** How far the output figure of an estimate can be trusted. */
  measuredOnce: "ein gemessener Aufruf",
};
