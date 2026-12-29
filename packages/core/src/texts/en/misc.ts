/** English texts of the area "misc"; the type makes every German text required here. */
import type { misc as de } from "../de/misc.js";

export const misc: typeof de = {
  strict: {
    object: (where: string) => `${where}: an object is expected here.`,
    unknownKey: (where: string, key: string, known: string) => `${where}: unknown key "${key}". Known are: ${known}.`,
    text: (where: string) => `${where}: a text is expected here.`,
    tooLong: (where: string, max: number) => `${where}: longer than ${max} characters.`,
    list: (where: string) => `${where}: a list is expected here.`,
    tooMany: (where: string, max: number) => `${where}: more than ${max} entries.`,
    boolean: (where: string) => `${where}: true or false is expected.`,
  },
  tools: {
    ghidraInstalled: "Ghidra, installed",
    ghidraInstalledMark: "ghidraRun and Ghidra/application.properties",
    ghidraProject: "Ghidra project",
    ghidraProjectMark: (file: string, folder: string) => `${file} with the folder ${folder}`,
    reaInstalled: "REA, installed",
    reaSource: "REA, source code",
    reaSourceMark: (pkg: string) => `package.json with the name ${pkg}`,
    reaOnlyMark: (pkg: string) => `package.json with ${pkg} as its only dependency`,
    foreignModulesMark: "a folder node_modules",
    foreignRootMark: (licence: string, pkg: string) => `its own ${licence} and its own ${pkg} in the same folder`,
  },
  measuredOnce: "one measured call",
};
