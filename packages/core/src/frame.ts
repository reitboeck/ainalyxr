import { pointsFor, type ClassView, type Conditions, type Place, type Readings } from "./classification.js";
import { comparePoint, environmentOf, type Catalogue, type CatalogueFile, type EnvSnapshot, type EnvView } from "./environment.js";
import { KNOWN_PROTOCOLS } from "./facts.js";
import { T, type CoreTexts } from "./i18n.js";
import { pictureView, positionIn, type Position } from "./picture.js";

/**
 * The frame of a review: what it is held for. The user sets it before the first question goes
 * to a model, beside the threat assumption, and can change it at any time (decision 28
 * ). Contracts:
 *
 * - ainalyxr never proposes an environment: where a project will run is not in its code. It
 *   shows beside every choice what it has read, and "nothing read against it" is not "fits".
 * - "Not known yet" is a choice of its own, not the absence of one. Without any choice no
 *   question goes to a model.
 * - A simple situation is a catalogue built into ainalyxr: it tightens and never switches a
 *   point off, like the user's own catalogue. Which points a situation makes mandatory
 *   stands in docs/en/engineering/catalogue.md; proposal 3 is accepted (decision 72).
 * - Nothing here is sent to a model. What a result of a model rests on when the environment
 *   is part of the question is not built yet.
 */
export type EnvChoice =
  | { readonly kind: "unknown" }
  | { readonly kind: "simple"; readonly key: string }
  /** A catalogue file by its key, and where the user set the project in its picture. */
  | { readonly kind: "catalogue"; readonly key: string; readonly position: Position | null };

export interface Situation {
  readonly key: string;
  readonly name: string;
  readonly say: string;
  /** Whether the project takes connections there, and whether it reaches others at all. */
  readonly service: boolean;
  readonly net: boolean;
  readonly catalogue: Catalogue;
}

/**
 * Changes with the proposal; a confirmation of S13 is bound to it like to a file's hash. It is a
 * stored value and stays the same in every language; how it is shown is `T().frame.version`.
 */
export const SITUATIONS_VERSION = "Vorschlag 3";

type SituationKey = keyof CoreTexts["frame"]["situations"];
type OwnId = keyof CoreTexts["frame"]["points"];
type WhyId = keyof CoreTexts["frame"]["why"];
// The rules compare tokens of what ainalyxr reads; they stay the same in every language.
const SN1 = { id: "SN1", must: true, rule: { forbid: "Netz" } } as const;
const NO_INBOUND = { id: "SN2", must: true, rule: { forbid: "Eingang" } } as const;
const OWN_NET = { id: "SN3", must: true, rule: { show: "Netz" } } as const;
const SIGN_IN = { id: "SN4", must: true, rule: { show: "Eingang" } } as const;
const ENCRYPTED = { id: "SN5", must: true, rule: { show: "Netz" } } as const;

/** Name, words and catalogue texts are read in the language set at each access; key, reach, points and rules never change. */
const situation = (key: SituationKey, service: boolean, net: boolean, tighten: readonly WhyId[], own: readonly (Omit<Catalogue["own"][number], "text"> & { readonly id: OwnId })[]): Situation => ({
  key, service, net,
  get name() { return T().frame.situations[key].name; },
  get say() { return T().frame.situations[key].say; },
  get catalogue(): Catalogue {
    const f = T().frame;
    return {
      name: f.situations[key].name, version: f.version, owner: f.owner, about: f.situations[key].about,
      tighten: tighten.map((id) => ({ id, why: f.why[id] })), own: own.map((point) => ({ ...point, text: f.points[point.id] })), picture: null,
    };
  },
});

/** The simple situations on offer, from the smallest reach to the widest. */
export const SITUATIONS: readonly Situation[] = [
  situation("einzel", false, false, [], [SN1, NO_INBOUND]),
  // User request, 2026-12-04; its points chosen by the user from a proposal (decision 30).
  situation("einzel-internet", false, true, ["RE1"], [NO_INBOUND, ENCRYPTED]),
  // User request, 2026-12-05; its points chosen by the user from a proposal (decision 49).
  situation("mobil", false, true, ["RE1", "DS2", "DF2"], [NO_INBOUND, ENCRYPTED]),
  situation("platz", false, true, ["RE1"], [NO_INBOUND, OWN_NET]),
  situation("dienst", true, true, ["RE4", "RE1"], [OWN_NET]),
  situation("internet", true, true, ["RE4", "RE1", "SE2", "DF1", "SC2"], [SIGN_IN, ENCRYPTED]),
];

/** A simple situation as a catalogue file, so that everything that reads catalogues reads it too. A file name cannot contain "/". */
export const situationFile = (s: Situation): CatalogueFile & { catalogue: Catalogue } =>
  ({ key: `lage/${s.key}`, file: "", hash: `eingebaut:${s.key}:${SITUATIONS_VERSION}`, modified: "", catalogue: s.catalogue, error: null, builtIn: true });

type Raw = Record<string, unknown>;
const record = (value: unknown): Raw => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Raw) : {});

/** A choice as it comes from outside or from a stored file, or null when it has no known form. */
export function readEnvChoice(input: unknown): EnvChoice | null {
  const raw = record(input);
  if (raw["kind"] === "unknown") return { kind: "unknown" };
  if (typeof raw["key"] !== "string" || raw["key"] === "" || raw["key"].length > 200) return null;
  if (raw["kind"] === "simple") return SITUATIONS.some((s) => s.key === raw["key"]) ? { kind: "simple", key: raw["key"] } : null;
  if (raw["kind"] !== "catalogue") return null;
  const at = raw["position"] === null || raw["position"] === undefined ? null : record(raw["position"]);
  if (at && (typeof at["node"] !== "string" || !(at["service"] === null || typeof at["service"] === "string"))) return null;
  return { kind: "catalogue", key: raw["key"], position: at ? { node: at["node"] as string, service: at["service"] as string | null } : null };
}

type Readable = CatalogueFile & { catalogue: Catalogue };

/** The choice against what lies there now: the catalogue it means, and what it says about the project. */
export interface Resolved {
  readonly choice: EnvChoice | null;
  /** Null without a choice, with "not known yet", and where the chosen catalogue is gone. */
  readonly file: Readable | null;
  /** The position as it exists in the picture now; null where it never was set or is gone. */
  readonly position: Position | null;
  /** The position as the user set it, also where the picture no longer has it: the picture view says then that it is lost. */
  readonly stored: Position | null;
  /** How the choice is named: in the strip, and as the answer to S13. Null without a choice or with a catalogue that is gone. */
  readonly label: string | null;
  /** A chosen catalogue no longer lies there or cannot be read. */
  readonly gone: boolean;
  /** Null where the environment says nothing about it. */
  readonly service: boolean | null;
  readonly net: boolean | null;
}

export function resolveEnv(choice: EnvChoice | null, catalogues: readonly CatalogueFile[]): Resolved {
  const none = { choice, file: null, position: null, stored: null, gone: false, service: null, net: null };
  if (!choice) return { ...none, label: null };
  if (choice.kind === "unknown") return { ...none, label: T().frame.unknown };
  if (choice.kind === "simple") {
    const s = SITUATIONS.find((x) => x.key === choice.key);
    return s ? { ...none, file: situationFile(s), label: s.name, service: s.service, net: s.net } : { ...none, label: null, gone: true };
  }
  const file = catalogues.find((c): c is Readable => c.catalogue !== null && c.key === choice.key);
  if (!file) return { ...none, label: null, gone: true };
  const picture = file.catalogue.picture;
  const position = picture ? positionIn(picture, choice.position) : null;
  return {
    ...none, file, position, stored: picture ? choice.position : null, label: T().frame.catalogueLabel(file.catalogue.name, file.catalogue.version),
    // Only a set position says something: without it the picture is about the environment, not about the project.
    // A picture says nothing about "no net": a way that is missing is not drawn, never blocked.
    service: position ? position.service !== null : null,
  };
}

/** One point of an environment that something read stands against. */
export interface FrameHit {
  readonly id: string;
  readonly text: string;
  /** What was read, as the comparison says it. */
  readonly result: string;
  readonly places: readonly Place[];
}

export interface FrameOption {
  readonly kind: "simple" | "catalogue";
  readonly key: string;
  readonly name: string;
  readonly say: string;
  readonly picture: boolean;
  /** How many points of the fixed catalogue it makes mandatory, and how many of its own it brings. */
  readonly tighten: number;
  readonly own: number;
  /** Points with a rule ainalyxr compares, and how many of them stand against a place read. */
  readonly rules: number;
  readonly against: number;
  /**
   * Each of those: the point in its own words, what was read, and where. A bare count says
   * neither which rule nor what was read, and reads like a verdict.
   */
  readonly hits: readonly FrameHit[];
  /** The rules that refer to the picture are not compared before the project stands in it. */
  readonly needsPosition: boolean;
}

export interface FrameView {
  readonly choice: EnvChoice | null;
  readonly label: string | null;
  /** What is missing or lost, in a sentence; null when the frame is whole. */
  readonly problem: string | null;
  readonly options: readonly FrameOption[];
  /** Catalogue files that cannot be read, with the reason. They are not on offer. */
  readonly broken: readonly { readonly file: string; readonly error: string }[];
  /** The chosen environment against what was read; null without one. */
  readonly environment: EnvView | null;
  /** What was read without AI that an environment is about, as counts of places. */
  readonly read: { readonly listening: number; readonly net: number; readonly writing: number; readonly programs: number };
  readonly proposal: string;
}

const NOTHING: Conditions = { S2: false, S3: false, S4: false, S5: false, S7: false, S8: false, tests: false, trennung: false, ausschluss: false };

/**
 * The frame as shown. `classification` is null before there is one; the environment is then
 * shown against what was read alone, and which points it makes mandatory shows later.
 */
export function frameOf(
  choice: EnvChoice | null, catalogues: readonly CatalogueFile[], readings: Readings, classification: ClassView | null, snapshot: EnvSnapshot | null = null,
): FrameView {
  const resolved = resolveEnv(choice, catalogues);
  const option = (kind: FrameOption["kind"], key: string, say: string, file: Readable): FrameOption => {
    const c = file.catalogue;
    const position = resolved.file?.key === file.key ? resolved.stored : null;
    const picture = c.picture ? pictureView(c.picture, position, readings, [], KNOWN_PROTOCOLS) : null;
    const points = c.own.filter((point) => point.rule !== null).map((point) => comparePoint(point, readings, picture));
    const against = points.filter((point) => point.state === "hit");
    return {
      kind, key, name: c.name, say, picture: picture !== null, tighten: c.tighten.length, own: c.own.length, rules: points.length, against: against.length,
      hits: against.map((point) => ({ id: point.id, text: point.text, result: point.result, places: point.places })), needsPosition: points.some((point) => point.state === "unset"),
    };
  };
  const count = (kind: string) => readings.signals.filter((s) => s.kind === kind).length;
  const file = resolved.file;
  const t = T().frame;
  return {
    choice, label: resolved.label,
    problem: !choice ? t.problem.notSet
      : resolved.gone ? t.problem.gone(choice.kind === "catalogue" ? choice.key.slice(0, 80) : "")
      : file?.catalogue.picture && file.catalogue.picture.nodes.length > 0 && !resolved.position
        ? (choice.kind === "catalogue" && choice.position ? t.problem.lost : t.problem.notPlaced)
      : null,
    options: [
      ...SITUATIONS.map((s) => option("simple", s.key, s.say, situationFile(s))),
      ...catalogues.filter((c): c is Readable => c.catalogue !== null).map((c) => option("catalogue", c.key, t.optionSay(c.catalogue.version, c.catalogue.owner), c)),
    ],
    broken: catalogues.filter((c) => c.catalogue === null).map((c) => ({ file: c.file, error: c.error ?? "" })),
    environment: classification ? classification.environment
      : file ? environmentOf(file, readings, pointsFor(NOTHING, false, false), snapshot, { position: resolved.stored, claims: [] }, false) : null,
    read: { listening: count("Eingang"), net: readings.effects.filter((e) => e.kind === "Netz").length, writing: count("Schreiben"), programs: readings.effects.filter((e) => e.kind === "Programme").length },
    proposal: t.version,
  };
}
