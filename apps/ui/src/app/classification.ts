import { planName } from "./names.js";
import type { CheckPoint, Classification, ClassRow, Environment, Evidence, Frame, Place, Summary } from "./api.js";
import { T } from "./i18n/index.js";

/**
 * What the classification page and the window beside it say, apart from the markup. The
 * service decides what is pre-set, what is confirmed and which points follow; here is only
 * how that is put into words. Nothing here turns "nothing found" into a "no".
 */

/**
 * A record whose entries are read from the texts of the current language at each access, so
 * that the exported tables below keep their form and still follow the language.
 */
function live<K extends string, V>(keys: readonly K[], read: (key: K) => V): Readonly<Record<K, V>> {
  const out = {} as Record<K, V>;
  for (const key of keys) Object.defineProperty(out, key, { get: () => read(key), enumerable: true });
  return out;
}

export const TAGS: Readonly<Record<Evidence["kind"], string>> = live(["fact", "ai", "vg", "you", "zu"], (k) => T().classification.tags[k]);

/** What a catalogue's "make mandatory" does to a point here. */
export const TIGHTEN_EFFECT: Readonly<Record<Environment["tighten"][number]["effect"], string>> = live(["becomes", "already", "off", "later"], (k) => T().classification.tighten[k]);

/** The values are what the service stores; only label and explanation follow the language. */
export const THREATS: readonly { value: "ki-fehler" | "feindliche-quelle"; label: string; say: string }[] = (["ki-fehler", "feindliche-quelle"] as const).map((value) => ({
  value,
  get label() { return T().classification.threats[value].label; },
  get say() { return T().classification.threats[value].say; },
}));

/** How an environment is named beside its points: a catalogue by its version, a built-in situation as what it is. */
export const envName = (e: Pick<Environment, "name" | "version" | "builtIn">) => (e.builtIn ? T().classification.envBuiltIn(e.name, e.version) : T().classification.envCatalogue(e.name, e.version));

/** What the frame still lacks before a question can go to a model. */
export function frameLacks(s: Pick<Summary, "threat" | "frame">): string[] {
  const t = T().classification;
  return [...(s.frame.choice === null ? [t.lacksEnv] : []), ...(s.threat === null ? [t.lacksThreat] : [])];
}

/** The strip above the work: what the review is held for, in one line. */
export function frameLine(s: Pick<Summary, "threat" | "frame">): { env: string; threat: string; set: boolean } {
  const f = s.frame;
  const at = f.environment?.picture?.position, node = at ? f.environment?.picture?.nodes.find((n) => n.id === at.node) : undefined;
  const service = node?.services.find((x) => x.id === at?.service);
  const t = T().classification;
  return {
    env: f.choice === null ? t.notSet : f.label === null ? t.catalogueLost : `${f.label}${node ? `${t.onNode(node.name)}${service ? t.asService(service.name) : ""}` : f.environment?.picture ? t.onNoNode : ""}`,
    threat: s.threat === null ? t.notSet : s.threat === "feindliche-quelle" ? t.threatHostile : t.threatAi,
    set: frameLacks(s).length === 0,
  };
}

/** At most this many points are spelled out on a card; the rest is counted, never dropped silently. */
export const HITS_SHOWN = 3;

/**
 * How the frame's page leads: two questions, the first unanswered one is the one to answer
 * now. A catalogue that is gone leaves the first question open again, though something was set.
 */
export interface FrameGuide { envDone: boolean; threatDone: boolean; now: "env" | "threat" | null; head: string }

export function frameGuide(s: Pick<Summary, "threat" | "frame">): FrameGuide {
  const lost = s.frame.choice !== null && s.frame.label === null;
  const envDone = s.frame.choice !== null && !lost, threatDone = s.threat !== null;
  const open = frameLacks(s);
  const t = T().classification;
  return {
    envDone, threatDone, now: !envDone ? "env" : !threatDone ? "threat" : null,
    head: open.length === 2 ? t.guideTwo
      : open.length === 1 ? t.guideOne(open[0]!)
      // Set once, so the service lets questions through; the page still asks again.
      : lost ? t.guideLost
      : t.guideDone,
  };
}

/**
 * What stands at an answer before it is chosen, in one line: only what was read against it.
 * Never "fits": an answer without a line has nothing read against it, and the page says once
 * that this does not mean it fits.
 */
export function optionBrief(o: Frame["options"][number]): { kind: "against" | "position" | "plain" | "none"; lead: string; items: { text: string; places: Place[] }[]; more: string } {
  const none = { items: [], more: "" };
  const t = T().classification;
  if (o.against > 0) {
    const rest = o.hits.length - HITS_SHOWN;
    return { kind: "against", lead: t.briefAgainst, items: o.hits.slice(0, HITS_SHOWN).map((h) => ({ text: t.quote(h.text), places: h.places })),
      more: rest > 0 ? t.briefMore(rest) : "" };
  }
  if (o.needsPosition) return { kind: "position", lead: t.briefPosition, ...none };
  if (o.rules === 0) return { kind: "plain", lead: t.briefPlain, ...none };
  return { kind: "none", lead: "", ...none };
}


/**
 * A path cut after each slash, so that a long one can wrap there and nowhere else first. The
 * pieces put together are the path as it was: nothing is shortened, the full path stays
 * visible and the click on it stays.
 */
export function pathPieces(path: string): string[] {
  return path.split(/(?<=\/)/).filter((piece) => piece !== "");
}

/** The points of the chosen answer that something read stands against, each in full: what the environment says, then what was read. */
export function optionHits(o: Frame["options"][number]): { list: { id: string; says: string; read: string; places: Place[] }[]; more: string; note: string } {
  const t = T().classification;
  const says = o.kind === "simple" ? t.hitSimple : t.hitCatalogue;
  const rest = o.hits.length - HITS_SHOWN;
  return {
    list: o.hits.slice(0, HITS_SHOWN).map((h) => ({ id: h.id, says: says(h.text, h.id), read: h.result, places: h.places })),
    more: rest > 0 ? t.hitsMore(rest) : "",
    note: o.hits.length === 0 ? "" : t.hitsNote,
  };
}

export const GROUPS: readonly { key: ClassRow["group"]; title: string; sub: string; hint: string }[] = (["tut", "sie", "auch"] as const).map((key) => ({
  key,
  get title() { return T().classification.groups[key].title; },
  get sub() { return T().classification.groups[key].sub; },
  get hint() { const g = T().classification.groups[key]; return "hint" in g ? g.hint : ""; },
}));

export function when(iso: string): string {
  const date = new Date(iso);
  const t = T();
  return Number.isNaN(date.getTime()) ? t.classification.whenUnknown
    : t.classification.whenAt(date.toLocaleString(t.common.locale, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }));
}

/** What a row still lacks before it can be confirmed; a reason being typed counts before it is stored. */
export function lacks(row: ClassRow, draft?: string): ClassRow["needs"] {
  if (row.kind === "yn" && row.changed) return (draft ?? row.reason).trim() === "" ? "reason" : null;
  return row.needs;
}

export function confirmLabel(row: ClassRow, draft?: string): string {
  const t = T().classification;
  if (row.status === "confirmed") return t.confirmed;
  const need = lacks(row, draft);
  return need === "pick" ? (row.id === "S13" ? t.setInFrameFirst : t.pickFirst) : need === "reason" ? t.reasonFirst : need === "text" ? t.textFirst : t.confirm;
}

/** Where the answer shown comes from, in the few words beside it. */
export function presetNote(row: ClassRow): string {
  const t = T().classification;
  if (row.changed) return t.presetChanged;
  if (row.id === "S12" || row.id === "S13") return row.value === null ? t.presetFrameNone : t.presetFrameSet;
  if (row.kind === "pick") return row.value === null ? t.presetNone : "";
  if (row.value === null) return "";
  return row.kind === "yn" && !row.found ? t.presetNothingFound : t.presetTicked;
}

/** Rows that need a look of their own: a contradiction, a departure, or a basis that changed. Picks are single anyway. */
export function lookRows(c: Pick<Classification, "rows">): string[] {
  return c.rows.filter((r) => r.status !== "confirmed" && r.kind !== "pick" && (r.look !== null || r.changed || r.status === "reopened")).map((r) => planName(r.id) === r.id ? r.label : planName(r.id));
}

export interface Note { kind: "fixed" | "warn" | "soft"; text: string }

/** What stands above the questions: what was read, what it cannot see, and where the classification stands. */
export function headNotes(c: Classification): Note[] {
  const t = T().classification;
  const notes: Note[] = [{ kind: "soft", text: t.headRead(c.read.codeFiles, c.read.guidanceFiles, when(c.read.overviewAt), c.read.overviewState) }];
  if (c.read.blind.length > 0) {
    notes.push({ kind: "warn", text: t.headBlind(c.read.blind.map((b) => `${b.ext}: ${b.files}`).join(", ")) });
  }
  if ((c.read.uncovered ?? 0) > 0) {
    notes.push({ kind: "warn", text: t.headUncovered(c.read.uncovered ?? 0) });
  }
  if (c.read.stale > 0) {
    notes.push({ kind: "warn", text: t.headStale(c.read.stale) });
  }
  if (c.fixed) {
    notes.push({ kind: "fixed", text: t.headFixed(when(c.fixed.at), c.fixed.state, when(c.fixed.overviewAt)) });
  } else if (c.wasFixed) {
    notes.push({ kind: "warn", text: t.headWasFixed(when(c.wasFixed.at), c.reopened.map(planName)) });
  } else if (c.reopened.length > 0) {
    notes.push({ kind: "warn", text: t.headReopened(c.reopened.map(planName)) });
  }
  const look = lookRows(c);
  if (!c.fixed && look.length > 0) notes.push({ kind: "warn", text: t.headLook(look) });
  return notes;
}

/** What stands above the target environment: whose statement it is, and what has changed. */
export function envNotes(e: Environment): { kind: "envnote" | "warn"; text: string }[] {
  const t = T().classification;
  const notes: { kind: "envnote" | "warn"; text: string }[] = [{ kind: "envnote", text: e.builtIn ? t.envNoteBuiltIn : t.envNoteCatalogue }];
  if (e.changes.length > 0) notes.push({ kind: "warn", text: t.envChanges(e.changes.join(" ")) });
  if (e.hits > 0) notes.push({ kind: "warn", text: t.envHits(e.hits) });
  return notes;
}

export interface Follow {
  applies: number; total: number;
  /** Mandatory points of the fixed catalogue, and those of the target environment's own. */
  must: CheckPoint[]; envMust: CheckPoint[]; info: CheckPoint[]; off: CheckPoint[];
  /** Which catalogues the figures count. */
  sources: string;
  /** The chosen environment's name: "may go" then means into this environment. */
  environment: string | null;
  /** On what the figures rest: laid down, or provisional and why. */
  basis: string;
  high: boolean;
}

/** The check points that follow from the answers as they stand now. */
export function followOf(c: Classification): Follow {
  const applies = c.points.filter((p) => p.applies);
  const t = T().classification;
  return {
    applies: applies.length, total: c.points.length,
    must: applies.filter((p) => p.must && p.source === "katalog"), envMust: applies.filter((p) => p.must && p.source === "zielumgebung"),
    info: applies.filter((p) => !p.must), off: c.points.filter((p) => !p.applies),
    sources: c.environment
      ? t.sourcesEnv(c.points.filter((p) => p.source === "katalog").length, c.environment.own.length, envName(c.environment))
      : t.sourcesNone(c.points.length),
    environment: c.environment?.name ?? null,
    basis: c.fixed ? t.basisFixed : t.basisProvisional(c.confirmed, c.total, c.need === null),
    high: c.need === "hoch",
  };
}

/** For the status bar: where the classification stands, in the few words a cell there has room for. */
export function classShort(c: Classification): string {
  const t = T().classification;
  return t.short(c.fixed ? t.stateFixed : c.wasFixed || c.reopened.length > 0 ? t.stateReopened(c.confirmed, c.total) : t.stateConfirmed(c.confirmed, c.total));
}

/** The same in full, for the cell's tooltip. */
export function classLine(c: Classification): string {
  const t = T().classification;
  const state = c.fixed ? t.stateFixed : c.wasFixed || c.reopened.length > 0 ? t.stateReopenedFull(c.confirmed, c.total) : t.stateConfirmed(c.confirmed, c.total);
  // The need is a stored value ("normal", "hoch"); only its label follows the language.
  const need = c.need === null ? t.needOpen : t.needs[c.need] ?? c.need;
  return t.line(state, need, c.environment ? envName(c.environment) : null);
}
