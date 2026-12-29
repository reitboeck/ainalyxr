import { createHash, randomBytes } from "node:crypto";
import { lstat, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { CATALOGUE_LIMITS, catalogueSource, pictureFrom, POINTS, readCatalogue, type Catalogue, type CatalogueFile } from "@ainalyxr/core";
import { S } from "./texts/index.js";

/**
 * The catalogues of target environments: JSON files in one folder of ainalyxr's own data, never
 * in a reviewed project, so that what is reviewed cannot change what it is reviewed against.
 * A catalogue gets there by the user putting the file into the folder, or by describing an
 * environment in the app (below); ainalyxr has no import and reads no other place.
 *
 * Every file is read anew each time: a catalogue that changed must show at once, because an
 * answer of the classification is bound to its hash. A file that cannot be read is listed
 * with the reason and cannot be chosen; nothing of it is used.
 */
export async function readCatalogues(dir: string): Promise<CatalogueFile[]> {
  const names = (await readdir(dir).catch(() => [] as string[])).filter((name) => name.toLowerCase().endsWith(".json")).sort();
  const fixedIds = new Set(POINTS.map((point) => point.id));
  const out: CatalogueFile[] = [];
  for (const name of names.slice(0, CATALOGUE_LIMITS.files)) {
    const file = join(dir, name);
    const key = name.slice(0, -".json".length);
    const unreadable = (error: string, hash = "", modified = ""): CatalogueFile => ({ key, file, hash, modified, catalogue: null, error });
    try {
      const info = await lstat(file);
      // A link could lead anywhere on this machine; its target is not read.
      if (info.isSymbolicLink()) { out.push(unreadable(S().catalogues.link)); continue; }
      if (!info.isFile()) { out.push(unreadable(S().catalogues.notFile)); continue; }
      if (info.size > CATALOGUE_LIMITS.bytes) { out.push(unreadable(S().catalogues.tooLarge(CATALOGUE_LIMITS.bytes))); continue; }
      const bytes = await readFile(file);
      const hash = createHash("sha256").update(bytes).digest("hex");
      const modified = info.mtime.toISOString();
      let text: string;
      try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { out.push(unreadable(S().catalogues.notUtf8, hash, modified)); continue; }
      const read = readCatalogue(text, fixedIds);
      out.push("catalogue" in read ? { key, file, hash, modified, catalogue: read.catalogue, error: null } : unreadable(read.error, hash, modified));
    } catch {
      out.push(unreadable(S().catalogues.unreadable));
    }
  }
  if (names.length > CATALOGUE_LIMITS.files) {
    out.push({ key: "", file: dir, hash: "", modified: "", catalogue: null, error: S().catalogues.tooMany(names.length, CATALOGUE_LIMITS.files) });
  }
  return out;
}

// ------------------------------------------------------------------ writing, from the app's editor

const fixedIds = () => new Set(POINTS.map((point) => point.id));
const record = (value: unknown): Record<string, unknown> => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {});

/** The text ainalyxr would write for a catalogue, after reading it back: nothing is written that would then be refused. */
function checked(catalogue: Catalogue): string {
  const source = catalogueSource(catalogue);
  if (Buffer.byteLength(source, "utf8") > CATALOGUE_LIMITS.bytes) throw new Error(S().catalogues.wouldBeTooLarge(CATALOGUE_LIMITS.bytes));
  const back = readCatalogue(source, fixedIds());
  if ("error" in back) throw new Error(back.error);
  return source;
}

/** A file name from a name: lower case, digits and hyphens. The key of S13 is this name. */
function keyOf(name: string): string {
  return name.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
}

/**
 * A new catalogue with an empty picture, as a file of its own. It never replaces a file: a
 * name that is taken is refused. What it is to make mandatory stays to be written by hand;
 * the app describes the environment; it has no input for points and rules yet (decision 72).
 */
export async function createCatalogue(dir: string, input: unknown): Promise<string> {
  const raw = record(input);
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  const key = keyOf(text(raw["name"]));
  if (key === "") throw new Error(S().catalogues.noKey);
  const names = (await readdir(dir).catch(() => [] as string[])).filter((name) => name.toLowerCase().endsWith(".json"));
  if (names.length >= CATALOGUE_LIMITS.files) throw new Error(S().catalogues.full(names.length, CATALOGUE_LIMITS.files));
  if (names.some((name) => name.toLowerCase() === `${key}.json`)) throw new Error(S().catalogues.exists(key));
  const source = checked({ name: text(raw["name"]), version: "1", owner: text(raw["owner"]), about: text(raw["about"]), tighten: [], own: [], picture: { zones: [], nodes: [], ways: [] } });
  // "wx": never over a file that appeared in the meantime, and never through a link.
  await writeFile(join(dir, `${key}.json`), source, { encoding: "utf8", flag: "wx" });
  return key;
}

/**
 * The picture of an existing catalogue, replaced as a whole. Everything else in the file
 * stays as it was read. `hash` is the file the editor started from: if the file is another
 * one now, nothing is written, so that an edit made by hand in the meantime is not lost.
 */
export async function savePicture(dir: string, input: unknown): Promise<void> {
  const raw = record(input);
  const found = (await readCatalogues(dir)).find((c) => c.key !== "" && c.key === raw["key"]);
  if (!found) throw new Error(S().catalogues.noSuchFile);
  if (!found.catalogue) throw new Error(S().catalogues.noOverwrite(found.error));
  if (found.hash !== raw["hash"]) throw new Error(S().catalogues.changed);
  const version = raw["version"];
  if (version !== undefined && typeof version !== "string") throw new Error(S().catalogues.versionText);
  const source = checked({ ...found.catalogue, picture: pictureFrom(raw["picture"]), ...(version !== undefined ? { version } : {}) });
  // Written beside the file and moved over it, so that a broken write leaves the old catalogue.
  const temporary = `${found.file}.${randomBytes(6).toString("hex")}.tmp`;
  try {
    await writeFile(temporary, source, { encoding: "utf8", flag: "wx" });
    await rename(temporary, found.file);
  } finally {
    await rm(temporary, { force: true });
  }
}
