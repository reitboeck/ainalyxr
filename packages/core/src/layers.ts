import { readsImports } from "./facts.js";
import type { FileEntry, Relation } from "./types.js";

/**
 * The model names an architecture pattern and says which folders form which layer and
 * which layer may use which. That is a claim. Here it is held against the imports a tool
 * has read: an import the claim does not allow is a contradiction between the two, shown
 * with its line. Which side is wrong, the claim or the code, is for the reviewer.
 *
 * The check sees imports only. Calls wired at run time (injection, reflection, events) and
 * files of a language whose imports are not read stay outside, and the result says so:
 * "no contradiction found" must never read as "none there".
 */

export interface Layer {
  readonly name: string;
  readonly paths: readonly string[];
  readonly mayUse: readonly string[];
}

export interface LayerBreak {
  readonly from: string;
  readonly to: string;
  readonly line: number;
  readonly fromLayer: string;
  readonly toLayer: string;
}

export interface LayerCheck {
  readonly layers: readonly (Layer & { readonly files: number })[];
  /** Imports from one layer into another that the claim does not allow. */
  readonly breaks: readonly LayerBreak[];
  /** Imports between two different layers; the breaks are among them. */
  readonly crossing: number;
  /** Described files that stand in no layer; their imports are not checked. */
  readonly unassigned: readonly string[];
  /** Files two layers claim with equal right; left out of the check instead of guessed. */
  readonly ambiguous: readonly string[];
  /** Paths of the claim that match no described file. */
  readonly unknownPaths: readonly string[];
  /** Layer names under "darf_benutzen" that no layer carries. */
  readonly unknownLayers: readonly string[];
  /** Layer names used twice; a name alone does not tell them apart, so nothing is checked. */
  readonly duplicateNames: readonly string[];
  /** Files in a layer whose language has no import reading: nothing can be found there. */
  readonly unread: readonly string[];
}

type Raw = Record<string, unknown>;
const record = (value: unknown): Raw => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Raw) : {});
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && v.trim() !== "").map((v) => v.trim()) : []);
const clean = (path: string) => path.replace(/^\.\//, "").replace(/\/+$/, "");

/** The layers an overview claims under L4; entries without a name or without paths are no layers. */
export function claimedLayers(answer: unknown): Layer[] {
  const raw = record(record(answer)["L4"])["schichten"];
  return (Array.isArray(raw) ? raw : []).map(record)
    .map((l) => ({ name: typeof l["name"] === "string" ? l["name"].trim() : "", paths: strings(l["pfade"]).map(clean), mayUse: strings(l["darf_benutzen"]) }))
    .filter((l) => l.name !== "" && l.paths.length > 0);
}

/** Null when the overview claims no layers: then there is nothing to hold against the imports. */
export function layerCheck(answer: unknown, files: readonly Pick<FileEntry, "path" | "language">[], relations: readonly Relation[]): LayerCheck | null {
  const layers = claimedLayers(answer);
  if (layers.length === 0) return null;
  const names = layers.map((l) => l.name);
  const duplicateNames = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))];
  const layerOf = new Map<string, string>();
  const ambiguous: string[] = [];
  const matched = new Set<string>();
  for (const file of files) {
    // The longest path wins: a file named on its own belongs there, not to its folder's layer.
    let best = -1;
    let owners: string[] = [];
    for (const layer of layers) {
      for (const path of layer.paths) {
        if (file.path !== path && !file.path.startsWith(path + "/")) continue;
        matched.add(`${layer.name}\n${path}`);
        if (path.length > best) [best, owners] = [path.length, [layer.name]];
        else if (path.length === best && !owners.includes(layer.name)) owners.push(layer.name);
      }
    }
    if (owners.length === 1) layerOf.set(file.path, owners[0] ?? "");
    else if (owners.length > 1) ambiguous.push(file.path);
  }
  const allowed = new Map(layers.map((l) => [l.name, new Set(l.mayUse)]));
  const breaks: LayerBreak[] = [];
  let crossing = 0;
  if (duplicateNames.length === 0) {
    for (const r of relations) {
      const [fromLayer, toLayer] = [layerOf.get(r.from), layerOf.get(r.to)];
      if (fromLayer === undefined || toLayer === undefined || fromLayer === toLayer) continue;
      crossing += 1;
      if (!allowed.get(fromLayer)?.has(toLayer)) breaks.push({ from: r.from, to: r.to, line: r.line, fromLayer, toLayer });
    }
  }
  const known = new Set(names);
  return {
    layers: layers.map((l) => ({ ...l, files: [...layerOf.values()].filter((n) => n === l.name).length })),
    breaks, crossing,
    unassigned: files.map((f) => f.path).filter((p) => !layerOf.has(p) && !ambiguous.includes(p)),
    ambiguous,
    unknownPaths: layers.flatMap((l) => l.paths.filter((p) => !matched.has(`${l.name}\n${p}`))),
    unknownLayers: [...new Set(layers.flatMap((l) => l.mayUse).filter((n) => !known.has(n)))],
    duplicateNames,
    unread: files.filter((f) => layerOf.has(f.path) && !readsImports(f.language)).map((f) => f.path),
  };
}
