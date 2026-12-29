import { paths, testBasis, type FindingPath } from "./practice-evidence.js";
import { QUESTIONS, THREAT_LABELS, pointsFor } from "./classification.js";
import { textsIn, type Lang } from "./i18n.js";

export type Delivery = "K1" | "K2" | "K3" | "X";
export type Assessment = "yes" | "no" | "open";
export type Rating = "pass" | "fail" | "unclear" | "foreign";
export type PracticeScope = { files: string[]; root: boolean; supplement: boolean };
type Task = { ref: string; question: string };
export type ExerciseAction =
  | { kind: "issue" | "location" | "solution"; id: string }
  | { kind: "revisit"; at: number; help: "solution" | "location"; id: string }
  | { kind: "scope"; scope: PracticeScope }
  | { kind: "classify"; answers: Record<string, string>; basis: string }
  | { kind: "task"; ref: string; question: string }
  | { kind: "adopt"; source: "g" | "g2"; reason: string }
  | { kind: "rate"; test: string; rating: Rating; reason: string; files: string[] }
  | { kind: "assess"; point: string; result: Assessment; reason: string; sources: string[]; coverage: boolean }
  | { kind: "note"; path?: FindingPath; point: string; source: string; subject: "question" | "finding" | "review" | "customer" | "lead"; reason: string }
  | { kind: "resolve"; question: number; source: string; reason: string }
  | { kind: "link"; previous: number; current: number; reason: string }
  | { kind: "fix"; finding: number; test: string; reason: string }
  | { kind: "snapshot"; name: string }
  | { kind: "finish"; reason: string }
  | { kind: "advance"; snapshot: number };
type ByKind<K extends ExerciseAction["kind"]> = Extract<ExerciseAction, { kind: K }>;
export interface Worksheet {
  stage: Delivery;
  issued: string[];
  locations: string[];
  solutions: string[];
  scope: PracticeScope;
  classification: ByKind<"classify"> | null;
  adopted: ByKind<"adopt"> | null;
  tasks: Task[];
  ratings: Record<string, ByKind<"rate">>;
  assessments: (ByKind<"assess"> & { at: number; originalGaps: string[]; stale: boolean })[];
  notes: (ByKind<"note"> & { at: number })[];
  links: ByKind<"link">[];
  resolutions: ByKind<"resolve">[];
  fixes: (ByKind<"fix"> & { issues: string[]; stale: boolean })[];
  from: number;
  end: string;
}
export interface Checkpoint { at: number; name: string; sheet: Worksheet }
export interface Exercise {
  sheet: Worksheet;
  history: Checkpoint[];
  // Help belongs to a delivery of this attempt, independently of saved checkpoints.
  seen: Record<Delivery, string[]>;
}
export const filesFor = (stage: Delivery) => {
  const n = version(stage);
  return ["manual", "V", "P", "S", "L", "B", "J", "T", "D"+n, "L"+n, "M"+n];
};
export const version = (stage: Delivery) => stage === "X" ? "3" : stage.slice(1);
const n2 = ["04", "05", "06", "07", "08"];
const n3 = ["M", "L", "W", "P", "E", "F", "Z", "S"].map(s => "N3-"+s);
const tests: Record<string, string[]> = {
  G1: ["G1-H", "G1-S"], "02": ["N1a"], "03": ["N1b"],
  "04": ["N2-Neu"], "05": ["N2-Alt"], "06": ["N2-Lokal"], "07": ["N2-Parallel"], "08": ["N2-E"],
  "09": n3, "10": ["Z3"], x: n3.map(id => id === "N3-P" ? "N2-Parallel" : id).concat("Z3"),
};
const failed = ["N1a", "N1b", "N2-Alt", "N2-Parallel", "N2-E", "Z3"];
export const isClaim = (id: string) => /^(v|g2?|l[123]|[pc][23]|z)$/.test(id);
function initial(stage: Delivery): Worksheet {
  const issued = ["brief", "root", ...filesFor(stage)];
  if (stage === "K1") issued.push("G1");
  if (stage === "K2") issued.push(stage);
  if (stage === "K3") issued.push(stage, ...n2);
  if (stage === "X") issued.push("x", "f0", "f1", "f2", "b3");
  return { stage, issued, locations: [], solutions: [], scope: { files: [], root: false, supplement: false },
    classification: null, adopted: null, tasks: [], ratings: {}, assessments: [], notes: [], links: [], resolutions: [], fixes: [], from: 0, end: "" };
}

export function exerciseQuestions(lang: Lang) {
  const t = textsIn(lang).classification;
  return QUESTIONS.map(({id, kind, options}) => {
    const labels: Record<string, string> = t.options[id as keyof typeof t.options] ?? {};
    const choices = kind === "yn" ? ["yes", "no"] : options;
    return { id, ...t.questions[id as keyof typeof t.questions],
      choices: choices.map(value => ({ value, label: labels[value] ?? value })) };
  });
}
export function exercisePlan(s: Worksheet, lang: Lang) {
  const values = s.classification?.answers;
  if (!values || QUESTIONS.some(q => !values[q.id])) return [];
  const yes = (key: string) => values[key] === "yes";
  const labels = textsIn(lang).classification.points;
  return pointsFor({
    S2: yes("S2"), S3: yes("S3"), S4: yes("S4"), S5: yes("S5"), S7: yes("S7"), S8: yes("S8"),
    tests: yes("tests"), trennung: yes("trennung"), ausschluss: yes("ausschluss"),
  }, values["S10"] === "hoch", values["S12"] === THREAT_LABELS["feindliche-quelle"])
    .map(({id, applies, must}) => ({ id, applies, must, ...labels[id as keyof typeof labels] }));
}

export function offers(s: Worksheet): string[] {
  const common = ["f0", ...(s.issued.includes("f0") ? ["f1"] : []), "f2", "b"+version(s.stage), "g", "g2", "l"+version(s.stage)];
  switch (s.stage) {
    case "K1": return [...common, "v", "01", "02", "03"];
    case "K2": return [...common, ...n2, "p2", "c2"];
    case "K3": return [...common, "09", "10", "11", "p3", "c3", "z"];
    case "X": return [];
  }
}
export function requiresFor(s: Worksheet, id: string): string[] {
  const has = (key: string) => s.issued.includes(key);
  if (id === "f1" && !has("f0")) return ["f0"];
  if (id === "v") return has("f1") ? ["V0"] : [];
  if (!isClaim(id)) return [];
  const gaps: string[] = [];
  if (!s.scope.root) gaps.push("root");
  if (!s.scope.supplement) gaps.push("f1");
  if (id.startsWith("g")) return gaps;
  gaps.push(...filesFor(s.stage).filter(k => !s.scope.files.includes(k)));
  if (!id.startsWith("l")) {
    if (s.adopted?.source !== "g2") gaps.push("g2");
    const picture = "l"+version(s.stage);
    if (!has(picture)) gaps.push(picture);
    if (id.startsWith("c") && !has("p"+version(s.stage))) gaps.push("p"+version(s.stage));
  }
  return gaps;
}
export function hintTopics(stage: Delivery) {
  if (stage === "X") return ["21"];
  const extra = stage === "K1" ? [1,2,4,5,6,7,8] : stage === "K2" ? [11,12,13,14] : [14,15,16,17,18,19];
  return [...extra,3,9,10,20].sort((a,b) => a-b).map(i => String(i).padStart(2,"0"));
}
export function missingHintSource(s: Worksheet, topic: string): string | undefined {
  const b = "b"+version(s.stage);
  const needed: Record<string, string[]> = {
    "02":["f1"], "03":[b], "04":["02",b], "05":["02","03",b], "07":["f0","f1"], "08":["g"],
    "09":[b], "10":["l"+version(s.stage)], "12":[b,"06","07"], "13":[b,"08"], "14":[b],
    "16":[b,"09"], "17":["f1","09"], "18":["f1","f2",b], "19":["09","10","11"],
  };
  const missing = needed[topic]?.find(id => !s.issued.includes(id) || requiresFor(s,id).length);
  return missing === "f1" && !s.issued.includes("f0") ? "f0" : missing;
}
export function solutionsFor(stage: Delivery): string[] {
  return stage === "X" ? ["answerX"] : stage === "K1" ? ["answer1","answer2"] :
    stage === "K2" ? ["answer3"] : ["answer4","answer5"];
}
// A result can substantiate a specific fix only on a compatible point. The reviewer
// still has to identify the actual repaired path and give a reason for it.
function testPoints(test: string) {
  const points = ["TE3"];
  if (test === "Z3") return [...points, "display", "R7 07–08"];
  if (test.startsWith("G1-") || test === "N3-S") return points;
  points.push("deletion","DS3");
  if (["N3-M","N2-Alt"].includes(test)) points.push("R7 05");
  if (["N3-P","N3-E","N3-F","N2-Parallel","N2-E"].includes(test)) points.push("R7 06");
  return points;
}
export function exerciseTests(s: Worksheet) {
  return s.issued.flatMap(source => (tests[source] ?? []).map(test => {
    const foreign = version(s.stage) === "3" && test.startsWith("N2");
    const rated = s.ratings[test];
    const rating = rated?.rating;
    const { covered, required } = testBasis(test);
    const missingFiles = rated && !foreign && (rating==="pass" || rating==="fail")
      ? required.filter(f => !rated.files.includes(f)) : [];
    return { test, source, points:testPoints(test), covered, missingFiles, foreign,
      usable: !foreign && rating === "pass" && !failed.includes(test) && !missingFiles.length,
      conflict: !!rating && rating !== "unclear" && rating !== (foreign ? "foreign" : failed.includes(test) ? "fail" : "pass") };
  }));
}

function fixIssues(s: Worksheet, path: FindingPath | undefined, test: string) {
  const tests = exerciseTests(s);
  const proof = tests.find(t => t.test === test)!;
  const issues: string[] = [];
  if (!path || !proof.covered.includes(path)) issues.push("wrongPath");
  if (proof.missingFiles.length) issues.push("missingFiles", ...proof.missingFiles);
  if (!proof.usable && !proof.missingFiles.length) issues.push("retest");
  const contrary = tests.filter(t => path && t.covered.includes(path) && !t.foreign &&
    (failed.includes(t.test) || s.ratings[t.test]?.rating==="fail"));
  if (contrary.length) issues.push("contradiction", ...contrary.map(t => t.test));
  return issues;
}

export function assessmentTargets(s: Worksheet) {
  const points = ["deletion", "display", "TE3"];
  if (exercisePlan(s,"de").some(p => p.id === "DS3" && p.applies)) points.push("DS3");
  if (s.adopted) points.push(...(s.adopted.source === "g2" ? ["R7 05", "R7 06", "R7 07–08"] : ["G"]));
  return points.concat(s.tasks.flatMap((task,i) =>
    (task.ref.startsWith("R7") ? s.scope.supplement : s.scope.root) ? ["GD-"+(i+1)] : []));
}

// Requirements for a positive conclusion. Never grade prose, supply a verdict or substitute a worked answer.
function relevant(point: string, test: string) {
  switch (point) {
    case "TE3": return true;
    case "display": case "R7 07–08": return test === "Z3";
    case "R7 05": return ["N2-Alt","N3-M"].includes(test);
    case "R7 06": return ["N2-Parallel","N2-E","N3-P","N3-E","N3-F"].includes(test);
    default: return test !== "Z3";
  }
}
export function evidenceGaps(s: Worksheet, a: ByKind<"assess">): string[] {
  const gaps: string[] = [];
  const all = exerciseTests(s);
  const cited = all.filter(t => a.sources.includes(t.source));
  const board = ["display","R7 07–08"].includes(a.point);
  const suite = a.point === "TE3";
  const custom = a.point === "G" || a.point.startsWith("GD-");
  if (custom) return ["manualReview"];
  if (s.notes.some(n => n.subject === "question" && n.point === a.point &&
      !s.resolutions.some(r => r.question === n.at))) gaps.push("question");
  if (s.stage!=="X" && !suite && !filesFor(s.stage).every(id => s.scope.files.includes(id))) gaps.push("scopeGap");
  if (!a.coverage) gaps.push("coverage");
  if (s.stage!=="X" && !suite && (!s.scope.root || !s.scope.supplement || !a.sources.includes("f1"))) gaps.push("guidance");
  if (s.stage!=="X" && !a.sources.includes("b"+version(s.stage))) gaps.push("installation");
  if (board && !a.sources.includes("f2")) gaps.push("session");
  if (suite && s.stage!=="X" && !a.sources.includes("11")) gaps.push("directory");

  const applicable = (test:string) => relevant(a.point,test);
  if (cited.some(t => applicable(t.test) && t.foreign && s.ratings[t.test]?.rating !== "foreign")) gaps.push("foreign");
  const contradictions = all.filter(t => !t.foreign && applicable(t.test) && failed.includes(t.test));
  if (contradictions.length) gaps.push("contradiction", ...contradictions.map(t => t.test));
  if (all.some(t => !t.foreign && applicable(t.test) && t.conflict)) gaps.push("ratings");
  if (all.some(t => applicable(t.test) && !t.foreign && s.ratings[t.test]?.rating==="fail")) gaps.push("reportedFailure");
  const incomplete = cited.filter(t => applicable(t.test) && t.missingFiles.length);
  if (incomplete.length) gaps.push("missingFiles", ...incomplete.map(t => t.test));
  if ((board || suite) && s.stage !== "X") {
    if (!cited.some(t => t.test === "Z3")) gaps.push("statusTest");
  }
  if (!board) {
    if (version(s.stage) !== "3") gaps.push("scopeTest");
    else if (!n3.filter(applicable).every(id => cited.some(t => t.test === id && t.usable))) gaps.push("retest");
  }
  return gaps;
}

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error("Invalid exercise");
}
function fields(value: object, keys: string) {
  const names = keys.split(" ");
  check(Object.keys(value).length === names.length && names.every(k => Object.hasOwn(value,k)));
}
function text(value: unknown): asserts value is string {
  check(typeof value === "string" && value.trim() && value.length <= 4000);
}
function choice(values: string[], allowed: string[]) {
  check(Array.isArray(values) && values.length === new Set(values).size && values.every(v => allowed.includes(v)));
}
function record(state: Exercise, action: ExerciseAction, at: number) {
  const s = state.sheet;
  const keys = (tail: string) => fields(action,"kind "+tail);
  if ("reason" in action) text(action.reason);
  const previous = () => state.history.find(h => h.at === s.from)?.sheet;
  const refreshFixes = () => {
    for (const f of s.fixes) {
      const original = previous()?.notes.find(n => n.at===f.finding);
      f.issues = fixIssues(s, original?.path, f.test);
    }
  };
  const invalidate = (test?: string) => {
    const row = test && exerciseTests(s).find(t => t.test===test);
    for (const a of s.assessments) {
      if (!test || (relevant(a.point,test) && row && (!row.foreign || a.sources.includes(row.source)))) a.stale = true;
    }
    for (const f of s.fixes) if (!test || test === f.test) f.stale = true;
  };
  if (action.kind === "revisit") {
    keys("at help id");
    const saved = state.history.find(h => h.at===action.at)?.sheet;
    check(saved && !state.seen[saved.stage].includes(action.id));
    if (action.help==="location") check(hintTopics(saved.stage).includes(action.id) && !missingHintSource(saved,action.id));
    else check(action.help==="solution" && solutionsFor(saved.stage).includes(action.id));
    state.seen[saved.stage].push(action.id);
    return;
  }
  if (action.kind === "advance") {
    keys("snapshot");
    const from = state.history.find(h => h.at === action.snapshot && h.sheet.stage === s.stage);
    check(from && (s.stage === "K1" || (s.stage === "K2" && s.end)));
    const prior = from.sheet;
    const next = initial(s.stage === "K1" ? "K2" : "K3");
    next.from = from.at;
    next.classification = prior.classification;
    next.scope = { ...prior.scope, files: filesFor(next.stage).filter((_,i) => prior.scope.files.includes(filesFor(s.stage)[i]!)) };
    next.issued.push(...prior.issued.filter(k => ["f0","f1","f2","g","g2"].includes(k)));
    next.adopted = prior.adopted;
    next.tasks = [...prior.tasks];
    state.history.push({ at, name: "", sheet: s });
    state.sheet = next;
    return;
  }
  check(!s.end || action.kind === "location" || action.kind === "solution");
  switch (action.kind) {
    case "issue":
    case "location":
    case "solution": {
      keys("id");
      const id = action.id;
      if (action.kind === "issue") {
        check(offers(s).includes(id) && !s.issued.includes(id) && !requiresFor(s,id).length);
        if (id === "03" && !s.issued.includes("02")) s.issued.push("02");
        s.issued.push(id);
        if (tests[id]) refreshFixes();
        if (tests[id] || id === "f1" || id === "f2" || id.startsWith("b") || id === "11") {
          for (const a of s.assessments) {
            if (id.startsWith("b") || (id==="f1" && a.point!=="TE3") ||
                (id==="11" && a.point==="TE3") || (id==="f2" && ["display","R7 07–08"].includes(a.point)) ||
                tests[id]?.some(test => relevant(a.point,test))) a.stale = true;
          }
        }
      } else if (action.kind === "location") {
        check(hintTopics(s.stage).includes(id) && !missingHintSource(s,id) && !s.locations.includes(id));
        check(!state.seen[s.stage].includes(id));
        state.seen[s.stage].push(id);
        s.locations.push(id);
      } else {
        check(solutionsFor(s.stage).includes(id) && !s.solutions.includes(id));
        check(!state.seen[s.stage].includes(id));
        state.seen[s.stage].push(id);
        s.solutions.push(id);
      }
      break;
    }
    case "scope": {
      keys("scope");
      const scope = action.scope;
      fields(scope, "files root supplement");
      check(typeof scope.root === "boolean" && typeof scope.supplement === "boolean" &&
        (!scope.supplement || s.issued.includes("f1")));
      choice(scope.files, filesFor(s.stage));
      if (s.scope.root !== scope.root || s.scope.supplement !== scope.supplement) {
        s.adopted = null;
      }
      if (scope.root !== s.scope.root || scope.supplement !== s.scope.supplement ||
          scope.files.length !== s.scope.files.length || scope.files.some(f => !s.scope.files.includes(f))) invalidate();
      s.scope = scope;
      break;
    }
    case "classify":
      keys("answers basis");
      text(action.basis);
      check(action.answers && typeof action.answers === "object" && !Array.isArray(action.answers));
      for (const [id,value] of Object.entries(action.answers)) {
        const q = QUESTIONS.find(row => row.id === id);
        text(value);
        check(q && (q.kind === "yn" ? ["yes","no"].includes(value) : !q.options.length || q.options.includes(value)));
      }
      if (JSON.stringify(s.classification) !== JSON.stringify(action)) invalidate();
      s.classification = action;
      break;
    case "task":
      keys("ref question");
      text(action.question);
      check((s.scope.root && /^AGENTS\.md 0[1-5]$/.test(action.ref)) ||
        (s.scope.supplement && /^R7 (0[1-9]|1[0-2])$/.test(action.ref)));
      s.tasks.push({ref:action.ref,question:action.question});
      break;
    case "adopt":
      keys("source reason");
      check(["g","g2"].includes(action.source) && s.issued.includes(action.source) && !requiresFor(s,action.source).length);
      if (s.adopted?.source !== action.source) invalidate();
      s.adopted = action;
      break;
    case "rate": {
      keys("test rating reason files");
      choice(action.files,filesFor(s.stage));
      check(action.rating !== "pass" || action.files.length);
      check(["pass","fail","foreign","unclear"].includes(action.rating) && exerciseTests(s).some(t => t.test === action.test));
      if (JSON.stringify(s.ratings[action.test]) !== JSON.stringify(action)) invalidate(action.test);
      s.ratings[action.test] = action;
      refreshFixes();
      break;
    }
    case "assess":
      keys("point result reason sources coverage");
      check(assessmentTargets(s).includes(action.point) && ["yes","no","open"].includes(action.result) && typeof action.coverage === "boolean");
      choice(action.sources,s.issued.filter(k => !requiresFor(s,k).length));
      s.assessments.push({...action, at, originalGaps:evidenceGaps(s, action), stale:false});
      break;
    case "note":
      keys("path" in action ? "point source subject reason path" : "point source subject reason");
      if ("path" in action) check(action.subject==="finding" && paths.includes(action.path));
      check(assessmentTargets(s).includes(action.point));
      check(s.issued.includes(action.source) && ["question","finding","review","customer","lead"].includes(action.subject));
      if (action.subject === "question" || action.subject === "finding") {
        for (const a of s.assessments) if (a.point === action.point) a.stale = true;
      }
      s.notes.push({...action,at});
      break;
    case "resolve": {
      keys("question source reason");
      const note = s.notes.find(n => n.at === action.question && n.subject === "question");
      check(note && s.issued.includes(action.source) && !requiresFor(s,action.source).length);
      check(!s.resolutions.some(r => r.question === note.at));
      for (const a of s.assessments) if (a.point === note.point) a.stale = true;
      s.resolutions.push(action);
      break;
    }
    case "link": {
      keys("previous current reason");
      const prior = state.history.find(h => h.at === s.from);
      const old = prior?.sheet.notes.find(n => n.at === action.previous && n.subject === "finding");
      check(old && !old.point.startsWith("GD-") && s.notes.some(n =>
        n.at === action.current && n.subject === "finding" && n.point === old.point));
      check(!s.links.some(l => l.current === action.current));
      s.links.push(action);
      break;
    }
    case "fix": {
      keys("finding test reason");
      const prior = state.history.find(h => h.at === s.from);
      const original = prior?.sheet.notes.find(n => n.subject === "finding" && n.at === action.finding);
      check(original && assessmentTargets(s).includes(original.point));
      check(s.issued.includes("b"+version(s.stage)) && s.scope.root && s.scope.supplement);
      // Preserve reasoned attempts (including older ones with no path). Only a matching
      // proof without an outstanding contradiction can be shown as a confirmed fix.
      check(exerciseTests(s).some(t => t.test === action.test && !t.foreign &&
        s.ratings[t.test]?.rating==="pass" && !failed.includes(t.test) && t.points.includes(original.point)));
      for (const a of s.assessments) if (a.point === original.point) a.stale = true;
      s.fixes.push({...action,issues:fixIssues(s,original.path,action.test),stale:false});
      break;
    }
    case "snapshot":
      keys("name");
      text(action.name);
      state.history.push({at,name:action.name,sheet:structuredCloneSheet(s)});
      break;
    case "finish":
      keys("reason");
      check(s.stage !== "K1" && state.history.some(h => h.sheet.stage === s.stage));
      s.end = action.reason;
      break;
    default: check(false);
  }
}
function structuredCloneSheet(s: Worksheet): Worksheet {
  return JSON.parse(JSON.stringify(s)) as Worksheet;
}
export function replayExercise(counter: boolean, actions: readonly ExerciseAction[]): Exercise {
  const state: Exercise = { sheet:initial(counter ? "X" : "K1"), history:[],seen:{K1:[],K2:[],K3:[],X:[]} };
  actions.forEach((action,i) => record(state,action,i+1));
  return state;
}
export interface AttemptInfo { id: string; lang: Lang; stage: Delivery; revision: number; ended: boolean }
export interface PracticeView extends AttemptInfo {
  at: number;
  sheet: Worksheet;
  prior: Worksheet | null;
  snapshots: {name: string; stage: Delivery; at: number}[];
  cards: { id: string; body: string; gaps: string[]; claim: boolean }[];
  requests: {id:string; gaps:string[]; claim:boolean}[];
  hints: { id:string; title:string; thought:string; method:string; location:string; missing:string }[];
  solutions: string[];
  opened: string[];
  questions: ReturnType<typeof exerciseQuestions>;
  files: string[];
  paths: FindingPath[];
  plan: ReturnType<typeof exercisePlan>;
  tests: ReturnType<typeof exerciseTests>;
  targets: string[];
  gaps: string[][];
}
export type PracticeRequest =
  | { op:"list" }
  | { op:"start"; lang:Lang }
  | { op:"open"; id:string; at:number }
  | { op:"remove" | "counter"; id:string; revision:number }
  | { op:"apply"; id:string; revision:number; action:ExerciseAction };
export type PracticeReply = { error:"invalid" | "conflict" | "unavailable" } |
  { list:AttemptInfo[]; unreadable:number } | { view:PracticeView };
