import { describe, expect, it } from "vitest";
import {
  assessmentTargets, evidenceGaps, exercisePlan, exerciseQuestions, exerciseTests, missingHintSource,
  replayExercise, filesFor, type Delivery, type ExerciseAction, type Worksheet,
} from "../src/practice.js";

const issue = (id: string): ExerciseAction => ({kind:"issue",id});
const choose = (stage:Delivery): ExerciseAction => ({kind:"scope",scope:{files:filesFor(stage),root:true,supplement:true}});
const scope = [issue("f0"),issue("f1"),choose("K1")];
const save: ExerciseAction = {kind:"snapshot",name:"baseline"};
const finish: ExerciseAction = {kind:"finish",reason:"More tests needed"};
const finding: ExerciseAction = {kind:"note",subject:"finding",point:"deletion",source:"05",reason:"old message"};
const k2: ExerciseAction[] = [...scope,save,{kind:"advance",snapshot:4}];
const k3: ExerciseAction[] = [...k2,issue("05"),finding,save,finish,{kind:"advance",snapshot:8}];
const state = (actions:ExerciseAction[]) => replayExercise(false,actions).sheet;
const rate = (test:string):Extract<ExerciseAction,{kind:"rate"}> => ({kind:"rate",test,files:filesFor("K3"),rating:"pass",reason:"Compared the reading with the requirement"});
const assessment = (point:string,sources:string[]):Extract<ExerciseAction,{kind:"assess"}> =>
  ({kind:"assess",point,sources,result:"yes",reason:"Reviewed",coverage:true});
const available = (s:Worksheet) => exerciseTests(s).filter(t => !t.foreign).map(t => rate(t.test));
const full = [...k3,issue("b3"),issue("09")];

describe("Kranich practice", () => {
  it("uses the catalogue and leaves unconfirmed classifications incomplete", () => {
    const answers:Record<string,string> = {};
    for (const q of exerciseQuestions("en")) answers[q.id]=q.choices[0]?.value ?? "service";
    answers["S10"]="hoch";
    answers["S6"]="no";
    const classify:ExerciseAction = {kind:"classify",basis:"deployment",answers};
    const plan = exercisePlan(state([classify]),"en");
    expect(plan).toHaveLength(41);
    expect(plan.filter(p => p.must)).toHaveLength(31);
    expect(plan.find(p => p.id==="DS3")?.text).toMatch(/deletion/);
    answers["S5"]="no";
    expect(assessmentTargets(state([classify]))).not.toContain("DS3");
    delete answers["S5"];
    expect(exercisePlan(state([classify]),"de")).toEqual([]);
  });
  it("keeps an unsupported assessment and preserves the earlier evidence boundary", () => {
    const yes = assessment("deletion",["G1"]);
    const record = replayExercise(false,[yes,save,issue("03")]);
    const old = record.history[0]!.sheet;
    expect(old.assessments[0]).toMatchObject({result:"yes",stale:false});
    expect(evidenceGaps(old,yes)).toContain("scopeTest");
    expect(evidenceGaps(old,yes)).not.toContain("N1a");
    expect(evidenceGaps(record.sheet,yes)).toEqual(expect.arrayContaining(["N1a","N1b"]));
    expect(record.sheet.assessments[0]?.stale).toBe(true);
    expect(record.sheet.issued).toContain("G1");
    expect(() => state([{...yes,reason:" "}])).toThrow();
  });
  it("does not supply a location, solution or a prepared claim by guessing scope from a title", () => {
    expect(missingHintSource(state([]),"04")).toBe("02");
    expect(() => state([{kind:"location",id:"04"}])).toThrow();
    expect(() => state([issue("answer2")])).toThrow();
    expect(() => state([issue("f1")])).toThrow();
    expect(() => state([...k2,issue("l2"),{kind:"task",question:"R7 05",ref:"R7 05"},issue("p2")])).toThrow();
    const tasks:ExerciseAction[] = [...k2,issue("g2"),{kind:"adopt",source:"g2",reason:"checked"},issue("l2")];
    expect(() => state([...tasks,issue("c2")])).toThrow();
    expect(state([...tasks,issue("p2"),issue("c2")]).issued).toContain("c2");
    expect(() => state([...tasks,{kind:"scope",scope:{root:true,supplement:true,files:["T"]}},issue("p2")])).toThrow();
  });
  it("uses the selected snapshot, requires a reason at K2 and freezes the old stage", () => {
    expect(() => state([...k2,save,{kind:"advance",snapshot:6}])).toThrow();
    expect(() => state([...k2,save,{kind:"finish",reason:""}])).toThrow();
    expect(() => state([...k2,save,finish,issue("04")])).toThrow();
    expect(() => state([...k2,save,finish,{kind:"advance",snapshot:4}])).toThrow();
    expect(state(k3)).toMatchObject({stage:"K3",from:8,ratings:{},notes:[]});
    expect(replayExercise(false,k3).history.at(-1)?.sheet.end).toBe("More tests needed");
  });
  it("requires current evidence, all eight ratings and explicit coverage, separates Z3 and TE3", () => {
    const positive = assessment("deletion",["09","b3","f1"]);
    expect(evidenceGaps(state(k3),assessment("deletion",["07"]))).toContain("foreign");
    const rows = available(state(full));
    expect(rows).toHaveLength(8);
    expect(evidenceGaps(state([...full,...rows.slice(1)]),positive)).toContain("retest");
    const reviewed = [...full,...rows,positive,issue("10"),issue("11")];
    const s = state(reviewed);
    expect(s.assessments[0]?.stale).toBe(false);
    expect(evidenceGaps(s,positive)).toEqual([]);
    expect(evidenceGaps(s,{...positive,coverage:false})).toContain("coverage");
    for (const point of ["TE3","display"]) expect(evidenceGaps(s,assessment(point,s.issued))).toContain("Z3");
    expect(state([...reviewed,{kind:"rate",test:"N3-M",files:["M3"],rating:"unclear",reason:"check"}]).assessments[0]?.stale).toBe(true);
  });
  it("rejects foreign, unrelated or failed results for fixes and invalidates a changed proof", () => {
    const fix: ExerciseAction = {kind:"fix",finding:7,test:"N3-M",reason:"migration tested"};
    const before = [...full,...available(state(full))];
    for (const test of ["N3-S","N2-Neu","Z3"]) expect(() => state([...before,{...fix,test}])).toThrow();
    const after = state([...before,fix,{kind:"rate",test:"N3-M",files:["M3"],rating:"fail",reason:"reviewed again"}]);
    expect(after.fixes[0]?.stale).toBe(true);
    expect(() => state([...before,{...fix,finding:10}])).toThrow();
  });
  it("keeps X separate, with no route to complete the absent current measurement", () => {
    const x = replayExercise(true,[]).sheet;
    expect(x.locations).toEqual([]);
    expect(x.solutions).toEqual([]);
    expect(x.ratings).toEqual({});
    expect(() => replayExercise(true,[issue("09")])).toThrow();
    expect(() => replayExercise(true,[{kind:"solution",id:"answer4"}])).toThrow();
    expect(exerciseTests(x).map(t => t.test)).not.toContain("N3-P");
    expect(evidenceGaps(x,assessment("deletion",["x"]))).toContain("retest");
  });
});

describe("first-time review of Kranich", () => {
  const legacy:ExerciseAction = {...finding, path:"migration"};
  const next = [...k3];
  next[6] = legacy;
  const reviewed = [...next,issue("b3"),issue("09"),...available(state(full))];

  it("keeps the original evidence boundary without requiring a manual checkpoint", () => {
    const yes = assessment("deletion",["G1"]);
    const s = state([yes,issue("03")]);
    expect(s.assessments[0]?.originalGaps).toEqual(evidenceGaps(state([]),yes));
    expect(s.assessments[0]?.originalGaps).not.toContain("N1a");
    expect(evidenceGaps(s,yes)).toContain("N1a");
  });

  it("retains a rating scoped to the wrong excerpts without granting formal coverage", () => {
    const s = state([...reviewed,{...rate("N3-P"),files:["T"]}]);
    expect(s.ratings["N3-P"]?.rating).toBe("pass");
    expect(exerciseTests(s).find(t => t.test==="N3-P")?.usable).toBe(false);
    expect(evidenceGaps(s,assessment("DS3",["09","f1","b3"]))).toContain("retest");
    const scoped = state([...reviewed,{...rate("N3-P"),files:["D3","L3"]}]);
    expect(exerciseTests(scoped).find(t => t.test==="N3-P")?.usable).toBe(true);
  });

  it("does not confirm a legacy migration with a new-format test or a parallel retest", () => {
    const k1 = [...scope,issue("02"),{...legacy,source:"02"},save,{kind:"advance",snapshot:6}] as ExerciseAction[];
    const s = state([...k1,issue("b2"),issue("04"),issue("05"),
      {...rate("N2-Neu"),files:filesFor("K2")},{kind:"fix",finding:5,test:"N2-Neu",reason:"looks good"}]);
    expect(s.fixes[0]?.issues).toContain("N2-Alt");
    expect(s.fixes[0]?.issues).toContain("wrongPath");
    const approved = state([...reviewed,{kind:"fix",finding:7,test:"N3-M",reason:"inventory controlled"}]);
    expect(approved.fixes[0]?.issues).toEqual([]);
    const fix: ExerciseAction = {kind:"fix",finding:7,test:"N3-P",reason:"unchanged"};
    expect(state([...reviewed,fix]).fixes[0]?.issues).toContain("wrongPath");
    const old = state([...full,...available(state(full)),{...fix,test:"N3-M"}]);
    expect(old.fixes[0]?.issues).toContain("wrongPath");
  });

  it("accepts minimal relevant excerpts and distinguishes the two late responses", () => {
    const expected:Record<string,string[]> = {
      M:["M3"], L:["L3"], W:["D3","L3"], P:["D3","L3"], E:["P","D3","L3"],
      F:["J","D3","L3"], Z:["L","L3"], S:["S","L3"],
    };
    const rows = Object.entries(expected).map(([id,files]) => ({...rate("N3-"+id),files}));
    const baseline = next.map(a => a.kind==="note" ? {...a,path:"inputAck" as const} : a);
    const input = [...baseline,issue("b3"),issue("09"),...rows];
    const proof:ExerciseAction = {kind:"fix",finding:7,test:"N3-E",reason:"response after cleanup"};
    expect(state([...input,proof]).fixes[0]?.issues).toEqual([]);
    expect(state([...input,{...proof,test:"N3-F"}]).fixes[0]?.issues).toContain("wrongPath");
    expect(evidenceGaps(state(input),assessment("DS3",["09","f1","b3"]))).toEqual([]);
  });

  it("requires only supplied evidence in X and keeps the foreign trial separate from Z3", () => {
    const x = replayExercise(true,[]).sheet;
    const gaps = evidenceGaps(x,assessment("deletion",["x"]));
    expect(gaps).toEqual(["foreign","retest"]);
    const display = evidenceGaps(x,assessment("display",["x","f2"]));
    expect(display).toEqual(["contradiction","Z3"]);
  });

  it("does not let a foreign rating change an independent current assessment", () => {
    const yes = assessment("deletion",["09","f1","b3"]);
    const s = state([...reviewed,yes,{kind:"rate",test:"N2-Alt",files:[],rating:"fail",reason:"failed on K2"}]);
    expect(s.assessments[0]?.stale).toBe(false);
    expect(evidenceGaps(s,yes)).toEqual([]);
  });
});
