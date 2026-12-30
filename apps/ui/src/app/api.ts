export type { SupportDetails, SupportChange, SupportCommand, QuestionTarget, QuestionEffect, MaterialKind, SupportSummary } from "../../../../packages/core/src/review-support.js";
import { T } from "./i18n/index.js";
import type {
  Choice, Estimate, Fit, HostContext, InputMaterial, Job as ServiceJob, ProjectCalls,
  Provider, StoredRun as RunInfo,
} from "../../../../packages/core/src/call-contract.js";
import type {
  ReportCheck, Basis, ClassificationPoint, Deviation, FindingPlace, FindingView, ReportSection, ReviewQueries, ReviewReads, ReviewSection, Source, UserVerdict, Verdict,
} from "../../../../packages/core/src/review-contract.js";

export type {
  Choice, Estimate, Fit, HeldRunView, InputMaterial, Progress, PromptKey, PromptTemplate, Provider, ReportCall,
  RunChange, RunKind, SecretHit, StoredRun as RunInfo, UsageTotals,
} from "../../../../packages/core/src/call-contract.js";
export type {
  Basis, ChallengeAsk, ChallengeView, ComparedFile, ComparedPoint, Comparison, CycleAction, CycleLog, CycleReply,
  CycleReport, CycleView, Deviation, FindingHistory, FindingPlace, FindingVerdict, FindingView, Observation, Proof,
  QuestionOutput, ReviewBasis, ReviewChange, ReviewHistory, ReviewStateInfo, ReviewWrites, Source, TextComparison, UserVerdict, Verdict, WriteRequest,
} from "../../../../packages/core/src/review-contract.js";

/** How the service names the files that lie directly in the root; ROOT_DIR in the core. */
export const ROOT_DIR = "(Wurzel)";

/** A folder as it is shown. The root's own files are no folder and get no slash. */
export function dirLabel(dir: string): string {
  return dir === ROOT_DIR ? T().common.rootDir : `${dir}/`;
}

/** The excluded folders in a sentence; the root marker is spelled out. */
export function excludedText(dirs: readonly string[]): string {
  return dirs.map((dir) => (dir === ROOT_DIR ? T().common.rootFiles : dir)).join(", ") || T().common.noFolders;
}

export interface AgentInfo {
  id: string; name: string; path: string; version: string | null; used: boolean; provider: Provider | null; note: string; signInHint: string | null;
  signIn: null | { signedIn: boolean; method: string | null; provider: string | null; plan: string | null };
}

/** The page adds a root only when displaying a job from a different project. */
export type Job = ServiceJob & { root?: string };

/** What the client last said about its account's allowance. Shares of a window, never tokens. */
export interface Quota {
  at: string;
  status: "allowed" | "warning" | "rejected" | "unknown" | "silent";
  windows: { id: string; used: number | null; resetsAt: string | null }[];
  overage: boolean;
}

export interface PlanPart {
  name: string; content: string; files: number; lines: number; inputTokens: number;
  note: string | null; fits: boolean; status: "offen" | "aktuell" | "veraltet" | "unvollständig";
}

/** The plan of approach a first look at the structure proposed. A claim of the model. */
export interface Plan {
  token: string;
  validity: "aktuell" | "veraltet" | "unbelegt";
  confirmation: string | null;
  project: string;
  areas: { path: string; kind: string; send: boolean; reason: string }[];
  hints: string[];
  unseen?: string[];
  omittedBuilds: string[];
  deferred: boolean;
  exclusions: { path: string; kind: "gd0" | "tool"; reason: string }[];
  /** Only gaps that applying the plan can close (decisions 54, 101). */
  gaps: { path: string; files: number }[];
  run: RunInfo;
  state: string;
  parts: PlanPart[];
  synthesis: { needed: boolean; ready: boolean; estimate: Estimate; byModel?: SynthesisByModel[] };
}
export interface FileRow { path: string; sha256?: string; lines: number; bytes: number; kind: string; inScope: boolean; explained: "aktuell" | "veraltet" | "unbelegt" | null;
  /** Kinds of outward effect a fixed name list found; only code in scope is searched. */
  effects: string[];
}

/** What changed in the files since the project was last opened; `before` is when that was. A removed file may also be one that can no longer be read. */
export interface Visit { saveFailed?: boolean; listingFailed?: boolean; before: string | null; known: boolean; changed: string[]; added: string[]; removed: string[] }

/** A group of source files the code is asked in (decision 90): its files, and one question about one point with them. */
export interface CheckGroup { name: string; files: string[]; lines: number; one: Estimate; fits: boolean }

/** Older services may omit the history section. Current hosts supply it in full. */
export interface Summary extends ProjectSummary, HostContext {}

/** A report contains only this project. Language and jobs in other projects belong to the live host. */
export interface ProjectSummary extends Partial<ReviewSection>, ProjectCalls {
  settingTokens: Record<"threat" | "environment" | "scope" | "choice", string>;
  state: string;
  /** What calls are made with; a single call may differ. */
  choice: Choice;
  models: { provider: Provider; id: string; label: string; limits: { context: number; output: number }; efforts: string[] }[];
  /** Models the estimate was fitted to, with the client's default effort. */
  measured: string[];
  /** Factors on the input estimate per provider and material (section 64); a provider without one keeps 1. */
  inputFactors?: Partial<Record<Provider, Record<InputMaterial, number>>>;
  threat: "ki-fehler" | "feindliche-quelle" | null;
  /** `includedDirs`: folders taken back in below an excluded one; missing from an older service (section 54). */
  scope: { excludedDirs: string[]; includedDirs?: string[]; extensions: string[] };
  dirs: { dir: string; files: number }[];
  /**
   * Analysis tools recognised by fixed marks, without AI. `out`: its own paths are excluded;
   * `by`: a folder above it is; `scoped`: how many of its files are in scope now.
   */
  tools: { what: string; mark: string; paths: string[]; files: number; scoped: number; out: boolean; by: string | null }[];
  /** The only tools that are looked for. */
  knownTools: string[];
  /**
   * Folders that are probably foreign projects, by fixed marks: only a hint, never excluded by
   * the service (decision 74). Missing from an older service.
   */
  foreign?: { path: string; mark: string; files: number; scoped: number }[];
  /** The reviewer's notes; `error` when the file of the notes is there and not readable. */
  notes: { list: NoteView[]; error: string | null };
  extensions: { ext: string; files: number; bytes: number; text: boolean }[];
  files: FileRow[];
  totals: { files: number; scoped: number; scopedLines: number; scopedBytes: number };
  /** `uncovered`: files in scope the overview did not have (decision 54). */
  overview: { guidance: { path: string; cut: boolean }[]; estimate: Estimate; fit: Fit; present: boolean; stale: number; uncovered: number; from: string[] | null; stages?: number[] | null };
  triage: { token: string; estimate: Estimate; excerpts: { path: string; kind: "guidance" | "build"; cut: boolean }[]; omittedBuilds: string[] };
  plan: Plan | null;
  /** Null until there is an overview: the classification builds on it. */
  classification: Classification | null;
  /** What the review is held for. Set by the user before the first question to a model; never proposed. */
  frame: Frame;
  /**
   * The check points and the closing; null until there is a classification. `view` is null while
   * the classification is not laid down, or when the stored review is not readable (`error`).
   * `ask`: what a question about one point costs, and what each further point of the same call adds.
   */
  review: {
    view: ReviewView | null; error: string | null;
    /** `groups`: where the project does not fit one call, the groups it is asked in (decision 90); null or missing where it does. */
    ask: { one: Estimate; fit: Fit; perPointInput: number; perPointOutput: number; groups?: CheckGroup[] | null };
    /** The round about the documentation, with its own material (decision 88); missing from an older service. */
    docsAsk?: { one: Estimate; fit: Fit; perPointInput: number; perPointOutput: number; files: number; lines: number };
    /** The documentation as it counts now, and what the user took out of it. */
    docs?: DocsNow;
    /** Follow-up questions to findings (decision 91); missing from an older service. */
    followUps?: FollowUpView[];
    followUpsError?: string | null;
  } | null;
  /**
   * The guidance split into statements (stage 2, decision 69). `view` is null when the
   * stored split cannot be read (`error`); `ask`: what a split of all guidance files by a model costs.
   * Missing from an older service.
   */
  split?: {
    token: string; decisions: Record<string, string>;
    view: SplitView | null; error: string | null;
    ask: { token: string; estimate: Estimate; fit: Fit; cut: string[]; files: Record<string, { token: string; estimate: Estimate; lines: number }> };
    /** What a classification of the root's Markdown files would send (decision 83). */
    sortAsk?: { token: string; estimate: Estimate; fit: Fit; files: string[]; cut: string[] };
  };
  /** What of the project the analysis does not have, and why. */
  gaps: { path: string; reason: string }[];
  quota: { claude: Quota | null; codex?: Quota | null };
  /**
   * What changed in the files since the project was last opened (decision 81). `known` is false
   * when there was nothing kept to compare with. Missing from an older service.
   */
  visit?: Visit;
}

export interface Place { path: string; line: number }
/** Where a pre-set answer comes from: read by ainalyxr, said by the overview, found in the guidance, the user's own decision, or ("zu") said by the catalogue of the target environment. */
export interface Evidence { kind: "fact" | "ai" | "vg" | "you" | "zu"; text: string; places: Place[] }
export interface ClassRow {
  id: string;
  /** How the row is named in a sentence. */
  label: string;
  group: "tut" | "sie" | "auch"; title: string; kind: "yn" | "text" | "pick"; options: string[]; switches: string;
  pre: boolean | null;
  /** False when the pre-set "no" only means that nothing was found. */
  found: boolean;
  preText: string | null;
  /** The user's answer, else the pre-set one; null where a pick or a text is missing. */
  value: boolean | string | null;
  changed: boolean; reason: string; evidence: Evidence[]; look: string | null;
  status: "open" | "confirmed" | "reopened";
  needs: "pick" | "text" | "reason" | null;
  bulk: boolean;
  /** How an option is shown where its value is not its wording (S13: the catalogue's name for its file). */
  labels: Record<string, string>;
}
export type CheckPoint = ClassificationPoint;
/** A point of the target environment against what ainalyxr has read. A comparison of facts, never a verdict. */
export interface EnvPoint {
  id: string; text: string; must: boolean; rule: string;
  /** "hit": rule and a place read stand against each other; "none": nothing found, which is not "complied with". */
  state: "hit" | "none" | "covered" | "shown" | "text" | "unset";
  result: string; places: Place[]; look: string | null; limit: string | null;
}
/** The target environment as a picture: zones from outside to inside, nodes, services on them, ways from a node to a service. */
export interface PicService { id: string; name: string; protocol: string; port: number }
export interface PicNode { id: string; zone: string; name: string; kind: string; foreign: boolean; names: string[]; services: PicService[] }
export interface PicWay { from: string; to: string }
export interface Picture { zones: string[]; nodes: PicNode[]; ways: PicWay[] }
/** Where the project sits in the picture: the user's decision, never proposed. */
export interface Position { node: string; service: string | null }
export type WayState = "fit" | "proto" | "via" | "none" | "local" | "unknown" | "unset";
export type WayKind = "plain" | "fact" | "idle" | "in" | "dim";
export interface Claim { text: string; places: Place[] }
/** One kind of connection read in the code, against the ways of the picture. A comparison, no verdict. */
export interface OutRow { protocol: string; target: string | null; count: number; places: Place[]; state: WayState; text: string; claims: Claim[] }
export interface PictureView extends Picture {
  wayKinds: WayKind[];
  position: Position | null;
  /** A stored position the picture no longer has. */
  lost: string | null;
  out: OutRow[];
  inbound: { state: "ok" | "look" | "none" | "unset"; title: string; text: string; reach: string; count: number; places: Place[] };
  idle: string[];
  /** Statements of the overview about the net that stand beside no row. */
  claims: Claim[];
  summary: { leaving: string[]; reach: string; out: string } | null;
  /** Protocols ainalyxr knows a library name for. */
  protocols: string[];
}
/** The target environment of the frame. A catalogue is the user's statement (decision 72); a built-in situation is built into ainalyxr. */
export interface Environment {
  key: string; name: string; version: string; owner: string; about: string; file: string; hash: string; modified: string;
  /** A simple situation built into ainalyxr, not a catalogue file. */
  builtIn: boolean;
  /** "later": there is no classification yet, so what the point becomes shows then. */
  tighten: { id: string; text: string; why: string; effect: "becomes" | "already" | "off" | "later"; when: string; whenHint: string }[];
  own: EnvPoint[];
  hits: number;
  /** What differs from the catalogue S13 was confirmed with. */
  changes: string[];
  picture: PictureView | null;
}
export interface Fixed { at: string; state: string; overviewAt: string }
export interface Classification {
  rows: ClassRow[]; points: CheckPoint[]; total: number; confirmed: number;
  need: string | null; hostile: boolean;
  fixed: Fixed | null;
  /** Laid down once, but no longer holding. */
  wasFixed: Fixed | null;
  reopened: string[];
  environment: Environment | null;
  /** What it was read from, and what the name lists cannot see. `catalogueDir`: where the catalogues of target environments lie. */
  read: { state: string; overviewAt: string; overviewState: string; stale: number; uncovered?: number; codeFiles: number; guidanceFiles: string[]; blind: { ext: string; files: number }[]; catalogueDir: string };
}
/** What the service takes as a change of the classification. */
export type ClassChange = { answer: { id: string; value: boolean | string | null } } | { confirm: { id: string; reason?: string }[] } | { reopen: string } | { fix: boolean };

/** The target environment as the user sets it: a simple situation, a catalogue with the project's position in its picture, or "not known yet". */
export type EnvChoice = { kind: "unknown" } | { kind: "simple"; key: string } | { kind: "catalogue"; key: string; position: Position | null };
/** One environment on offer, with what was read against it. `against` counts only rules that forbid; "nothing against it" is not "fits". */
export interface FrameOption {
  kind: "simple" | "catalogue"; key: string; name: string; say: string; picture: boolean;
  tighten: number; own: number; rules: number; against: number;
  /** Each point something read stands against: the point, what was read, and where. */
  hits: { id: string; text: string; result: string; places: Place[] }[];
  /** Its rules refer to the picture and are not compared before the project stands in it. */
  needsPosition: boolean;
}
export interface Frame {
  choice: EnvChoice | null;
  /** How the choice is named; null without one, or when the chosen catalogue is gone. */
  label: string | null;
  /** What is missing or lost, in a sentence. */
  problem: string | null;
  options: FrameOption[];
  /** Catalogue files that cannot be read; they are not on offer. */
  broken: { file: string; error: string }[];
  environment: Environment | null;
  /** Places read without AI that an environment is about. */
  read: { listening: number; net: number; writing: number; programs: number };
  /** Which proposal the built-in situations are. */
  proposal: string;
  catalogueDir: string;
}
/** What the service takes as a change of a catalogue: a new one with an empty picture, or the picture of an existing one. */
export type CatalogueChange = { create: { name: string; owner: string; about: string } } | { save: { key: string; hash: string; version: string; picture: Picture } };

export interface Location { datei: string; zeilen: string; zitat?: string }

/** The model's answer to the eight questions. Its content is a claim; fields may be missing. */
export interface OverviewAnswer {
  L1?: { aussage?: string; vorgabe_sagt?: string; fundstellen?: Location[] };
  L2?: { funktion?: string; einstieg?: Location | null; vorgabe?: string }[];
  L3?: { art?: string; inhalt?: string; wo?: string[] }[];
  L4?: { aussage?: string; fundstellen?: Location[]; muster?: string; muster_grund?: string; muster_vorgabe?: string };
  L5?: { komponente?: string; dateien?: string[] }[];
  L6?: { komponente?: string; aufgabe?: string; fundstellen?: Location[] }[];
  L7?: {
    beziehungen?: { von?: string; nach?: string; wozu?: string; fundstellen?: Location[] }[];
    wege?: { name?: string; beschreibung?: string; stationen?: string[] }[];
  };
  L8?: { komponente?: string; art?: string; gegenstelle?: string; fundstellen?: Location[] }[];
  /** Contradictions between guidance files, as the model names them; missing in overviews made before it was asked. */
  vorgabe_widersprueche?: { aussage?: string; fundstellen?: Location[] }[];
  sicherheit?: { stufe?: string; grund?: string };
  nicht_gesehen?: string[];
}

export interface Overview {
  answer: OverviewAnswer;
  locations: Record<string, number>;
  missing: string[];
  run: RunInfo;
  state: string;
  staleFiles: string[];
  /** Files in scope this overview was made without. */
  uncovered: string[];
  coverage: { unassigned: string[]; twice: string[]; unknown: string[] };
  /** Lists that are as long as the form allows. */
  limits: string[];
  /** The claimed layers held against the imports read; null when the answer claims none. */
  layers: LayerCheck | null;
  /** The check of each single cited place, by `locationKey`; a place in a file changed since is not in it. */
  checks: Record<string, string>;
  /** Where a quote stands instead, or how many lines its file has, by `locationKey`; only where the check says more than its status. */
  placeDetails?: Record<string, PlaceDetail>;
  /** Entries of L8 (by index) with a cited place in a file their way does not name. */
  offPath: { entry: number; files: string[] }[];
  /** For a summary: keys of cited places that stand in no answer to the parts; null for a single call. */
  notFromParts: string[] | null;
  /** A summary in stages (section 62): per stage, the parts each group covered. */
  stages?: string[][][] | null;
}

/**
 * What the summary takes with one model (section 62): one call, stages with the number of groups
 * per stage, a part too large for a call of its own, or no room to join summaries.
 */
export interface SynthesisByModel {
  provider: Provider; model: string; kind: "one" | "stages" | "tooLarge" | "noRoom";
  calls?: number; inputTokens?: number; outputTokens?: number; groups?: number[]; part?: string;
}

export interface LayerCheck {
  layers: { name: string; paths: string[]; mayUse: string[]; files: number }[];
  breaks: { from: string; to: string; line: number; fromLayer: string; toLayer: string }[];
  crossing: number;
  unassigned: string[]; ambiguous: string[]; unknownPaths: string[]; unknownLayers: string[]; duplicateNames: string[]; unread: string[];
}

/** `index`: its place in the comment as the model gave it, by which a follow-up question names it (decision 91). */
export interface Section { index: number; first: number; last: number; level: 1 | 2; look: boolean; title: string; text: string }

/**
 * Where a follow-up question is asked (decision 91): a comment as a whole, one of its sections or
 * hints by their place in the comment, or a finding by its id. Never by wording.
 */
export type FollowUpAnchor =
  | { kind: "kommentar"; path: string; part: "ganz" | "abschnitt" | "hinweis"; index: number | null }
  | { kind: "befund"; finding: string };
/** A follow-up question with its answer, a statement of an AI; mirrors the core's `FollowUpView`. */
export interface FollowUpView {
  id: string; key: string; anchor: FollowUpAnchor; question: string; at: string;
  answer: { text: string; places: FindingPlace[]; unseen: string[] };
  files: Record<string, string>;
  comment?: { sha256: string; at: string };
  run: RunInfo;
  /** Files sent with it that have changed since. */
  stale: string[];
  /** Asked at a comment that is no longer the file's latest. */
  earlier: boolean;
}
/** What a follow-up question would send and take, for the question before the call. */
export interface FollowUpAsk {
  environment?: { id: string; text: string };
  token: string;
  key: string; subject: string[]; files: { path: string; lines: number }[]; history: number; omitted: number; estimate: Estimate; fit: Fit;
}

export interface FileView {
  token: string;
  entry: { path: string; lines: number; bytes: number; kind: string; language: string | null; inScope: boolean; sha256: string };
  text: string | null;
  uses: string[];
  usedBy: string[];
  effects: { line: number; kind: string }[];
  /** Statements of an earlier overview that go along when the file is explained. */
  claims: string[];
  estimate: Estimate;
  fit: Fit;
  component: string | null;
  explanation: null | {
    stale: boolean;
    reason: "datei" | "kontext" | "unbelegt" | null;
    run: RunInfo;
    info: null | { zweck?: string; rolle?: string; kernpunkte?: string[]; hinsehen?: { zeile?: number | null; worauf?: string; check?: "ok" | "moved" | "line_only" | "not_found" }[] };
    unseen: string[];
    sections: Section[];
    moved: number;
    dropped: number;
    /** Line ranges no explanation covers. */
    open: [number, number][];
  };
  /** Follow-up questions to this file's comments, the current one's and earlier ones'; missing from an older service. */
  followUps?: FollowUpView[];
  followUpsError?: string | null;
}

/** A place a contradiction names; lines in the file. */
export interface FixPlace { path: string; first: number; last: number }
export interface FixLocation { path: string; lines: string; quote: string; status: string }
/** One contradiction as the service says it in the language shown; `byTool` false: a statement of an AI. */
export interface Contradiction {
  kind: "schicht" | "fundstelle" | "vorgabe"; byTool: boolean; text: string; places: FixPlace[];
  /** In the report: marked irrelevant by the user, and the mark holds (decision 85). */
  marked?: { reason: string; at: string };
  blocked?: string | null;
  earlier?: { reason: string; at: string; reopened: string[] };
}
/**
 * A contradiction as it stands now, with the user's mark (decision 85). `holds`: the mark counts
 * now; `reopened`: why a mark set earlier no longer holds. `index` is a guidance conflict's place
 * in the overview's list, `claim` its sentence.
 */
export interface ContradictionItem extends Contradiction {
  key: string; token: string; markable: boolean; claim?: string; index?: number;
  mark: { reason: string; at: string } | null; holds: boolean; reopened: string[];
}
export interface MarkChange { key: string; token: string; reason: string | null }
/**
 * Work instructions for the contradictions. `open`: what a call would send now, null without
 * contradictions. `result`: what a model wrote, stale when the overview was made anew since,
 * `changed` the files that went along and have changed since.
 */
export interface Fixes {
  root: string;
  overviewAt: string | null;
  items: ContradictionItem[];
  open: null | { token: string; count: number; notSent: number; marked?: number; files: string[]; lines: number; estimate: Estimate; fit: Fit };
  result: null | {
    context: "aktuell" | "veraltet" | "unbelegt";
    stale: boolean; changed: string[]; run: RunInfo; state: string; notSent: number; unseen: string[];
    items: (Contradiction & {
      id: string; canCopy: boolean;
      instruction: null | { id: string; task: string; verify: string; places: FixLocation[]; unsure: string };
      skipped: string | null;
    })[];
  };
}

/** L5 and L6 stand in one section of the overview, and so do their notes. */
export type NoteOverviewKey = "L1" | "L2" | "L3" | "L4" | "L5" | "L7" | "L8";
/** Where a note stands. At a file: bound to the file's hash when it was written; `lines` null for the whole file. */
export type NoteAnchor =
  | { kind: "project" }
  | { kind: "file"; path: string; sha256: string; lines: [number, number] | null }
  | { kind: "overview"; key: NoteOverviewKey }
  | { kind: "classification"; id: string }
  | { kind: "point"; id: string };
/** The place of a new note; the service binds one at a file to the file as it is now. */
export type NewAnchor =
  | { kind: "project" }
  | { kind: "file"; path: string; lines: [number, number] | null }
  | { kind: "overview"; key: NoteOverviewKey }
  | { kind: "classification"; id: string }
  | { kind: "point"; id: string };
export interface Note { id: string; at: string; changed: string | null; anchor: NoteAnchor; text: string }
/** `now`: the note's file against the project now; notes elsewhere are always "gleich". */
export interface NoteView extends Note { version: string; now: "gleich" | "geändert" | "fehlt" }
export type NoteChange = { add: { anchor: NewAnchor; text: string } } | { change: { id: string; text: string }; version: string } | { remove: string; version: string };

/** A project ainalyxr keeps data about, as the service lists it. */
export interface StoredProject {
  archive?: { files: number; bytes: number; states: number; cycles: number; active: boolean } | null;
  id: string;
  root: string | null;
  exists: boolean;
  openedAt: string | null;
  changedAt: string | null;
  frame: { threat: boolean; environment: boolean };
  triage: boolean;
  parts: number;
  overview: boolean;
  classification: "keine" | "begonnen" | "festgelegt";
  /** Verdicts set and the decision; null without a readable review. */
  review: { verdicts: number; decision: "darf" | "darfnicht" | null } | null;
  comments: number;
  /** null: the file of the notes is there and not readable. */
  notes: number | null;
  files: number;
  bytes: number;
}
export interface ProjectList { earlier?: import("../../../../packages/core/src/origin-contract.js").EarlierProject[]; projects: StoredProject[]; current: string | null }
export interface ExportPack { token: string; name: string; files: number; bytes: number; data: string }

/** A file's comment as the report shows it: the view of the file without its text. */
export type ReportComment = Omit<FileView, "token" | "text" | "estimate" | "fit">;
/** What a report of the review's state is made of. No source text; no verdict. */
export interface ReportData extends ReportSection<ProjectSummary> {
  overview: Overview | null;
  comments: ReportComment[];
  /** The contradictions as they stand now, each said in the language shown. */
  contradictions: Contradiction[];
  /** The work instructions an AI wrote, if any; the same as GET /api/fixes gives. */
  fixes: Fixes["result"];
}
export interface StoredVerdict { v: UserVerdict; at: string; reason: string; prev: { v: Verdict; at: string | null } | null; files: Basis; bulk?: true }
/** What the check of a cited place found besides its status (see `placeDetail` in the core). */
export interface PlaceDetail { found?: [number, number]; fileLines?: number }
/** Findings as text for the agent (decision 75): built by the service, nothing stored or sent. */
export interface Handover { text: string; given: string[]; held: { finding: string; pattern: string }[] }
/** `with`: the other points asked in the same call. */
export interface PointAnswerView { at: string; deviation: Deviation; reason: string; unseen: string[]; with: string[]; stale: string[]; run: RunInfo | null }
/** An answer for one group of source files (decision 90). */
export interface GroupAnswerView extends PointAnswerView { group: string; code: string[] }
/** A group of today and its answer for this point. */
export interface GroupRow { name: string; files: number; lines: number; fits: boolean; answer: GroupAnswerView | null }
/**
 * A point asked in groups (decision 90): no answer for the whole point, each group's for its files.
 * `former`: answers in force from an earlier division; `older`: group answers older than the answer
 * about the whole project in force; `open`: today's groups without an answer for the files as they
 * are now; `wholeBefore`: the answer about the whole project, where group answers are newer.
 */
export interface PointGroupsView { division: GroupRow[]; former: GroupAnswerView[]; older: GroupAnswerView[]; open: string[]; wholeBefore: PointAnswerView | null }
/** A round of points asked together; `order` sorts the rounds, `key` tells them apart. */
export interface PointRound { key: string; title: string; order: number }
export interface ReviewPoint {
  tests?: import("../../../../packages/core/src/test-evidence.js").TestStatus;
  questionOpen?: true;
  id: string; group: string; question: string; met: string; text: string; must: boolean; why: string; applies: boolean; source: Source;
  notAsked: string | null;
  /** The round it is asked in together with others (decision 84); missing from an older service. */
  round?: PointRound | null;
  verdict: Verdict; stored: StoredVerdict | null; because: string; stale: string[];
  facts: Evidence[]; claims: string[]; answer: PointAnswerView | null; findings: FindingView[];
  /** Answers by group (decision 90), and whether an answer holds for the files as they are now; missing from an older service. */
  groups?: PointGroupsView | null; answered?: boolean;
  /** Only a current AI answer newer than the human verdict can raise this notice. */
  newDeviation?: boolean;
  outside: { text: string; at: string } | null; unremarkable: boolean; missing: string;
}
export interface RuleView { holds: boolean; must: number; counts: Record<Verdict, number>; blocking: string[]; stale: string[]; roles: "eine Person" | "nicht belegt" }
export interface DecisionView { v: "darf" | "darfnicht"; at: string; reason: string; state: string; files: Basis; verdicts: string; ruleHeld: boolean; need: string; stale: string[] }
export interface ReviewView {
  points: ReviewPoint[];
  /** Verdicts of points that no longer apply since the classification changed. */
  former: { id: string; verdict: StoredVerdict }[];
  rule: RuleView; decision: DecisionView | null; findings: FindingView[]; need: string; hostile: boolean; state: string;
}
/** The documentation (decision 88): the files that count, and the ones taken out with the reason. */
export interface DocsNow { files: string[]; out: { path: string; reason: string }[] }

/** What the desktop shell puts into the window; absent in a browser. */
interface Shell {
  call(method: string, path: string, body?: unknown): Promise<{ ok: true; data: unknown } | { ok: false; error: string }>;
  pickDirectory(): Promise<string | null>;
  /** Asks where to save and writes the package there; null data when the user cancelled. */
  saveExport?(id: string): Promise<{ ok: true; data: { path: string; files: number } | null } | { ok: false; error: string }>;
  onMenu?(listener: (item: string) => void): void;
  /** Prints the window as PDF, asks where to save it and writes it; null data when the user cancelled. */
  savePdf?(check: ReportCheck): Promise<{ ok: true; data: { path: string } | null } | { ok: false; error: string }>;
  /** Reloads the window; the desktop shell refuses every navigation the page starts itself. */
  reload?(): Promise<void>;
}
export const shell = (globalThis as { ainalyxr?: Shell }).ainalyxr ?? null;

/** Loads the page anew, e.g. in another language: through the desktop shell when there is one. */
export function reloadPage(): void {
  if (shell?.reload) void shell.reload();
  else location.reload();
}

export async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  if (shell) {
    const answer = await shell.call(method, path, body);
    if (!answer.ok) throw new Error(answer.error);
    return answer.data as T;
  }
  const response = await fetch(path, {
    method,
    credentials: "same-origin",
    ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  });
  const data = (await response.json().catch(() => null)) as { error?: string } | null;
  if (!response.ok) throw new Error(data?.error ?? T().common.serviceStatus(response.status));
  return data as T;
}

/** Route-specific responses for both transports. User input is still checked in the service. */
type Reads = ReviewReads<Summary, ReportData>;
type Queries = ReviewQueries<Summary>;

export function readReview<P extends keyof Reads>(path: P, query?: URLSearchParams): Promise<Reads[P]> {
  return call("GET", query?.size ? path + "?" + query : path);
}

export function queryReview<P extends keyof Queries>(path: P, body: Queries[P]["body"]): Promise<Queries[P]["result"]> {
  return call("POST", path, body);
}

export const tokens = (n: number): string => T().common.tokens(n);

/**
 * The name of the part ainalyxr adds for the files a plan left out. Results are stored and found by
 * part name, so this name stays German in every language; only what is shown is translated.
 */
export const REST_PART = "Übrige Dateien";
export const partName = (name: string): string => (name === REST_PART ? T().common.restPart : name);

/** The kinds of a statement; ausschluss and sicherheit are always mandatory, the others by need. */
export type StatementKind = "ausschluss" | "sicherheit" | "verhalten" | "test" | "sonst";
export const STATEMENT_KINDS: readonly StatementKind[] = ["ausschluss", "sicherheit", "verhalten", "test", "sonst"];
export interface StatementView {
  id: string; file: string; lines: [number, number]; proposedLines: [number, number]; placeChanged: boolean;
  quote: string; section: string; by: "ki" | "ohne-ki"; inStandard: boolean;
  proposedKind: StatementKind; kind: StatementKind; kindReason: string;
  proposedQuestion: string; question: string; questionChanged: boolean;
  tragend: boolean; struck: { reason: string; at: string } | null; must: boolean;
  status: string; found: boolean; nowAt: number | null; sameIn: string[]; fileChanged: boolean;
  /** The model's requirement in its own words; empty or absent for earlier splits (decision 83). */
  requirement?: string;
  /** The lines a binding would take: where the quote stands, joined with the model's range where both overlap. */
  nowLines?: [number, number] | null;
}
/** What a Markdown file of the root is, by a model's classification (decision 83). */
export type GuidanceRole = "anweisung" | "spezifikation" | "test" | "plan" | "protokoll" | "todo" | "status" | "beschreibung" | "sonst";
export interface GuidanceFileView {
  path: string; lines: number; hash: string; excluded: { reason: string; at: string } | null;
  known?: boolean; decided?: "kept" | "excluded" | null;
  sorted?: { role: GuidanceRole; steers: boolean; reason: string; stale: boolean; cut: [number, number] | null } | null;
  splitAt: string | null; changedSinceSplit: boolean; statements: number; uncovered: [number, number][]; uncoveredLines: number;
}
export interface SplitRun { at: string; by: "ki" | "ohne-ki"; files: Record<string, string>; count: number; unseen: string[]; run: RunInfo | null }
export interface SplitView {
  need: "normal" | "hoch"; files: GuidanceFileView[]; statements: StatementView[]; replaced: number; runs: SplitRun[];
  accepted: { at: string; ids: string[]; need: string; stale: string[] } | null; current: boolean; blockers: string[];
  sort?: { at: string; unseen: string[]; files: number } | null; undecided?: string[];
}
export type SplitChange =
  | { kind: { id: string; kind: StatementKind; reason?: string } }
  | { tragend: { id: string; on: boolean } }
  | { tragendSection: { file: string; section: string; on: boolean } }
  | { strike: { id: string; reason: string | null } }
  | { place: { id: string; line: number | null } }
  | { kindGroup: { from: StatementKind; to: StatementKind; reason?: string } }
  | { question: { id: string; text: string | null } }
  | { exclude: { path: string; reason: string | null } }
  | { keep: { path: string; on: boolean } }
  | { takeSort: true }
  | { accept: true }
  | { withdraw: true };
