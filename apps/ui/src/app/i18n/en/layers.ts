/** English texts of the area "layers"; the type makes every German text required here. */
import type { layers as de } from "../de/layers.js";

export const layers: typeof de = {
  some: (shown: string, more: number): string => `${shown}${more > 0 ? ` and ${more} more` : ""}`,
  files: (n: number): string => (n === 1 ? "1 file" : `${n} files`),
  pair: (from: string, to: string, count: number | null): string => `“${from}” uses “${to}”${count !== null ? ` ${count} ${count === 1 ? "time" : "times"}` : ""}`,
  morePairs: (n: number): string => ` and ${n} more pairs`,
  duplicates: (names: string): string => `Not compared: the answer names layers twice (${names}). By name alone they cannot be told apart.`,
  counted: (n: number): string => `Imports from one layer into another that ainalyxr has read: ${n}.`,
  labels: { result: "Result", meaning: "What it means", todo: "What to do", reach: "What the comparison does not see" },
  breaks: (counted: string, allowed: number, n: number, pairs: string): string => `${counted} The AI's division allows ${allowed} of them, does not allow: ${n} (${pairs}).`,
  breaksMeaning: (n: number): string =>
    `${n === 1 ? "At this place" : "At these places"} the AI's division and the code do not fit together. Either the AI described the layers inaccurately; then the overview is wrong here. Or the code does not keep to the layering here; then it is a dependency that should not exist by the pattern named. Which of the two applies, ainalyxr cannot tell: it is a contradiction between statement and code, not a verdict. How much it weighs, the number does not say.`,
  breaksTodo: (n: number): string =>
    `${n === 1 ? "Open the place from the list; the import is marked there in the code." : "Open the places from the list; the import is marked in the code at each."} To be settled is whether the file belongs to the layer the AI assigned it to, and whether the import is intended.`,
  noCrossing: "No import read that leads from one layer into another.",
  noCrossingMeaning: "The AI's division is thus neither confirmed nor disproved. The comparison says nothing about the layers.",
  clear: (counted: string): string => `No contradiction found. ${counted} The AI's division allows each of them.`,
  clearMeaning: "The description of the layers agrees with the imports read. That supports the AI's description, nothing more: it does not show that the pattern is kept, since the comparison sees only part of the connections, nor that the division makes sense.",
  reach: "Only imports from Python, Java, TypeScript and JavaScript are read. Connections that arise only at run time, for instance through injection, reflection or events, are not included.",
  unread: (files: string, some: string): string => `Not compared, because ainalyxr does not read the imports of this language: ${files} (${some}).`,
  unassigned: (files: string, some: string): string => `In no layer and therefore not compared: ${files} (${some}).`,
  ambiguous: (files: string, some: string): string => `Claimed by two layers and therefore not compared: ${files} (${some}).`,
  unknownPaths: (some: string): string => `Paths of the answer under which no described file lies: ${some}.`,
  unknownLayers: (names: string): string => `Under “may use” stand names that no layer carries: ${names}.`,
};
