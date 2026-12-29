import { comparePoint, environmentOf, type Catalogue, type EnvSnapshot, type EnvView } from "./environment.js";
import { KNOWN_PROTOCOLS, linesOf, type Link } from "./facts.js";
import type { Resolved } from "./frame.js";
import { T, textsIn, type CoreTexts } from "./i18n.js";
import { pictureView, type Claim } from "./picture.js";
import type { Effect } from "./types.js";

/**
 * The classification ("Einstufung"): thirteen questions and three further conditions decide
 * which check points apply to a project and which of them are mandatory. ainalyxr pre-sets
 * what it can read; the user confirms or changes, and decides what cannot be read.
 *
 * Three things are kept apart everywhere: what a tool read (fact), what the overview says
 * (claim of a model), and what the user laid down. A pre-set answer is none of the user's
 * until it is confirmed, and "nothing found" is never a "no" by itself.
 *
 * The table of check points is docs/en/engineering/catalogue.md (taken over by
 * the user on 2026-11-25). What each answer is pre-set from is a proposal of the sketch
 * the accepted sketch, accepted on 2026-12-04; the name lists below are hints,
 * written for Python, JavaScript/TypeScript and Java, and they miss detours.
 */

// ------------------------------------------------------------------ facts read without AI

export type SignalKind = "Eingang" | "Schreiben" | "Nebenläufig" | "Geheimnis";

export interface Signal {
  readonly file: string;
  readonly line: number;
  readonly kind: SignalKind;
}

/**
 * Names that hint at a secret. A bare "token" is left out on purpose: in a parser or a
 * model client it means something else, and a wrong "yes" here makes four points mandatory.
 */
const secretNames = /(?:password|passwort|kennwort|passwd|secret|geheimnis|api[_-]?key|access[_-]?token|auth[_-]?token|refresh[_-]?token|bearer|credential|private[_-]?key)/i;

const signalPatterns: readonly (readonly [SignalKind, RegExp])[] = [
  ["Eingang", /\.listen\(|\.bind\(\s*\(|\bserve_forever\(|\b(?:HTTPServer|ThreadingHTTPServer|TCPServer|UDPServer|socketserver|ServerSocket|WebSocketServer)\b|\bcreateServer\(|\buvicorn\.run\(|\b(?:Flask|FastAPI)\(|@(?:app|router)\.(?:route|get|post|put|delete)\(|@(?:RestController|RequestMapping|GetMapping|PostMapping)\b|\bexpress\(\)/],
  ["Schreiben", /(?<![\w.])open\([^)\n]*,\s*["'](?:[wax]|r\+)[bt+]*["']|\.(?:write_text|write_bytes)\(|\b(?:json|pickle|yaml)\.dump\(|\bcsv\.writer\(|\b(?:sqlite3|shelve|dbm)\.|\bos\.(?:remove|unlink|rename|replace|makedirs)\(|\bshutil\.(?:copy|move|rmtree)|\b(?:writeFile|appendFile|createWriteStream|writeFileSync|appendFileSync)\b|\blocalStorage\.setItem\(|\b(?:FileWriter|FileOutputStream|BufferedWriter|PrintWriter|PreparedStatement|EntityManager|JdbcTemplate)\b|\bFiles\.(?:write|writeString|delete|move|copy)\(|\bINSERT\s+INTO\b|\bUPDATE\s+\w+\s+SET\b/],
  ["Nebenläufig", /\b(?:threading|multiprocessing|asyncio)\.|\bconcurrent\.futures\b|\bnew\s+Thread\(|\b(?:ExecutorService|CompletableFuture|Runnable)\b|\bsynchronized\b|worker_threads|\bnew\s+Worker\(|\bgo\s+func\b/],
  ["Geheimnis", secretNames],
];

/** Hints in code, by fixed and visible name lists. A hit is a place to look at, not a finding. */
export function signalsOf(file: string, text: string): Signal[] {
  const signals: Signal[] = [];
  linesOf(text).forEach((line, index) => {
    if (/^\s*(?:#|\/\/)/.test(line)) return;
    for (const [kind, pattern] of signalPatterns) {
      if (pattern.test(line)) signals.push({ file, line: index + 1, kind });
    }
  });
  return signals;
}

export type GuidanceKind = "Geheimnis" | "Umgebung" | "Ausschluss";

export interface GuidanceHit {
  readonly file: string;
  readonly line: number;
  readonly kind: GuidanceKind;
  /** The line as it stands, shortened. Shown as text. */
  readonly quote: string;
  /** For "Umgebung": the word that was found. */
  readonly word: string;
}

const environmentWords = /\b(Windows|Linux|macOS|Mac OS|Unix|Docker|Kubernetes|Container|Browser|Cloud|AWS|Azure|Arbeitsplatz|Desktop|Android|iOS)\b/i;
const exclusionWords = /\b(?:must not|do not|don't|never|shall not|not allowed|forbidden|darf nicht|dürfen nicht|niemals|nicht erlaubt|verboten)\b/i;
const guidancePatterns: readonly (readonly [GuidanceKind, RegExp])[] = [["Geheimnis", secretNames], ["Umgebung", environmentWords], ["Ausschluss", exclusionWords]];

const cut = (text: string, max = 220): string => {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? clean.slice(0, max - 1) + "…" : clean;
};

/** Words in a guidance file that bear on the classification. A word is a hint, not a requirement read. */
export function guidanceHitsOf(file: string, text: string): GuidanceHit[] {
  const hits: GuidanceHit[] = [];
  linesOf(text).forEach((line, index) => {
    for (const [kind, pattern] of guidancePatterns) {
      const match = pattern.exec(line);
      if (match) hits.push({ file, line: index + 1, kind, quote: cut(line.replace(/^[\s#>*-]+/, ""), 160), word: match[1] ?? match[0] });
    }
  });
  return hits;
}

export interface PackageRef {
  readonly file: string;
  readonly line: number;
  readonly name: string;
}

/** Files ainalyxr reads third-party packages from. Anything else that names packages is not seen. */
export const PACKAGE_FILES: readonly string[] = ["package.json", "pyproject.toml", "requirements.txt", "pom.xml", "build.gradle", "build.gradle.kts", "go.mod", "Cargo.toml"];

/**
 * The project files ainalyxr did not read, as one fact: "no third-party package" must not read
 * as "the project has none" (decision 74). The first three open from the fact; the scope does
 * not change by it. Empty when every project file was read.
 */
export function packageFilesNotRead(readings: Pick<Readings, "notReadPackageFiles">): { text: string; files: string[] }[] {
  const all = readings.notReadPackageFiles;
  if (all.length === 0) return [];
  const t = T().classification;
  const list = (why: "scope" | "deep") => {
    const paths = all.filter((f) => f.why === why).map((f) => f.path);
    return paths.length === 0 ? "" : paths.slice(0, 6).join(", ") + (paths.length > 6 ? t.more(paths.length - 6) : "");
  };
  return [{ text: t.notRead(list("scope"), list("deep")), files: all.slice(0, 3).map((f) => f.path) }];
}

function lineOf(lines: readonly string[], needle: string): number {
  const at = lines.findIndex((line) => line.includes(needle));
  return at < 0 ? 1 : at + 1;
}

/**
 * The third-party packages a project file names, or null where the file could not be read
 * in its form. Packages of the project itself (workspace, file and link references) are not
 * third-party. Only the names are read; versions and what is installed are not.
 */
export function packagesOf(path: string, text: string): PackageRef[] | null {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const lines = linesOf(text);
  const out: PackageRef[] = [];
  const add = (pkg: string, line: number) => { if (pkg !== "") out.push({ file: path, line, name: pkg }); };
  if (name === "package.json") {
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { return null; }
    if (typeof parsed !== "object" || parsed === null) return null;
    for (const key of ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"]) {
      const deps = (parsed as Record<string, unknown>)[key];
      if (typeof deps !== "object" || deps === null) continue;
      for (const [pkg, version] of Object.entries(deps)) {
        if (typeof version === "string" && /^(?:workspace|file|link):/.test(version)) continue;
        add(pkg, lineOf(lines, `"${pkg}"`));
      }
    }
    return out;
  }
  if (name === "requirements.txt") {
    lines.forEach((line, i) => { if (!/^\s*(?:#|-|$)/.test(line)) add(/^\s*([A-Za-z0-9][A-Za-z0-9._-]*)/.exec(line)?.[1] ?? "", i + 1); });
    return out;
  }
  if (name === "pyproject.toml" || name === "Cargo.toml") {
    let section = "";
    let inArray = false;
    lines.forEach((line, i) => {
      const head = /^\s*\[+([^\]]+)\]+\s*$/.exec(line);
      if (head) { section = (head[1] ?? "").trim(); inArray = false; return; }
      if (/^\s*#/.test(line)) return;
      const table = /^(?:tool\.poetry\.(?:group\.[\w-]+\.)?dependencies|dependencies|dev-dependencies|build-dependencies|workspace\.dependencies)$/.test(section);
      if (table) {
        const key = /^\s*([A-Za-z0-9][\w.-]*)\s*=/.exec(line)?.[1] ?? "";
        if (key !== "python" && !/\bpath\s*=|\bworkspace\s*=\s*true/.test(line)) add(key, i + 1);
        return;
      }
      const arrays = section === "project" ? /^\s*dependencies\s*=\s*\[/ : section === "project.optional-dependencies" || section === "dependency-groups" ? /^\s*[\w-]+\s*=\s*\[/ : null;
      if (arrays === null) return;
      const opens = arrays.test(line);
      if (opens) inArray = true;
      if (!inArray) return;
      // Only the string an element starts with is a name; a quoted word inside a marker is not.
      for (const quoted of (opens ? line.slice(line.indexOf("[") + 1) : line).matchAll(/(?:^|[[,])\s*["']([A-Za-z][A-Za-z0-9._-]*)/g)) add(quoted[1] ?? "", i + 1);
      if (line.replace(/"[^"]*"|'[^']*'/g, "").includes("]")) inArray = false;
    });
    return out;
  }
  if (name === "pom.xml") {
    let inside = false;
    lines.forEach((line, i) => {
      if (line.includes("<dependency>")) inside = true;
      const artifact = /<artifactId>\s*([^<\s]+)\s*<\/artifactId>/.exec(line)?.[1];
      if (inside && artifact) add(artifact, i + 1);
      if (line.includes("</dependency>")) inside = false;
    });
    return out;
  }
  if (name === "build.gradle" || name === "build.gradle.kts") {
    lines.forEach((line, i) => add(/^\s*(?:implementation|api|compileOnly|runtimeOnly|testImplementation|testRuntimeOnly|annotationProcessor|classpath)\s*\(?\s*["']([^"']+)["']/.exec(line)?.[1] ?? "", i + 1));
    return out;
  }
  if (name === "go.mod") {
    let block = false;
    lines.forEach((line, i) => {
      if (/^\s*require\s*\(/.test(line)) { block = true; return; }
      if (block && line.includes(")")) { block = false; return; }
      add((block ? /^\s*([^\s/]+\.[^\s]+)\s+v/ : /^\s*require\s+([^\s]+)\s+v/).exec(line)?.[1] ?? "", i + 1);
    });
    return out;
  }
  return null;
}

/** Whether a path looks like a test, by folder or file name. The content is not read for this. */
export function isTestPath(path: string): boolean {
  return /(?:^|\/)(?:tests?|__tests__|specs?)\//i.test(path) || /(?:^|\/)(?:test_[^/]*\.py|[^/]*_test\.(?:py|go)|[^/]*\.(?:test|spec)\.[cm]?[jt]sx?|[^/]*Tests?\.(?:java|kt|cs))$/.test(path);
}

/** Lines that open a test, by a fixed name list per language family; a hit is a place to look, nothing more. */
const TEST_OPEN = /^\s*(?:async\s+)?def\s+test\w*\s*\(|^\s*(?:it|test)(?:\.\w+)?\s*\(|@Test\b|^\s*func\s+Test\w*\s*\(|\[(?:Test|Fact|Theory|TestMethod)\]/;
/** Names of checks in tests: assert, expect, should and the usual relatives. */
const TEST_CHECK = /\bassert\w*\b|\bexpect\s*\(|\.should\b|\bpytest\.raises\b|\bassertThat\b|\bAssert\.\w+|\bt\.(?:Error|Errorf|Fatal|Fatalf|Fail)\b|\bverify\s*\(/;

/**
 * How many tests a test file opens and how many lines in it hold a check, by the name lists
 * above (decision 87). Counted, not understood: a file with tests and no check is a place to look.
 */
export function testChecksOf(text: string): { tests: number; checks: number } {
  let tests = 0;
  let checks = 0;
  for (const line of linesOf(text)) {
    if (TEST_OPEN.test(line)) tests++;
    if (TEST_CHECK.test(line)) checks++;
  }
  return { tests, checks };
}

/** What ainalyxr reads about the tests without running them (decision 87). */
export interface TestReading {
  /** Test files by path that are in scope and go along. */
  readonly scoped: readonly string[];
  /** Per test file in scope with at least one test: tests opened and lines with a check. */
  readonly counts: readonly { readonly file: string; readonly tests: number; readonly checks: number }[];
  /** Source files in scope imported by a test, of all source files in scope; null where imports are not read. */
  readonly reached: { readonly n: number; readonly of: number } | null;
}

/** Everything read without AI that the pre-set answers rest on. Only what is in scope was searched. */
export interface Readings {
  readonly effects: readonly Effect[];
  readonly signals: readonly Signal[];
  /** Every network access with what its line says about protocol and target; the same lines as the effects of kind "Netz". */
  readonly links: readonly Link[];
  readonly guidance: readonly GuidanceHit[];
  readonly packages: readonly PackageRef[];
  /** Project files the packages were read from. */
  readonly packageFiles: readonly string[];
  /** Project files that were found but could not be read in their form. */
  readonly unreadablePackageFiles: readonly string[];
  /** Project files that were not read: out of scope, or deeper than two folders (decision 74). */
  readonly notReadPackageFiles: readonly { readonly path: string; readonly why: "scope" | "deep" }[];
  readonly tests: readonly string[];
  /** Tests in scope, their checks and what they import (decision 87); absent in readings made before. */
  readonly testReading?: TestReading;
  /** Every path ainalyxr has read; a place the overview cites outside of it gets no link. */
  readonly known: ReadonlySet<string>;
}

// ------------------------------------------------------------------ questions

export type QuestionKind = "yn" | "text" | "pick";
export type QuestionGroup = "tut" | "sie" | "auch";

export interface Question {
  readonly id: string;
  /** How a row is named in a sentence: its number, or its title where it has none. */
  readonly label: string;
  readonly group: QuestionGroup;
  readonly title: string;
  readonly kind: QuestionKind;
  readonly options: readonly string[];
  /** What the answer switches on, in words. */
  readonly switches: string;
}

/**
 * The threat assumptions by key, each with the value S12 stores and compares. The values are
 * German in every language: a confirmation of S12 is bound to its value, and the host finds the
 * key by it. How a value is shown in the language set stands in `T().classification.options.S12`.
 */
export const THREAT_LABELS: Readonly<Record<string, string>> = { "ki-fehler": "nur KI-Fehler", "feindliche-quelle": "feindliche Quelle" };

type QuestionId = keyof CoreTexts["classification"]["questions"];

/** Title, label and what the answer switches on are read in the language set at each access; id, kind and options never change. */
const q = (id: QuestionId, group: QuestionGroup, kind: QuestionKind, options: readonly string[] = []): Question => ({
  id, group, kind, options,
  get label() { return /^S\d+$/.test(id) ? id : T().classification.quoted(T().classification.questions[id].title); },
  get title() { return T().classification.questions[id].title; },
  get switches() { return T().classification.questions[id].switches; },
});

/** S1 to S13 as in docs/en/engineering/catalogue.md, and the three conditions the table of points uses besides. */
export const QUESTIONS: readonly Question[] = [
  q("S1", "tut", "text"),
  q("S2", "tut", "yn"),
  q("S3", "tut", "yn"),
  q("S4", "tut", "yn"),
  q("S5", "tut", "yn"),
  q("S6", "tut", "yn"),
  q("S7", "tut", "yn"),
  q("S8", "tut", "yn"),
  q("S9", "sie", "text"),
  q("S10", "sie", "pick", ["normal", "hoch"]),
  q("S11", "sie", "pick", ["von Menschen geschrieben", "von der KI geschrieben, auf Hinweise", "nicht bekannt"]),
  q("S12", "sie", "pick", Object.values(THREAT_LABELS)),
  // Its one option is what the user set in the frame; the classification confirms it and cannot choose another.
  q("S13", "sie", "pick"),
  q("tests", "auch", "yn"),
  q("trennung", "auch", "yn"),
  q("ausschluss", "auch", "yn"),
];

/** How the stored values of a pick are shown in the language set now; empty where a value is its own wording. */
const optionLabels = (id: string): Readonly<Record<string, string>> =>
  (T().classification.options as Readonly<Record<string, Readonly<Record<string, string>>>>)[id] ?? {};

// ------------------------------------------------------------------ what is pre-set, and from what

export interface Place { readonly path: string; readonly line: number }
/** "zu": what the catalogue of the target environment says. */
export type EvidenceKind = "fact" | "ai" | "vg" | "you" | "zu";

export interface Evidence {
  readonly kind: EvidenceKind;
  readonly text: string;
  /** Up to three places to jump to; the text says how many there are in all. */
  readonly places: readonly Place[];
}

export interface Proposal {
  readonly id: string;
  /** Yes/no questions: the pre-set answer. Null for the others. */
  readonly pre: boolean | null;
  /** Yes/no questions: false when the pre-set "no" only means that nothing was found. */
  readonly found: boolean;
  /** Text questions: the pre-set description; picks: a value that is already laid down. Null when there is none. */
  readonly value: string | null;
  readonly evidence: readonly Evidence[];
  /** Why the row needs a look of its own and is left out of the bulk confirmation. */
  readonly look: string | null;
  /** What a confirmation is bound to: when it differs later, the answer is open again. */
  readonly basis: string;
  /** Picks whose choices are not fixed: the values to choose from, and how each is shown. */
  readonly options?: readonly string[];
  readonly labels?: Readonly<Record<string, string>>;
}

/** No frame set: nothing is known about the environment, and S13 has no answer. */
const NO_ENV: Resolved = { choice: null, file: null, position: null, stored: null, label: null, gone: false, service: null, net: null };

/** What the overview says the project talks to over the net (L8), as claims with the places it cites. */
export function netClaims(answer: unknown, known: ReadonlySet<string>): Claim[] {
  return list(record(answer)["L8"]).filter((e) => e["art"] === "Netz")
    .map((e) => ({ text: cut(T().classification.netClaim(str(e["komponente"]), str(e["gegenstelle"])), 200), places: placesOf(e["fundstellen"], known).slice(0, 3) }));
}

type Raw = Record<string, unknown>;
const record = (value: unknown): Raw => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Raw) : {});
const list = (value: unknown): Raw[] => (Array.isArray(value) ? value.map(record) : []);
const str = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

function placesOf(fundstellen: unknown, known: ReadonlySet<string>): Place[] {
  return list(fundstellen).map((f) => ({ path: str(f["datei"]), line: Number(/\d+/.exec(String(f["zeilen"] ?? ""))?.[0] ?? 1) })).filter((p) => known.has(p.path));
}

function hits(kind: "fact" | "vg", found: string, none: string, places: readonly { file: string; line: number }[], tail = ""): Evidence {
  if (places.length === 0) return { kind, text: none, places: [] };
  const sorted = [...places].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  const files = new Set(sorted.map((p) => p.file)).size;
  return {
    kind, places: sorted.slice(0, 3).map((p) => ({ path: p.file, line: p.line })),
    text: `${T().classification.hits(found, sorted.length, files)}${tail}`,
  };
}

const contradiction = (what: string) => T().classification.contradiction(what);
const onlyAi = (what: string) => T().classification.onlyAi(what);

/**
 * The pre-set answers with their origin, from the facts read and the overview's answer.
 * `threat` is the assumption the user laid down before the first call, or null. `env` is the
 * target environment of the frame as it resolves now.
 *
 * The environment only ticks, never unticks: where it says the project takes connections, S2
 * is pre-set "yes" although nothing was read; where it says the opposite and a place was read,
 * the "yes" stays and the difference is named. Otherwise an environment could switch off a
 * check point that the code calls for.
 */
export function proposalsOf(readings: Readings, answer: unknown, threat: string | null, env: Resolved = NO_ENV): Proposal[] {
  const a = record(answer);
  const t = T().classification;
  const NAME_IS_HINT = t.nameIsHint;
  const { known } = readings;
  const signals = (kind: SignalKind) => readings.signals.filter((s) => s.kind === kind);
  const effects = (kind: string) => readings.effects.filter((e) => e.kind === kind);
  const words = (kind: GuidanceKind) => readings.guidance.filter((g) => g.kind === kind);
  const outward = (art: string) => list(a["L8"]).filter((e) => e["art"] === art);

  /** What the overview names under L8 for one kind of outward effect. */
  const l8 = (art: string, entries: readonly Raw[], none: string, tail = ""): Evidence => (entries.length === 0 ? { kind: "ai", text: none, places: [] } : {
    kind: "ai", places: entries.slice(0, 3).flatMap((e) => placesOf(e["fundstellen"], known).slice(0, 1)),
    text: `${t.l8(art, entries.slice(0, 3).map((e) => cut(str(e["gegenstelle"]) || t.noTarget, 90)).join("; "), entries.length - 3)}${tail}`,
  });

  /** Statements of the overview in which a word occurs. A word in a claim is a hint twice removed. */
  const said = (pattern: RegExp, none: string): { n: number; evidence: Evidence } => {
    const texts: { key: string; text: string; at: unknown }[] = [
      { key: "L1", text: str(record(a["L1"])["aussage"]), at: record(a["L1"])["fundstellen"] },
      ...list(a["L2"]).map((e) => ({ key: "L2", text: str(e["funktion"]), at: e["einstieg"] ? [e["einstieg"]] : [] })),
      { key: "L4", text: str(record(a["L4"])["aussage"]), at: record(a["L4"])["fundstellen"] },
      ...list(a["L6"]).map((e) => ({ key: "L6", text: str(e["aufgabe"]), at: e["fundstellen"] })),
      ...list(a["L8"]).map((e) => ({ key: "L8", text: str(e["gegenstelle"]), at: e["fundstellen"] })),
    ].filter((t) => pattern.test(t.text));
    const first = texts[0];
    if (!first) return { n: 0, evidence: { kind: "ai", text: none, places: [] } };
    return { n: texts.length, evidence: {
      kind: "ai", places: texts.slice(0, 3).flatMap((t) => placesOf(t.at, known).slice(0, 1)),
      text: t.said(texts.length, first.key, cut(first.text)),
    } };
  };

  const yn = (id: string, pre: boolean, found: boolean, evidence: Evidence[], look: string | null = null): Proposal =>
    ({ id, pre, found, value: null, evidence, look, basis: JSON.stringify([pre, found, look !== null]) });
  // `bound` is what the confirmation is bound to: the value in German where the value is a text of ainalyxr's, so that a switch of the language reopens nothing.
  const text = (id: string, value: string | null, evidence: Evidence[], bound: string | null = value): Proposal => ({ id, pre: null, found: value !== null, value, evidence, look: null, basis: JSON.stringify([bound]) });
  const pick = (id: string, why: string, value: string | null = null): Proposal =>
    ({ id, pre: null, found: false, value, evidence: [{ kind: "you", text: why, places: [] }], look: null, basis: JSON.stringify([value]), labels: optionLabels(id) });
  /** A fact and a claim about the same thing: the fact decides the pre-set answer, a difference is named. */
  const both = (id: string, fact: Evidence, facts: number, ai: Evidence, claims: number, whatFact: string, whatAi: string): Proposal =>
    yn(id, facts > 0 || claims > 0, facts > 0 || claims > 0, [fact, ai], facts > 0 && claims === 0 ? contradiction(whatFact) : facts === 0 && claims > 0 ? onlyAi(whatAi) : null);

  /** What the environment says about a yes/no question, added to what was read: a line of its own, a look where both differ, and a basis that changes with it. */
  const framed = (p: Proposal, envSays: boolean | null, line: string, look: string | null): Proposal => (envSays === null ? p : {
    ...p, evidence: [...p.evidence, { kind: "zu", text: line, places: [] }], look: look ? (p.look ? `${look} ${p.look}` : look) : p.look,
    basis: JSON.stringify([p.pre, p.found, (look ?? p.look) !== null, envSays]),
  });
  const there = t.there(env.label ?? "");
  const placed = env.choice?.kind === "catalogue" ? t.placed : "";

  const l1 = record(a["L1"]);
  const says = str(l1["vorgabe_sagt"]);
  const net = outward("Netz");
  const fileEntries = outward("Dateien");
  const listen = signals("Eingang");
  const write = signals("Schreiben");
  const secretSaid = said(secretNames, t.saidNone);
  const secretCode = signals("Geheimnis");
  const secretGuide = words("Geheimnis");
  const concurrentSaid = said(/thread|nebenläufig|parallel|asynchron|\basync|gleichzeitig|concurren/i, t.saidNone);
  const concurrent = signals("Nebenläufig");
  const third = list(a["L3"]).filter((e) => /abhängig|fremd|dependen|bibliothek|librar/i.test(str(e["art"])));
  const testClaims = list(a["L3"]).filter((e) => /test/i.test(str(e["art"])));
  const environment = words("Umgebung");
  const environmentWordsFound = [...new Map(environment.map((h) => [h.word.toLowerCase(), h.word])).values()];
  const demanded = str(record(a["L4"])["muster_vorgabe"]);
  // "kein…" or "none": the overview says the guidance demands no pattern; an answer in English says it in English.
  const separation = demanded !== "" && !/^(?:kein|none\b|no\b)/i.test(demanded);
  const exclusions = words("Ausschluss");
  const packageNames = [...new Set(readings.packages.map((p) => p.name))];
  const packageFact: Evidence = readings.packageFiles.length === 0
    ? { kind: "fact", text: t.packagesNoFile(PACKAGE_FILES.join(", ")), places: [] }
    : packageNames.length === 0 ? { kind: "fact", text: t.packagesNone(readings.packageFiles.join(", ")), places: readings.packageFiles.slice(0, 3).map((path) => ({ path, line: 1 })) }
    : { kind: "fact", places: readings.packages.slice(0, 3).map((p) => ({ path: p.file, line: p.line })),
      text: t.packages(readings.packageFiles.length, packageNames.length, packageNames.slice(0, 6).join(", "), packageNames.length - 6) };
  const framedEnv = env.choice !== null && !env.gone;
  /** The pre-set answer of S9 in the texts of one language; a built-in situation is described in that language too. */
  const s9 = (texts: CoreTexts): string => {
    const c = texts.classification;
    const fromGuidance = environmentWordsFound.length === 0 ? c.guidanceNone : c.guidanceSome(environmentWordsFound.slice(0, 8).join(", "));
    if (!framedEnv) return fromGuidance;
    if (!env.file) return c.S9.notKnown(fromGuidance);
    const situation = env.file.builtIn ? (texts.frame.situations as Readonly<Record<string, { name: string; about: string }>>)[env.file.key.slice("lage/".length)] : undefined;
    return cut(situation ? `${situation.name}: ${situation.about}` : `${env.file.catalogue.name}: ${env.file.catalogue.about}`, 400);
  };
  const unreadable: Evidence[] = [
    ...(readings.unreadablePackageFiles.length === 0 ? [] : [{ kind: "fact" as const, text: t.unreadable(readings.unreadablePackageFiles.join(", ")), places: [] }]),
    ...(packageFilesNotRead(readings) ?? []).map((n) => ({ kind: "fact" as const, text: n.text, places: n.files.map((path) => ({ path, line: 1 })) })),
  ];

  return [
    text("S1", str(l1["aussage"]) === "" ? null : cut(str(l1["aussage"]), 600), [
      str(l1["aussage"]) === "" ? { kind: "ai", text: t.S1.none, places: [] } : { kind: "ai", text: t.S1.some, places: placesOf(l1["fundstellen"], known).slice(0, 3) },
      ...(says === "" ? [] : [{ kind: "ai" as const, text: t.S1.says(cut(says)), places: [] }]),
    ]),
    framed(yn("S2", listen.length > 0 || env.service === true, listen.length > 0 || env.service === true, [
      hits("fact", t.S2.found, t.S2.none, listen),
      l8("Netz", net, t.S2.netNone, t.S2.netTail),
    ], listen.length > 0 && net.length === 0 ? contradiction(t.S2.what)
      : listen.length === 0 && net.length > 0 && env.service !== true ? t.S2.netOnly : null),
    env.service, t.S2.env(there, env.service === true, placed),
    env.service === true && listen.length === 0 ? t.S2.envYes
      : env.service === false && listen.length > 0 ? t.S2.envNo : null),
    // That others can be reached there does not say that the project reaches them: only "no net" bears on S3.
    framed(both("S3", hits("fact", t.S3.found, t.S3.none, effects("Netz")), effects("Netz").length,
      l8("Netz", net, t.S2.netNone), net.length, t.S3.whatFact, t.S3.whatAi),
    env.net === false ? false : null, t.S3.env(there),
    env.net === false && effects("Netz").length > 0 ? t.S3.envNo : null),
    yn("S4", secretCode.length + secretGuide.length + secretSaid.n > 0, secretCode.length + secretGuide.length + secretSaid.n > 0, [
      secretGuide.length === 0 ? { kind: "vg", text: t.S4.guidanceNone, places: [] }
        : hits("vg", t.S4.guidanceFound, "", secretGuide, `${t.first(secretGuide[0]?.quote ?? "")}${NAME_IS_HINT}`),
      hits("fact", t.S4.codeFound, t.S4.codeNone, secretCode, NAME_IS_HINT),
      secretSaid.evidence,
    ]),
    yn("S5", write.length > 0, write.length > 0, [
      hits("fact", t.S5.found, t.S5.none, write),
      l8("Dateien", fileEntries, t.S5.filesNone, t.S5.filesTail),
    ], write.length > 0 && fileEntries.length === 0 ? contradiction(t.S5.what)
      : write.length === 0 && fileEntries.length > 0 ? t.S5.filesOnly : null),
    both("S6", hits("fact", t.S6.found, t.S6.none, effects("Programme")), effects("Programme").length,
      l8("Programme", outward("Programme"), t.S6.l8None), outward("Programme").length, t.S6.whatFact, t.S6.whatAi),
    yn("S7", concurrent.length + concurrentSaid.n > 0, concurrent.length + concurrentSaid.n > 0, [
      hits("fact", t.S7.found, t.S7.none, concurrent), concurrentSaid.evidence,
    ], concurrent.length === 0 && concurrentSaid.n > 0 ? onlyAi(t.S7.whatAi) : null),
    both("S8", packageFact, packageNames.length, third.length === 0 ? { kind: "ai", text: t.S8.l3None, places: [] }
      : { kind: "ai", text: t.S8.l3(third.slice(0, 3).map((e) => `${cut(str(e["art"]), 40)}: ${cut(str(e["inhalt"]), 120)}`).join("; "), third.length - 3), places: [] },
      third.length, t.S8.whatFact, t.S8.whatAi),
    text("S9", s9(T()), [
      ...(framedEnv ? [{ kind: "you" as const, text: env.file ? t.S9.youFile(env.file.builtIn === true) : t.S9.youUnknown, places: [] }] : []),
      environment.length === 0 ? { kind: "vg", text: t.S9.wordsNone, places: [] }
        : hits("vg", t.S9.wordsFound, "", environment, `${t.first(environment[0]?.quote ?? "")}${t.S9.wordsTail}`),
    ], s9(textsIn("de"))),
    pick("S10", t.S10),
    pick("S11", t.S11),
    pick("S12", t.S12, threat === null ? null : THREAT_LABELS[threat] ?? null),
    environmentPick(env, readings),
    yn("tests", readings.tests.length + testClaims.length > 0, readings.tests.length + testClaims.length > 0, [
      hits("fact", t.tests.found, t.tests.none, readings.tests.map((file) => ({ file, line: 1 }))),
      testClaims.length === 0 ? { kind: "ai", text: t.tests.l3None, places: [] } : { kind: "ai", text: t.tests.l3(testClaims.slice(0, 2).map((e) => cut(str(e["inhalt"]) || str(e["art"]), 120)).join("; ")), places: [] },
    ], readings.tests.length === 0 && testClaims.length > 0 ? onlyAi(t.tests.whatAi) : null),
    yn("trennung", separation, separation, [
      separation ? { kind: "ai", text: t.trennung.some(cut(demanded)), places: [] }
        : { kind: "ai", text: t.trennung.none, places: [] },
    ]),
    yn("ausschluss", exclusions.length > 0, exclusions.length > 0, [
      exclusions.length === 0 ? { kind: "vg", text: t.ausschluss.none, places: [] }
        : hits("vg", t.ausschluss.found, "", exclusions, `${t.first(exclusions[0]?.quote ?? "")}${t.ausschluss.tail}`),
    ]),
  ].map((p) => (p.id === "S8" ? { ...p, evidence: [...p.evidence, ...unreadable] } : p));
}

/**
 * S13: which target environment the review is held against. The user sets it in the frame,
 * before the first question goes to a model; here it is only confirmed. ainalyxr proposes
 * nothing. The confirmation is bound to the choice, to the hash of the catalogue and to the
 * position in its picture, so that a change of any of them opens the answer again. A rule
 * that stands against a place read needs a look, but does not hinder the classification,
 * because it is judged at the check point.
 */
function environmentPick(env: Resolved, readings: Readings): Proposal {
  const evidence: Evidence[] = [];
  const t = T().classification.S13;
  let look: string | null = null;
  const { choice, file } = env;
  if (!choice) {
    evidence.push({ kind: "you", text: t.notSet, places: [] });
  } else if (env.gone) {
    look = t.gone(choice.kind === "unknown" ? "" : cut(choice.key, 80));
  } else if (!file) {
    evidence.push({ kind: "you", text: t.unknown, places: [] });
  } else {
    const c = file.catalogue;
    const picture = c.picture ? pictureView(c.picture, env.stored, readings, [], KNOWN_PROTOCOLS) : null;
    const points = c.own.map((point) => comparePoint(point, readings, picture));
    const against = points.filter((point) => point.state === "hit");
    evidence.push(
      { kind: "you", text: t.confirmOnly, places: [] },
      file.builtIn
        ? { kind: "zu", text: t.builtIn(c.name, c.version), places: [] }
        : { kind: "zu", text: t.catalogue(c.name, c.version, c.owner, file.file, file.hash.slice(0, 12)), places: [] },
      { kind: "zu", text: t.tightens(file.builtIn === true, c.tighten.length, c.own.length, c.own.filter((point) => point.rule).length), places: [] },
      ...against.slice(0, 3).map((point): Evidence => ({ kind: "fact", text: t.hit(point.id, point.text, point.result), places: point.places })),
    );
    if (against.length > 0) look = t.against(against.length, against.length > 3);
    if (picture && picture.nodes.length > 0) {
      const at = picture.position, node = at ? picture.nodes.find((n) => n.id === at.node) : undefined;
      if (at && node) {
        const service = node.services.find((s) => s.id === at.service);
        evidence.push({ kind: "you", text: t.placedOn(node.name, node.zone, service ? t.asService(service.name, service.protocol, service.port) : null), places: [] });
      } else {
        // Where the project will run is not in the code: ainalyxr proposes nothing, and says what is missing without it.
        const missing = `${picture.lost ?? t.notPlaced}${t.noWays}`;
        look = look ? `${look} ${missing}` : missing;
      }
    }
  }
  return {
    id: "S13", pre: null, found: false, value: env.gone ? null : env.label, evidence, look,
    basis: JSON.stringify(["S13", choice?.kind ?? null, choice && choice.kind !== "unknown" ? choice.key : null, file?.hash ?? null, ...(file?.catalogue.picture ? [env.position] : [])]),
    options: env.gone || env.label === null ? [] : [env.label],
  };
}

// ------------------------------------------------------------------ check points

export interface Conditions {
  readonly S2: boolean; readonly S3: boolean; readonly S4: boolean; readonly S5: boolean; readonly S7: boolean; readonly S8: boolean;
  readonly tests: boolean; readonly trennung: boolean; readonly ausschluss: boolean;
}

interface PointDef {
  readonly id: string;
  /** Read in the language set at each access, like `when`. */
  readonly text: string;
  /** The condition in the words of the table; where ainalyxr computes less than that, it says so. */
  readonly when: string;
  readonly applies: (c: Conditions) => boolean;
  readonly normal: "P" | "I";
  readonly high: "P" | "I";
  /** Mandatory under the assumption "hostile source", whatever the need for protection. */
  readonly hostile: boolean;
}

const always = () => true;
type PointId = keyof CoreTexts["classification"]["points"];
const p = (id: PointId, applies: (c: Conditions) => boolean, normal: "P" | "I", high: "P" | "I", hostile = false): PointDef => ({
  id, applies, normal, high, hostile,
  get text() { return T().classification.points[id].text; },
  get when() { return T().classification.points[id].when; },
});

/** docs/en/engineering/catalogue.md: the 41 points of the fixed catalogue. */
export const POINTS: readonly PointDef[] = [
  p("CX1", always, "I", "P"),
  p("CX2", (c) => c.S2 || c.S3, "P", "P"),
  p("MA1", always, "I", "I"),
  p("MA2", (c) => c.S3, "I", "I"),
  p("MI1", always, "I", "I"),
  p("MI2", always, "I", "I"),
  p("MI3", always, "I", "I"),
  p("NA1", always, "I", "I"),
  p("NA2", always, "I", "I"),
  p("NA3", always, "I", "I", true),
  p("LY1", (c) => c.trennung, "I", "P"),
  p("LY2", always, "I", "I"),
  p("DS1", (c) => c.S5, "I", "P"),
  p("DS2", (c) => c.S5 && c.S4, "P", "P"),
  p("DS3", (c) => c.S5, "I", "P"),
  p("DF1", always, "I", "P"),
  p("DF2", (c) => c.S4, "P", "P"),
  // "Data from outside" has no question of its own; S3 stands in for it, and the text says so.
  p("DF3", (c) => c.S2 || c.S3, "P", "P"),
  p("RE1", (c) => c.S3, "I", "P"),
  p("RE2", always, "I", "P"),
  p("RE3", (c) => c.S7, "I", "P"),
  p("RE4", (c) => c.S2, "I", "P"),
  p("RE5", always, "I", "I"),
  p("SE1", (c) => c.S2, "P", "P"),
  p("SE2", always, "I", "P"),
  // Whether such procedures stand in the code is not read; only S4 counts.
  p("SE3", (c) => c.S4, "P", "P"),
  p("SE4", always, "I", "P", true),
  p("SC1", (c) => c.S8, "P", "P"),
  p("SC2", (c) => c.S8, "I", "P", true),
  p("SC3", (c) => c.S8, "P", "P"),
  p("TE1", always, "I", "P"),
  p("TE2", (c) => c.tests, "I", "P"),
  p("TE3", always, "P", "P"),
  // Coverage, whether tests can find faults, and their depth (decision 87).
  p("TE4", (c) => c.tests, "I", "P"),
  p("TE5", (c) => c.tests, "I", "P"),
  p("TE6", (c) => c.tests, "I", "P"),
  p("UB1", always, "I", "P"),
  p("UB2", always, "P", "P"),
  p("UB3", (c) => c.ausschluss, "P", "P"),
  // The documentation against the product's functions (decision 88).
  p("DO1", always, "I", "P"),
  p("DO2", always, "I", "P"),
];

export interface PointView {
  readonly id: string;
  readonly text: string;
  readonly when: string;
  /** The questions `when` names by their ids, with their titles; empty when it names none. */
  readonly whenHint: string;
  readonly applies: boolean;
  /** Mandatory; only a point that applies can be. */
  readonly must: boolean;
  /** Set where the threat assumption or the target environment alone makes it mandatory. */
  readonly why: string;
  /** "zielumgebung": a point of the environment's own catalogue, not one of the fixed 41; "vorgabe": a statement of the accepted guidance (stage 2). */
  readonly source: "katalog" | "zielumgebung" | "vorgabe";
}

/** Accepted guidance is added later by planOf. Classification lists the two catalogues. */
export interface ClassificationPoint extends PointView {
  readonly source: Exclude<PointView["source"], "vorgabe">;
}

/**
 * The check points as they stand. A catalogue of the target environment only tightens: it
 * makes points that apply mandatory and adds its own; it never takes one away.
 */
export function pointsFor(conditions: Conditions, high: boolean, hostile: boolean, catalogue: Catalogue | null = null): ClassificationPoint[] {
  const tightened = new Set(catalogue?.tighten.map((t) => t.id) ?? []);
  const fixed = POINTS.map((point): ClassificationPoint => {
    const applies = point.applies(conditions);
    const byNeed = (high ? point.high : point.normal) === "P";
    const byThreat = hostile && point.hostile;
    const byEnvironment = tightened.has(point.id);
    return {
      id: point.id, text: point.text, when: point.when, whenHint: conditionHint(point.when), applies, must: applies && (byNeed || byThreat || byEnvironment), source: "katalog",
      why: !applies || byNeed ? "" : [byThreat ? T().classification.whyHostile : "", byEnvironment ? T().classification.whyEnvironment : ""].filter((w) => w !== "").join(", "),
    };
  });
  return [...fixed, ...(catalogue?.own ?? []).map((point): ClassificationPoint => ({ id: point.id, text: point.text, when: T().classification.always, whenHint: "", applies: true, must: point.must, why: "", source: "zielumgebung" }))];
}

/**
 * The questions a condition names by id ("S3", "S2 oder S3"), each with its title in the language
 * set, for a hint beside the bare ids: "S2: Nimmt Verbindungen an · S3: Geht selbst ins Netz".
 * Only S1 to S13 are ids; the further conditions are written out in words already. The condition
 * itself is left as it is; this only explains it, and says nothing about how it was answered.
 */
export function conditionHint(when: string): string {
  const questions = T().classification.questions;
  const ids = [...new Set([...when.matchAll(/\bS(?:1[0-3]|[1-9])\b/g)].map((m) => m[0]))];
  return ids.map((id) => `${id}: ${questions[id as keyof typeof questions].title}`).join(" · ");
}

// ------------------------------------------------------------------ the user's answers

export type AnswerValue = boolean | string;

export interface StoredAnswer {
  /** Only where the user departs from the pre-set answer, or picked one. */
  value?: AnswerValue;
  reason?: string;
  /** The basis is the proposal's at the time; a different one now reopens the answer. */
  confirmed?: { at: string; basis: string };
}

export interface Fixed { readonly at: string; readonly state: string; readonly overviewAt: string }

export interface StoredClassification {
  answers: Record<string, StoredAnswer>;
  fixed: Fixed | null;
  /** The catalogue S13 was confirmed with. Kept only to say what has changed when it does. */
  environment?: EnvSnapshot;
}

export const emptyClassification = (): StoredClassification => ({ answers: {}, fixed: null });

/** Decision 24: one damaged answer invalidates the stored classification as a whole. */
export function readClassification(input: unknown): StoredClassification {
  const raw = record(input) as Partial<StoredClassification>;
  if (!raw.answers || typeof raw.answers !== "object" || Array.isArray(raw.answers)) return emptyClassification();
  const nonempty = (value: unknown) => typeof value === "string" && value.trim() !== "";
  for (const [id, answer] of Object.entries(raw.answers)) {
    const question = QUESTIONS.find((q) => q.id === id);
    if (!question || !answer || typeof answer !== "object" || Array.isArray(answer)) return emptyClassification();
    const { value, reason, confirmed } = answer;
    if (value !== undefined && (question.kind === "yn" ? typeof value !== "boolean" : !nonempty(value))) return emptyClassification();
    if (reason !== undefined && typeof reason !== "string") return emptyClassification();
    if (confirmed !== undefined && (!nonempty(confirmed?.at) || !nonempty(confirmed?.basis))) return emptyClassification();
    // S12 and S13 are set by the frame. Only S10 and S11 store their own choice.
    if (question.kind === "pick" && id !== "S12" && id !== "S13" && (confirmed || value !== undefined) &&
        (typeof value !== "string" || !question.options.includes(value))) return emptyClassification();
  }
  const fixed = raw.fixed;
  if (fixed != null && (!nonempty(fixed.at) || !nonempty(fixed.overviewAt) || typeof fixed.state !== "string")) return emptyClassification();
  const kept = raw.environment;
  const whole = kept && typeof kept.key === "string" && typeof kept.hash === "string" && Array.isArray(kept.catalogue?.tighten) && Array.isArray(kept.catalogue?.own);
  // A snapshot kept before catalogues had a picture has none; a damaged one is taken as none.
  const drawn = kept?.catalogue?.picture;
  const picture = drawn && Array.isArray(drawn.zones) && Array.isArray(drawn.nodes) && Array.isArray(drawn.ways) ? drawn : null;
  // A position stored here before the frame existed is not taken over: the frame holds it now.
  return { answers: raw.answers, fixed: raw.fixed ?? null, ...(whole ? { environment: { ...kept, catalogue: { ...kept.catalogue, picture } } } : {}) };
}

export interface ClassRow extends Question {
  readonly pre: boolean | null;
  readonly found: boolean;
  /** The pre-set text of a text question. */
  readonly preText: string | null;
  /** What counts now: the user's answer, else the pre-set one. Null where a pick or a text is missing. */
  readonly value: AnswerValue | null;
  /** The user departs from what was pre-set. */
  readonly changed: boolean;
  readonly reason: string;
  readonly evidence: readonly Evidence[];
  readonly look: string | null;
  /** "reopened": confirmed once, but what it rested on has changed since. */
  readonly status: "open" | "confirmed" | "reopened";
  /** What is missing before it can be confirmed. */
  readonly needs: "pick" | "text" | "reason" | null;
  /** Taken along by the bulk confirmation: pre-set, unchanged, without contradiction. */
  readonly bulk: boolean;
  /** How an option is shown where its value is not its wording. */
  readonly labels: Readonly<Record<string, string>>;
}

export interface ClassView {
  readonly rows: readonly ClassRow[];
  readonly points: readonly ClassificationPoint[];
  readonly total: number;
  readonly confirmed: number;
  /** Null until the user has picked it; the points are then counted with "normal". */
  readonly need: string | null;
  readonly hostile: boolean;
  /** Laid down and still holding: every answer confirmed, none reopened since. */
  readonly fixed: Fixed | null;
  /** Laid down once, but no longer holding. */
  readonly wasFixed: Fixed | null;
  /** Labels of the rows that were confirmed and are open again. */
  readonly reopened: readonly string[];
  /** The chosen catalogue of the target environment with its effect here, or null. */
  readonly environment: EnvView | null;
}

function rowOf(question: Question, proposal: Proposal, stored: StoredAnswer | undefined): ClassRow {
  const preset = question.kind === "yn" ? proposal.pre : proposal.value;
  const options = proposal.options ?? question.options;
  // The threat assumption and the target environment are the project's frame; a stored value of their own would be a second truth.
  // A pick that is no longer on offer is no answer.
  const own = question.id === "S12" || question.id === "S13" || (question.kind === "pick" && typeof stored?.value === "string" && !options.includes(stored.value)) ? undefined : stored?.value;
  const value: AnswerValue | null = own ?? preset;
  const changed = question.kind !== "pick" && own !== undefined && own !== preset;
  const reason = changed ? stored?.reason ?? "" : "";
  const status = stored?.confirmed ? (stored.confirmed.basis === proposal.basis ? "confirmed" : "reopened") : "open";
  const needs = value === null ? (question.kind === "pick" ? "pick" : "text") : question.kind === "yn" && changed && reason.trim() === "" ? "reason" : null;
  return {
    ...question, options, labels: { ...optionLabels(question.id), ...(proposal.labels ?? {}) }, pre: proposal.pre, found: proposal.found, preText: question.kind === "text" ? proposal.value : null, value, changed, reason,
    evidence: proposal.evidence, look: proposal.look, status, needs,
    bulk: status === "open" && needs === null && question.kind !== "pick" && !changed && proposal.look === null,
  };
}

/**
 * Where the classification stands: every row with its answer and origin, and the check points
 * that follow. `env` brings the target environment of the frame and what was read; without
 * it only the fixed catalogue counts.
 */
export function classify(proposals: readonly Proposal[], stored: StoredClassification, env?: { readonly resolved: Resolved; readonly readings: Readings; readonly answer?: unknown }): ClassView {
  const byId = new Map(proposals.map((proposal) => [proposal.id, proposal]));
  const rows = QUESTIONS.flatMap((question) => { const proposal = byId.get(question.id); return proposal ? [rowOf(question, proposal, stored.answers[question.id])] : []; });
  const value = (id: string) => rows.find((row) => row.id === id)?.value ?? null;
  const yes = (id: string) => value(id) === true;
  const need = typeof value("S10") === "string" ? String(value("S10")) : null;
  const hostile = value("S12") === THREAT_LABELS["feindliche-quelle"];
  const confirmed = rows.filter((row) => row.status === "confirmed");
  // Laid down holds only for what was confirmed up to then; a later confirmation needs a new decision.
  const holds = stored.fixed !== null && confirmed.length === rows.length && rows.every((row) => (stored.answers[row.id]?.confirmed?.at ?? "") <= (stored.fixed?.at ?? ""));
  const conditions: Conditions = { S2: yes("S2"), S3: yes("S3"), S4: yes("S4"), S5: yes("S5"), S7: yes("S7"), S8: yes("S8"), tests: yes("tests"), trennung: yes("trennung"), ausschluss: yes("ausschluss") };
  // The environment counts from the moment it is set, not from its confirmation: a point it makes mandatory must not wait for a tick.
  const file = env?.resolved.file ?? null;
  return {
    rows, total: rows.length, confirmed: confirmed.length, need, hostile,
    points: pointsFor(conditions, need === "hoch", hostile, file?.catalogue ?? null),
    fixed: holds ? stored.fixed : null, wasFixed: holds ? null : stored.fixed,
    reopened: rows.filter((row) => row.status === "reopened").map((row) => row.label),
    environment: file && env ? environmentOf(file, env.readings, pointsFor(conditions, need === "hoch", hostile), stored.environment ?? null,
      { position: env.resolved.stored, claims: netClaims(env.answer, env.readings.known) }) : null,
  };
}

export type Change =
  | { readonly answer: { readonly id: string; readonly value: AnswerValue | null } }
  | { readonly confirm: readonly { readonly id: string; readonly reason?: string }[] }
  | { readonly reopen: string }
  | { readonly fix: boolean };

const MAX_TEXT = 400;

/** A change as it comes from outside, or null when it has no known form. */
export function readChange(input: unknown): Change | null {
  const raw = record(input);
  if (typeof raw["fix"] === "boolean") return { fix: raw["fix"] };
  if (typeof raw["reopen"] === "string") return { reopen: raw["reopen"] };
  if (Array.isArray(raw["confirm"])) {
    const items = raw["confirm"].map(record);
    if (items.length === 0 || !items.every((item) => typeof item["id"] === "string" && (item["reason"] === undefined || typeof item["reason"] === "string"))) return null;
    return { confirm: items.map((item) => ({ id: String(item["id"]), ...(typeof item["reason"] === "string" ? { reason: item["reason"] } : {}) })) };
  }
  const answer = record(raw["answer"]);
  const value = answer["value"];
  if (typeof answer["id"] === "string" && (value === null || typeof value === "boolean" || typeof value === "string")) return { answer: { id: answer["id"], value } };
  return null;
}

/**
 * The stored classification after a change, or an error that says why it is refused. Nothing
 * is confirmed that lacks an answer or a reason, and nothing is laid down while a row is open.
 */
export function changedClassification(
  stored: StoredClassification, proposals: readonly Proposal[], change: Change, now: string,
  /** `environment`: the environment of the frame as it lies there now, kept when S13 is confirmed. */
  bound: { state: string; overviewAt: string; environment?: EnvSnapshot | null },
): StoredClassification {
  const view = classify(proposals, stored);
  const t = T().classification.refused;
  const next: StoredClassification = {
    answers: Object.fromEntries(Object.entries(stored.answers).map(([id, answer]) => [id, { ...answer }])), fixed: stored.fixed,
    ...(stored.environment ? { environment: stored.environment } : {}),
  };
  const row = (id: string) => {
    const found = view.rows.find((r) => r.id === id);
    if (!found) throw new Error(t.unknownQuestion(id));
    return found;
  };
  const proposal = (id: string) => proposals.find((x) => x.id === id);
  if ("fix" in change) {
    if (!change.fix) return { ...next, fixed: null };
    const open = view.rows.filter((r) => r.status !== "confirmed").map((r) => r.label);
    if (open.length > 0) throw new Error(t.fixOpen(open.join(", ")));
    return { ...next, fixed: { at: now, state: bound.state, overviewAt: bound.overviewAt } };
  }
  if (view.fixed) throw new Error(t.fixed);
  if ("reopen" in change) {
    const answer = next.answers[row(change.reopen).id];
    if (answer) delete answer.confirmed;
    return next;
  }
  if ("answer" in change) {
    const r = row(change.answer.id);
    if (r.id === "S13") throw new Error(t.s13);
    const { value } = change.answer;
    const answer: StoredAnswer = { ...next.answers[r.id] };
    delete answer.confirmed;
    if (r.id === "S12") {
      // Its value is the project's setting; the host changes that, here only the confirmation goes.
      if (typeof value !== "string" || !r.options.includes(value)) throw new Error(t.unknownThreat);
    } else if (value === null) {
      delete answer.value;
      delete answer.reason;
    } else if (r.kind === "yn") {
      if (typeof value !== "boolean") throw new Error(t.yesNo(r.label));
      if (value === r.pre) { delete answer.value; delete answer.reason; } else answer.value = value;
    } else if (r.kind === "pick") {
      if (typeof value !== "string" || !r.options.includes(value)) throw new Error(t.notOnOffer(r.label));
      answer.value = value;
    } else {
      const text = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
      if (text === "" || text.length > MAX_TEXT) throw new Error(t.text(r.label, MAX_TEXT));
      if (text === r.preText) delete answer.value; else answer.value = text;
    }
    next.answers[r.id] = answer;
    return next;
  }
  for (const item of change.confirm) {
    const r = row(item.id);
    const reason = (item.reason ?? r.reason).replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
    if (r.needs === "pick") throw new Error(t.pickFirst(r.label));
    if (r.needs === "text") throw new Error(t.textFirst(r.label));
    if (r.kind === "yn" && r.changed && reason === "") throw new Error(t.reason(r.label));
    const answer: StoredAnswer = { ...next.answers[r.id] };
    if (r.kind === "yn" && r.changed) answer.reason = reason; else delete answer.reason;
    answer.confirmed = { at: now, basis: proposal(r.id)?.basis ?? "" };
    next.answers[r.id] = answer;
    if (r.id === "S13") { if (bound.environment) next.environment = bound.environment; else delete next.environment; }
  }
  return next;
}
