import { packageFilesNotRead, type Place, type PointView, type Readings } from "./classification.js";
import { KNOWN_PROTOCOLS } from "./facts.js";
import { T } from "./i18n.js";
import { pictureChanges, pictureSource, pictureView, readPicture, type Claim, type Picture, type PictureView, type Position } from "./picture.js";
import { array, object, short, text, Unreadable } from "./strict.js";

/**
 * The target environment's catalogue: the third source of the quality standard, beside the
 * project's guidance and the fixed catalogue. The user writes it and it lies with
 * ainalyxr, not in the reviewed project (user request, 2026-12-04, after the sketch
 * the accepted sketch; decision 26).
 *
 * Contracts:
 * - A catalogue only tightens. It makes points of the fixed catalogue mandatory and adds
 *   points of its own; there is no way to switch a point off, and the form has no key for it.
 * - A file is taken whole or not at all. An unknown key, a wrong type or an unknown point
 *   makes the catalogue unreadable and says where; nothing is repaired or skipped, because a
 *   rule dropped in silence would look like a rule complied with.
 * - A rule is compared with what ainalyxr has read by its name lists, without AI. The outcome
 *   is a comparison of facts, never a verdict: a hit is a place to look at, and "nothing
 *   found" is never "complied with".
 * - What a catalogue says is the user's statement (decision 72). It is shown as text and not checked.
 * - The form has a number. Form 2 adds the picture of the environment (picture.ts) and the
 *   two rules that refer to it; a file of form 1 stays readable, and form 1 knows neither.
 */

/** The kinds of what ainalyxr reads that a rule may refer to. */
export const ENV_KINDS = ["Netz", "Programme", "Eingang", "Schreiben", "Nebenläufig"] as const;
export type EnvKind = (typeof ENV_KINDS)[number];

export type EnvRule =
  | { readonly forbid: EnvKind }
  | { readonly allow: readonly string[] }
  | { readonly show: EnvKind }
  /** Against the picture: "out" only along the ways drawn, "in" only as the service the project is set as. */
  | { readonly ways: "out" | "in" };

export interface EnvPoint {
  readonly id: string;
  readonly text: string;
  readonly must: boolean;
  /** Null: text only, the reviewer judges it without a comparison. */
  readonly rule: EnvRule | null;
}

export interface Catalogue {
  readonly name: string;
  readonly version: string;
  readonly owner: string;
  readonly about: string;
  /** Points of the fixed catalogue this environment makes mandatory, with the catalogue's reason. */
  readonly tighten: readonly { readonly id: string; readonly why: string }[];
  readonly own: readonly EnvPoint[];
  /** The environment as a picture, or null where the catalogue has none. */
  readonly picture: Picture | null;
  /** The coverage target for TE4 in percent, from 80 to 100; absent, the fixed 80 holds (decision 87). A catalogue only raises it. */
  readonly coverage?: number;
}

/** A catalogue file as the host found it. Either it could be read, or `error` says why not. */
export interface CatalogueFile {
  /** The file's name without its ending; what the answer to S13 stores. */
  readonly key: string;
  readonly file: string;
  readonly hash: string;
  readonly modified: string;
  readonly catalogue: Catalogue | null;
  readonly error: string | null;
  /** A simple situation built into ainalyxr (frame.ts), not a catalogue file. */
  readonly builtIn?: boolean;
}

/** What S13 was confirmed with, kept to say later what has changed. */
export interface EnvSnapshot {
  readonly key: string;
  readonly hash: string;
  readonly catalogue: Catalogue;
}

/** The coverage target of TE4 in percent where no catalogue raises it (decision 87). */
export const COVERAGE_TARGET = 80;

export const CATALOGUE_LIMITS = { bytes: 256_000, files: 50, name: 120, about: 2000, text: 300, why: 500, points: 100, packages: 500, packageName: 100 } as const;

function kind(value: unknown, where: string): EnvKind {
  if (typeof value !== "string" || !(ENV_KINDS as readonly string[]).includes(value)) throw new Unreadable(T().environment.unknownKind(where, ENV_KINDS.join(", ")));
  return value as EnvKind;
}

const WAYS = { hinaus: "out", herein: "in" } as const;

function rule(value: unknown, where: string, picture: Picture | null): EnvRule | null {
  if (value === undefined) return null;
  const known = ["verboten", "erlaubte_pakete", "zeigen", ...(picture ? ["wege"] : [])];
  const raw = object(value, where, known);
  const keys = Object.keys(raw);
  if (keys.length !== 1) throw new Unreadable(T().environment.oneKey(where, known.join(", ")));
  if ("wege" in raw) {
    const way = raw["wege"];
    if (way !== "hinaus" && way !== "herein") throw new Unreadable(T().environment.ways(where));
    return { ways: WAYS[way] };
  }
  if ("verboten" in raw) return { forbid: kind(raw["verboten"], `${where}.verboten`) };
  if ("zeigen" in raw) return { show: kind(raw["zeigen"], `${where}.zeigen`) };
  const names = array(raw["erlaubte_pakete"], `${where}.erlaubte_pakete`, CATALOGUE_LIMITS.packages).map((name, i) => text(name, `${where}.erlaubte_pakete[${i}]`, CATALOGUE_LIMITS.packageName));
  if (names.length === 0) throw new Unreadable(T().environment.emptyList(where));
  return { allow: names };
}

/**
 * A catalogue from the text of its file, or the reason it cannot be read. `fixedIds` are the
 * points of the fixed catalogue; a catalogue can only make one of those mandatory.
 */
export function readCatalogue(source: string, fixedIds: ReadonlySet<string>): { catalogue: Catalogue } | { error: string } {
  const t = T().environment;
  const root = t.root;
  try {
    let parsed: unknown;
    try { parsed = JSON.parse(source); } catch { throw new Unreadable(t.notJson); }
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Unreadable(T().misc.strict.object(root));
    const form = (parsed as Record<string, unknown>)["ainalyxr_katalog"];
    if (form !== 1 && form !== 2) throw new Unreadable(t.form(root));
    // Form 1 has no picture; there the key is unknown like any other, so that nothing is taken that the form does not promise.
    const raw = object(parsed, root, ["ainalyxr_katalog", "name", "fassung", "betreiber", "beschreibung", "pflicht", "punkte", "abdeckung", ...(form === 2 ? ["umgebung"] : [])]);
    // A catalogue only tightens: a coverage target below the fixed one is refused, with the whole file.
    const coverage = raw["abdeckung"];
    if (coverage !== undefined && !(typeof coverage === "number" && Number.isInteger(coverage) && coverage >= COVERAGE_TARGET && coverage <= 100)) throw new Unreadable(t.coverage(`${root}.abdeckung`, COVERAGE_TARGET));
    const picture = raw["umgebung"] === undefined ? null : readPicture(raw["umgebung"], `${root}.umgebung`);
    const version = typeof raw["fassung"] === "number" && Number.isInteger(raw["fassung"]) ? String(raw["fassung"]) : text(raw["fassung"], `${root}.fassung`, 40);
    const seenTight = new Set<string>();
    const tighten = array(raw["pflicht"], `${root}.pflicht`, fixedIds.size).map((entry, i) => {
      const where = `${root}.pflicht[${i}]`;
      const item = object(entry, where, ["punkt", "grund"]);
      const id = text(item["punkt"], `${where}.punkt`, 20);
      if (!fixedIds.has(id)) throw new Unreadable(t.notFixed(where, short(id)));
      if (seenTight.has(id)) throw new Unreadable(t.twice(`${where}.punkt`, id));
      seenTight.add(id);
      return { id, why: text(item["grund"], `${where}.grund`, CATALOGUE_LIMITS.why) };
    });
    const seenOwn = new Set<string>();
    const own = array(raw["punkte"], `${root}.punkte`, CATALOGUE_LIMITS.points).map((entry, i) => {
      const where = `${root}.punkte[${i}]`;
      const item = object(entry, where, ["id", "text", "pflicht", "regel"]);
      const id = text(item["id"], `${where}.id`, 20);
      if (!/^EN\d{1,3}$/.test(id)) throw new Unreadable(t.zuForm(where, short(id)));
      if (seenOwn.has(id)) throw new Unreadable(t.twice(`${where}.id`, id));
      seenOwn.add(id);
      if (typeof item["pflicht"] !== "boolean") throw new Unreadable(T().misc.strict.boolean(`${where}.pflicht`));
      return { id, text: text(item["text"], `${where}.text`, CATALOGUE_LIMITS.text), must: item["pflicht"], rule: rule(item["regel"], `${where}.regel`, picture) };
    });
    if (tighten.length + own.length === 0 && !picture && coverage === undefined) throw new Unreadable(t.empty);
    return { catalogue: {
      name: text(raw["name"], `${root}.name`, CATALOGUE_LIMITS.name), version, owner: text(raw["betreiber"], `${root}.betreiber`, CATALOGUE_LIMITS.name),
      about: text(raw["beschreibung"], `${root}.beschreibung`, CATALOGUE_LIMITS.about), tighten, own, picture,
      ...(typeof coverage === "number" ? { coverage } : {}),
    } };
  } catch (error) {
    if (error instanceof Unreadable) return { error: error.message };
    throw error;
  }
}

/**
 * The text of a catalogue file for a catalogue, in the form `readCatalogue` reads. Used where
 * ainalyxr writes a catalogue: after the picture was described in the app. Whoever writes it
 * reads the result back first, so that no file is written that would then be refused.
 */
export function catalogueSource(catalogue: Catalogue): string {
  const ruleOf = (r: EnvRule) => ("forbid" in r ? { verboten: r.forbid } : "show" in r ? { zeigen: r.show } : "ways" in r ? { wege: r.ways === "out" ? "hinaus" : "herein" } : { erlaubte_pakete: r.allow });
  return JSON.stringify({
    ainalyxr_katalog: catalogue.picture ? 2 : 1, name: catalogue.name, fassung: catalogue.version, betreiber: catalogue.owner, beschreibung: catalogue.about,
    ...(catalogue.picture ? { umgebung: pictureSource(catalogue.picture) } : {}),
    ...(catalogue.coverage !== undefined ? { abdeckung: catalogue.coverage } : {}),
    pflicht: catalogue.tighten.map((t) => ({ punkt: t.id, grund: t.why })),
    punkte: catalogue.own.map((p) => ({ id: p.id, text: p.text, pflicht: p.must, ...(p.rule ? { regel: ruleOf(p.rule) } : {}) })),
  }, null, 2) + "\n";
}

// ------------------------------------------------------------------ rules against what was read

/** What ainalyxr calls a hit of each kind, and what it says when there is none, in the language set now. */
const words = (kind: EnvKind) => T().environment.words[kind];

function read(readings: Readings, what: EnvKind): { file: string; line: number }[] {
  const found = what === "Netz" || what === "Programme" ? readings.effects.filter((e) => e.kind === what) : readings.signals.filter((s) => s.kind === what);
  return [...found].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
}
const where = (found: readonly { file: string; line: number }[]) => T().environment.where(found.length, new Set(found.map((f) => f.file)).size);
const places = (found: readonly { file: string; line: number }[]): Place[] => found.slice(0, 3).map((f) => ({ path: f.file, line: f.line }));

export type CompareState = "hit" | "none" | "covered" | "shown" | "text" | "unset";

export interface EnvPointView {
  readonly id: string;
  readonly text: string;
  readonly must: boolean;
  /** The rule in words, as the catalogue states it. */
  readonly rule: string;
  /**
   * "hit": rule and a place read stand against each other. "none": nothing found, which is
   * not "complied with". "covered": every package read is on the list. "shown": places ainalyxr
   * cannot decide. "text": no rule to compare. "unset": the rule refers to the picture, and the
   * project sits on no node in it.
   */
  readonly state: CompareState;
  readonly result: string;
  readonly places: readonly Place[];
  /** Why a hit needs a look. */
  readonly look: string | null;
  /** What the comparison does not say. */
  readonly limit: string | null;
}

export function ruleWords(r: EnvRule | null): string {
  const t = T().environment.rule;
  if (!r) return t.textOnly;
  if ("forbid" in r) return t.forbid(r.forbid);
  if ("show" in r) return t.show(r.show);
  if ("ways" in r) return r.ways === "out" ? t.out : t.in;
  return t.allow(r.allow.slice(0, 12).join(", "), r.allow.length - 12);
}

/** Package rules compare a set of names, irrespective of spelling case or order. */
export const allowedPackages = (names: readonly string[]) => new Set(names.map((name) => name.toLowerCase()));

/** One point of the environment against what was read. Never a verdict. `picture` is the picture with the project in it, for the rules that refer to it. */
export function comparePoint(point: EnvPoint, readings: Readings, picture: PictureView | null = null): EnvPointView {
  const base = { id: point.id, text: point.text, must: point.must, rule: ruleWords(point.rule) };
  const t = T().environment.compare;
  const r = point.rule;
  if (!r) return { ...base, state: "text", result: t.noRule, places: [], look: null, limit: null };
  if ("ways" in r) {
    if (!picture) return { ...base, state: "text", result: t.noPicture, places: [], look: null, limit: null };
    if (!picture.position) return { ...base, state: "unset", result: t.unset, places: [], look: null, limit: t.unsetLimit };
    if (r.ways === "in") {
      const i = picture.inbound, result = `${i.text}${i.reach === "" ? "" : ` ${i.reach}`}`;
      return i.state === "look"
        ? { ...base, state: "hit", result, places: i.places, look: t.inLook, limit: t.inLimit }
        : i.state === "ok" ? { ...base, state: "covered", result, places: i.places, look: null, limit: t.inLimit }
        : { ...base, state: "none", result, places: [], look: null, limit: t.noneLimit };
    }
    const off = picture.out.filter((row) => row.state === "none" || row.state === "via");
    const compared = picture.out.filter((row) => row.state === "fit" || row.state === "proto");
    const blind = picture.out.filter((row) => row.state === "unknown");
    const rest = blind.length > 0 ? t.blind(blind.reduce((sum, row) => sum + row.count, 0)) : "";
    const limit = t.waysLimit(rest);
    if (off.length > 0) {
      return { ...base, state: "hit", result: t.off(off.map((row) => `${row.protocol}${row.target ? t.target(row.target) : ""}`).join("; ")), places: off.flatMap((row) => row.places.slice(0, 1)).slice(0, 3),
        look: t.offLook, limit };
    }
    if (compared.length === 0) {
      return blind.length > 0
        ? { ...base, state: "shown", result: t.blindOnly, places: blind.flatMap((row) => row.places.slice(0, 1)).slice(0, 3), look: null, limit }
        : { ...base, state: "none", result: t.noneComparable, places: [], look: null, limit: t.noneLimit };
    }
    const loose = compared.filter((row) => row.state === "proto").length;
    return { ...base, state: "covered", result: t.covered(compared.length, loose), places: compared.flatMap((row) => row.places.slice(0, 1)).slice(0, 3), look: null, limit };
  }
  if ("forbid" in r) {
    const found = read(readings, r.forbid);
    return found.length > 0
      ? { ...base, state: "hit", result: t.read(words(r.forbid).hit, where(found)), places: places(found),
        look: t.forbidLook, limit: t.forbidLimit }
      : { ...base, state: "none", result: t.none(words(r.forbid).none), places: [], look: null, limit: t.forbidNoneLimit };
  }
  if ("show" in r) {
    const found = read(readings, r.show);
    return found.length > 0
      ? { ...base, state: "shown", result: t.read(words(r.show).hit, where(found)), places: places(found), look: null, limit: t.showLimit }
      : { ...base, state: "none", result: t.none(words(r.show).none), places: [], look: null, limit: t.showNoneLimit };
  }
  const unread = (readings.unreadablePackageFiles.length === 0 ? "" : t.unread(readings.unreadablePackageFiles.join(", ")))
    + packageFilesNotRead(readings).map((n) => ` ${n.text}`).join("");
  if (readings.packageFiles.length === 0) {
    return { ...base, state: "none", result: t.noPackageFile, places: [], look: null, limit: t.noPackageLimit(unread) };
  }
  const allowed = allowedPackages(r.allow);
  const off = readings.packages.filter((p) => !allowed.has(p.name.toLowerCase()));
  const names = (list: readonly { name: string }[]) => { const all = [...new Set(list.map((p) => p.name))]; return t.names(all.slice(0, 8).join(", "), all.length - 8); };
  const compared = t.compared(unread);
  if (off.length > 0) {
    return { ...base, state: "hit", result: t.offList(names(off)), places: places(off), look: t.offListLook, limit: compared };
  }
  return readings.packages.length === 0
    ? { ...base, state: "none", result: t.noPackages(readings.packageFiles.join(", ")), places: places(readings.packageFiles.map((file) => ({ file, line: 1 }))), look: null, limit: compared }
    : { ...base, state: "covered", result: t.allListed(names(readings.packages)), places: places(readings.packages), look: null, limit: compared };
}

// ------------------------------------------------------------------ the environment as shown

export interface EnvView {
  readonly key: string;
  readonly name: string;
  readonly version: string;
  readonly owner: string;
  readonly about: string;
  readonly file: string;
  readonly hash: string;
  readonly modified: string;
  /** Built into ainalyxr, not the user's statement. */
  readonly builtIn: boolean;
  /**
   * "becomes": mandatory through this catalogue. "already": it was anyway. "off": the point does
   * not apply here. "later": there is no classification yet, so which of the three it is shows then.
   */
  readonly tighten: readonly { readonly id: string; readonly text: string; readonly why: string; readonly effect: "becomes" | "already" | "off" | "later"; readonly when: string; readonly whenHint: string }[];
  readonly own: readonly EnvPointView[];
  /** Points whose rule stands against a place read. */
  readonly hits: number;
  /** What differs from the catalogue S13 was confirmed with; empty when nothing does or it never was. */
  readonly changes: readonly string[];
  /** The picture of the environment with the project in it, or null where the catalogue has none. */
  readonly picture: PictureView | null;
  /** The coverage target this catalogue sets for TE4, or null where it keeps the fixed one. */
  readonly coverage: number | null;
}

const pointLine = (p: EnvPoint) => T().environment.changes.point(p.text, p.must, ruleWords(p.rule));

/** What differs between the catalogue an answer rested on and the one that lies there now. */
export function catalogueChanges(before: Catalogue, now: Catalogue): string[] {
  const out: string[] = [];
  const t = T().environment.changes;
  if (before.version !== now.version) out.push(t.version(before.version, now.version));
  if (before.name !== now.name) out.push(t.name(before.name, now.name));
  if (before.owner !== now.owner) out.push(t.owner(before.owner, now.owner));
  if (before.about !== now.about) out.push(t.about);
  if ((before.coverage ?? null) !== (now.coverage ?? null)) out.push(t.coverage(before.coverage ?? COVERAGE_TARGET, now.coverage ?? COVERAGE_TARGET));
  const was = new Map(before.tighten.map((t) => [t.id, t.why]));
  const is = new Map(now.tighten.map((t) => [t.id, t.why]));
  for (const [id, why] of is) {
    if (!was.has(id)) out.push(t.tightNew(id));
    else if (was.get(id) !== why) out.push(t.tightWhy(id));
  }
  for (const id of was.keys()) if (!is.has(id)) out.push(t.tightGone(id));
  const old = new Map(before.own.map((p) => [p.id, p]));
  const fresh = new Map(now.own.map((p) => [p.id, p]));
  for (const [id, p] of fresh) {
    const prior = old.get(id);
    if (!prior) out.push(t.ownNew(id, pointLine(p)));
    else if (pointLine(prior) !== pointLine(p) || JSON.stringify(prior.rule) !== JSON.stringify(p.rule)) out.push(t.ownChanged(id, pointLine(prior), pointLine(p)));
  }
  for (const [id, p] of old) if (!fresh.has(id)) out.push(t.ownGone(id, p.text));
  out.push(...pictureChanges(before.picture ?? null, now.picture));
  return out;
}

/**
 * The chosen catalogue with its effect here. `fixed` are the points of the fixed catalogue as
 * they stand without it, so that "becomes mandatory" means: through this catalogue alone.
 * `classified` is false before a classification exists: which points apply is not known then,
 * and the effect of each is left open instead of being guessed.
 */
export function environmentOf(
  file: CatalogueFile & { catalogue: Catalogue }, readings: Readings, fixed: readonly PointView[], snapshot: EnvSnapshot | null,
  /** Where the project sits in the picture, and what the overview says about the net. */
  placed: { readonly position: Position | null; readonly claims: readonly Claim[] } = { position: null, claims: [] },
  classified = true,
): EnvView {
  const c = file.catalogue;
  const picture = c.picture ? pictureView(c.picture, placed.position, readings, placed.claims, KNOWN_PROTOCOLS) : null;
  const own = c.own.map((point) => comparePoint(point, readings, picture));
  return {
    key: file.key, name: c.name, version: c.version, owner: c.owner, about: c.about, file: file.file, hash: file.hash, modified: file.modified, builtIn: file.builtIn === true,
    tighten: c.tighten.map(({ id, why }) => {
      const point = fixed.find((p) => p.id === id);
      return { id, text: point?.text ?? "", why, effect: !classified ? "later" : !point?.applies ? "off" : point.must ? "already" : "becomes", when: point?.when ?? "", whenHint: point?.whenHint ?? "" };
    }),
    own, hits: own.filter((p) => p.state === "hit").length,
    changes: snapshot && snapshot.key === file.key && snapshot.hash !== file.hash ? catalogueChanges(snapshot.catalogue, c) : [],
    picture,
    coverage: c.coverage ?? null,
  };
}
