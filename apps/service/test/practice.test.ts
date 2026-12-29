import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PracticeReply, PracticeView } from "@ainalyxr/core";
import { PracticeService } from "../src/practice.js";
import { Application } from "../src/application.js";
import { material } from "../src/kranich-material.js";

let dir: string;
let service: PracticeService;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(),"ainalyxr-practice-"));
  service = new PracticeService(dir);
});
afterEach(() => rm(dir,{recursive:true,force:true}));
function view(reply:PracticeReply): PracticeView {
  if ("view" in reply) return reply.view;
  throw Error(JSON.stringify(reply));
}
const start = async () => view(await service.handle({op:"start",lang:"en"}));
const apply = (v:PracticeView,action:unknown) => service.handle({op:"apply",id:v.id,revision:v.revision,action});

describe("local Kranich attempts", () => {
  it("uses the chosen edition and withholds unrequested sources, hints and answers", async () => {
    for (const lang of ["de","en"] as const) {
      const first = view(await service.handle({op:"start",lang}));
      expect(first.cards.find(c => c.id==="root")!.body).toContain("AGENTS."+lang);
      expect(first.cards.every(c => !c.claim && !c.id.startsWith("answer"))).toBe(true);
      expect(first.hints.every(h => h.location==="")).toBe(true);
      expect(first.cards.some(c => c.id==="02")).toBe(false);
      const marked = view(await apply(first,{kind:"location",id:"01"}));
      expect(marked.hints.find(h => h.id==="01")!.location).toContain("T.04");
      const resumed = view(await new PracticeService(dir).handle({op:"open",id:first.id,at:0}));
      expect(resumed).toEqual(marked);
      const solved = view(await apply(marked,{kind:"solution",id:"answer2"}));
      expect(solved.sheet.solutions).toEqual(["answer2"]);
      expect(solved.sheet.assessments).toEqual([]);
      expect(await apply(solved,{kind:"note",source:"answer2",reason:"copied",point:"deletion",subject:"finding"})).toEqual({error:"invalid"});
    }
  });
  it("rejects stale changes and deletion across windows without mixing independent attempts", async () => {
    const first = await start();
    const other = await start();
    const results = await Promise.all([apply(first,{kind:"issue",id:"02"}),apply(first,{kind:"issue",id:"f0"})]);
    expect(results.filter(result => "view" in result)).toHaveLength(1);
    expect(results).toContainEqual({error:"conflict"});
    expect(await service.handle({op:"remove",id:first.id,revision:0})).toEqual({error:"conflict"});
    expect(await service.handle({op:"remove",id:first.id,revision:1})).toEqual({list:[{
      id:other.id,revision:0,stage:"K1",lang:"en",ended:false,
    }],unreadable:0});
    expect(await apply(first,{kind:"issue",id:"f0"})).toEqual({error:"unavailable"});
  });
  it("never repairs a broken journal or accepts a real-project command", async () => {
    const v = await start();
    expect(await apply(v,{kind:"open",path:"."})).toEqual({error:"invalid"});
    expect(await apply(v,{kind:"issue",id:"f0",draft:"unsubmitted"})).toEqual({error:"invalid"});
    expect(await service.handle({op:"open",id:"../projects",at:0})).toEqual({error:"invalid"});
    const path = join(dir,"practice",v.id+".json");
    await writeFile(path,"{");
    expect(await apply(v,{kind:"issue",id:"f0"})).toEqual({error:"unavailable"});
    expect(await readFile(path,"utf8")).toBe("{");
    expect(await service.handle({op:"list"})).toEqual({list:[],unreadable:1});
  });
  it("requires a closed K3 and creates an independent X with a distinct report", async () => {
    let v = await start();
    const counter = () => service.handle({op:"counter",id:v.id,revision:v.revision});
    const save = {kind:"snapshot",name:"record"};
    const finish = {kind:"finish",reason:"limited review only"};
    for (const action of [save,{kind:"advance",snapshot:1},save,finish,{kind:"advance",snapshot:3},
      {kind:"issue",id:"09"},{kind:"solution",id:"answer4"},save]) v=view(await apply(v,action));
    expect(await counter()).toEqual({error:"invalid"});
    v=view(await apply(v,finish));
    const x = view(await counter());
    expect(x.id).not.toBe(v.id);
    expect(x.sheet).toMatchObject({stage:"X",solutions:[],locations:[],notes:[],assessments:[],ratings:{},from:0});
    expect(x.snapshots).toEqual([]);
    expect(x.cards.map(c => c.body).join(" ")).not.toContain("N3-P");
    expect(x.cards.find(c => c.id==="x")?.body).toContain("N2-Parallel");
  });
  it("records later help on the attempt without rewriting snapshots or issuing missing evidence", async () => {
    let v = await start();
    v = view(await apply(v,{kind:"snapshot",name:"first"}));
    v = view(await apply(v,{kind:"advance",snapshot:1}));
    const original = view(await service.handle({op:"open",id:v.id,at:1}));
    const marker = {kind:"revisit",at:1,help:"solution",id:"answer2"};
    expect(await apply(v,{...marker,id:"answer4"})).toEqual({error:"invalid"});
    expect(await apply(v,{...marker,help:"location",id:"05"})).toEqual({error:"invalid"});
    const compared = view(await apply(v,marker));
    expect(compared.at).toBe(1);
    expect(compared.opened).toEqual(["answer2"]);
    const hint = view(await apply(compared,{...marker,help:"location",id:"01"}));
    expect(hint.sheet).toEqual(original.sheet);
    expect(hint.hints.find(h => h.id==="01")?.location).toContain("T.04");
    const current = view(await service.handle({op:"open",id:v.id,at:0}));
    expect(current.sheet).toEqual(v.sheet);
    expect(current.opened).toEqual([]);
    const reopened = view(await new PracticeService(dir).handle({op:"open",id:v.id,at:1}));
    expect(reopened).toEqual(hint);
  });

  it("leaves a real project open and refuses practice envelopes on its routes", async () => {
    const root = join(dir,"input");
    await mkdir(root);
    await writeFile(join(root,"example.ts"),"const sample = 42;");
    const app = await Application.create({AINALYXR_DATA:join(dir,"data"),PATH:"",AINALYXR_CODEX:"/usr/bin/false"});
    const query = new URLSearchParams();
    await app.call("POST","/api/open",query,{path:root});
    const project = () => app.call("GET","/api/project",query,{});
    const current = await project();
    const request = {practice:{op:"start",lang:"en"}};
    const reply = await app.call("POST","/api/practice",query,request) as PracticeReply;
    expect(view(reply).lang).toBe("en");
    await expect(app.call("POST","/api/close",query,request)).rejects.toMatchObject({status:400});
    expect(await project()).toEqual(current);
    expect(await readdir(root)).toEqual(["example.ts"]);
  });
  it("ships complete parallel editions with independently confirmed identical annexes", () => {
    expect(Object.keys(material.en.cards)).toEqual(Object.keys(material.de.cards));
    for (const {cards,hints} of Object.values(material)) {
      expect(Object.keys(hints)).toHaveLength(21);
      expect(Object.values(hints).every(row => row.length===4 && row.every(Boolean))).toBe(true);
      const annex = (key:string) => cards[key]!.split("```text")[1]?.split("```")[0];
      expect(annex("f0")).toContain("12 ");
      expect(annex("f1")).toBe(annex("f0"));
      for (const card of Object.values(cards)) expect(card.split("```").length%2).toBe(1);
    }
  });
});
