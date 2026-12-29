import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, readdir, unlink } from "node:fs/promises";
import { join } from "node:path";
import {
  paths, assessmentTargets, evidenceGaps, exercisePlan, exerciseQuestions, exerciseTests, filesFor, hintTopics,
  isClaim, isLang, missingHintSource, offers, replayExercise, requiresFor, solutionsFor,
  type AttemptInfo, type Exercise, type ExerciseAction, type Lang, type PracticeReply, type PracticeRequest,
} from "@ainalyxr/core";
import { material } from "./kranich-material.js";
import { publish, withProjectLock } from "./project-storage.js";

// No Project, project path, connector, renderer-supplied text as material or global language changes.
interface Journal { id: string; edition: string; lang: Lang; counter: boolean; actions: ExerciseAction[] }
const edition = (lang: Lang) => createHash("sha256").update("kranich-1/"+lang+JSON.stringify(material[lang])).digest("hex");
const validId = (id: unknown): id is string => typeof id === "string" && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);
function info(j: Journal, state: Exercise): AttemptInfo {
  return { id:j.id, lang:j.lang, stage:state.sheet.stage, revision:j.actions.length, ended:!!state.sheet.end };
}
function view(j: Journal, state: Exercise, at = 0): PracticeReply {
  const s = at === 0 ? state.sheet : state.history.find(h => h.at === at)?.sheet;
  if (!s) return {error:"invalid"};
  const {cards,hints} = material[j.lang];
  const opened = state.seen[s.stage].filter(id => solutionsFor(s.stage).includes(id));
  return {view:{
    ...info(j,state), at, sheet:s, prior:state.history.find(h => h.at === s.from)?.sheet ?? null,
    snapshots:state.history.map(h => ({name:h.name,stage:h.sheet.stage,at:h.at})),
    cards:[...s.issued,...opened].map(id => ({
      id, body:cards[id]!, claim:isClaim(id), gaps:requiresFor(s,id),
    })),
    requests:offers(s).filter(id => !s.issued.includes(id)).map(id => ({id,claim:isClaim(id),gaps:requiresFor(s,id)})),
    hints:hintTopics(s.stage).map(id => {
      const row = hints[id]!;
      const missing = missingHintSource(s,id) ?? "";
      return {id,title:row[0]!,thought:row[1]!,method:row[2]!,missing,
        location:!missing && state.seen[s.stage].includes(id) ? row[3]! : ""};
    }),
    opened, solutions:solutionsFor(s.stage), questions:exerciseQuestions(j.lang), files:filesFor(s.stage), paths,
    plan:exercisePlan(s,j.lang), tests:exerciseTests(s), targets:assessmentTargets(s),
    gaps:s.assessments.map(a => evidenceGaps(s,a)),
  }};
}
function valid(value: unknown): value is PracticeRequest {
  if (!value || typeof value !== "object" || !("op" in value)) return false;
  const keys = (names:string) => Object.keys(value).sort().join(" ") === names;
  if (value.op === "list") return keys("op");
  if (value.op === "start") return keys("lang op") && "lang" in value && isLang(value.lang);
  if (!("id" in value) || !validId(value.id)) return false;
  if (value.op === "open") return keys("at id op") && "at" in value && Number.isSafeInteger(value.at);
  if (!("revision" in value) || !Number.isSafeInteger(value.revision)) return false;
  return value.op === "apply" ? keys("action id op revision") :
    (value.op === "counter" || value.op === "remove") && keys("id op revision");
}

export class PracticeService {
  private readonly dir: string;
  constructor(root: string) { this.dir = join(root,"practice"); }
  private path(id: string) { return join(this.dir,id+".json"); }
  private async read(id: string) {
    const path = this.path(id);
    if (!(await lstat(path)).isFile()) throw new Error();
    const j = JSON.parse(await readFile(path,"utf8")) as Journal;
    if (j.id !== id || !isLang(j.lang) || j.edition !== edition(j.lang) ||
        typeof j.counter !== "boolean" || !Array.isArray(j.actions)) throw new Error();
    return {j,state:replayExercise(j.counter,j.actions)};
  }
  private async list(): Promise<PracticeReply> {
    const list: AttemptInfo[] = [];
    let unreadable = 0;
    for (const name of await readdir(this.dir)) {
      const id = name.slice(0,-5);
      if (!name.endsWith(".json") || !validId(id)) continue;
      try {
        const {j,state} = await this.read(id);
        list.push(info(j,state));
      } catch { unreadable++; }
    }
    return {list,unreadable};
  }
  private async create(lang: Lang,counter: boolean) {
    const j: Journal = {id:randomUUID(),edition:edition(lang),lang,counter,actions:[]};
    await publish(this.path(j.id),JSON.stringify(j));
    return view(j,replayExercise(counter,[]));
  }
  async handle(request: unknown): Promise<PracticeReply> {
    if (!valid(request)) return {error:"invalid"};
    try {
      await mkdir(this.dir,{recursive:true,mode:0o700});
      if (!(await lstat(this.dir)).isDirectory()) return {error:"unavailable"};
      if (request.op === "list") return await this.list();
      if (request.op === "start") return await this.create(request.lang,false);
      return await withProjectLock<PracticeReply>(this.dir,async () => {
        const {j,state} = await this.read(request.id);
        if (request.op === "open") return view(j,state,request.at);
        if (request.revision !== j.actions.length) return {error:"conflict"};
        if (request.op === "remove") {
          await unlink(this.path(j.id));
          return this.list();
        }
        if (request.op === "counter") {
          if (state.sheet.stage !== "K3" || !state.sheet.end) return {error:"invalid"};
          return this.create(j.lang,true);
        }
        if (request.op !== "apply") return {error:"invalid"};
        j.actions.push(request.action);
        let next: Exercise;
        try { next = replayExercise(j.counter,j.actions); } catch { return {error:"invalid"}; }
        const reply = view(j,next,request.action.kind==="revisit" ? request.action.at : 0);
        await publish(this.path(j.id),JSON.stringify(j));
        return reply;
      });
    } catch { return {error:"unavailable"}; }
  }
}
