import { afterNextRender, inject, Injector, ChangeDetectionStrategy, Component, ElementRef, computed, output, signal, viewChild } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type { Delivery, Assessment, ExerciseAction, PracticeReply, PracticeRequest, PracticeView, Rating } from "../../../../packages/core/src/practice.js";
import { call } from "./api.js";
import { language, type Lang } from "./i18n/index.js";
import { parse } from "./markdown.js";
import { DocumentComponent } from "./document.component.js";
import { practiceText } from "./practice-texts.js";
import {
  assignment, documentRef, documentTitle, enquiry, evidenceLabel, practiceEffect, practicePoint,
  practiceQuestion, prerequisites, releases, testTitle,
} from "./practice-names.js";

const references:Record<string,string[]> = {
  answer1:["root","f0","f1","g","g2"], answer2:["f1","G1","T","S","D1","L1","b1","02","03"],
  answer3:["f1","b2","P","D2","L2","M2","04","05","06","07","08"],
  answer4:["f1","D3","L3","M3","b3","p3","09"], answer5:["f1","f2","B","b3","09","10","11"], answerX:["x"],
};

@Component({
  selector:"av-practice", changeDetection:ChangeDetectionStrategy.OnPush,
  imports:[DocumentComponent,NgTemplateOutlet],
  templateUrl:"./practice.component.html", styleUrl:"./practice.component.css",
  host:{"(window:beforeunload)":"warn($event)"},
})
export class PracticeComponent {
  readonly close = output<void>();
  private readonly injector = inject(Injector);
  readonly directory = viewChild<ElementRef<HTMLDetailsElement>>("directory");
  readonly previousDocument = signal<{id:string; top:number} | null>(null);
  readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>("dialog");
  readonly panel = viewChild<ElementRef<HTMLElement>>("panel");
  readonly reader = viewChild<ElementRef<HTMLElement>>("reader");
  readonly view = signal<PracticeView|null>(null);
  readonly attempts = signal<Extract<PracticeReply,{list:unknown}>>({list:[],unreadable:0});
  readonly busy = signal(false);
  readonly error = signal("");
  readonly question = signal("");
  readonly stay = viewChild<ElementRef<HTMLButtonElement>>("stay");
  private beforeConfirmation: HTMLElement | undefined;
  private confirmAction = () => {};
  readonly tabs = computed(() => this.view()?.sheet.stage==="X"
    ? ["tests","judge","sheet","next","help"] : ["ask","scope","plan","tests","judge","sheet","next","help"]);
  readonly tab = signal("ask");
  readonly card = signal("brief");
  readonly current = computed(() => this.view()?.cards.find(c => c.id === this.card()));
  readonly blocks = computed(() => parse(this.current()?.body ?? ""));
  readonly frozen = computed(() => !!(this.view()?.at || this.view()?.sheet.end));
  readonly compare = signal("");
  readonly used = computed(() => references[this.compare()] ?? []);
  readonly additional = computed(() => this.used().filter(id => !this.view()?.sheet.issued.includes(id)));
  readonly worked = computed(() => parse(this.view()?.cards.find(c => c.id === this.compare())?.body ?? ""));
  readonly releases = releases;
  readonly issued = computed(() => this.view()?.cards.filter(c => !c.id.startsWith("answer")) ?? []);
  readonly operations = computed(() => this.issued().find(c => /^b[123]$/.test(c.id)));
  readonly hasClaims = computed(() => this.issued().some(c => c.claim));
  readonly origin = computed(() => {
    const v = this.view();
    return v?.snapshots.find(h => h.at===v.sheet.from);
  });
  readonly checkpoint = computed(() => {
    const v = this.view();
    return v?.snapshots.find(h => h.at===v.at);
  });
  readonly languages:Lang[] = ["de","en"];
  readonly lang = computed(() => this.view()?.lang ?? language());
  readonly t = (id:string) => practiceText(this.lang(),id);
  readonly taskRefs = computed(() => {
    const scope = this.view()?.sheet.scope;
    const refs = (name:string,n:number) => Array.from({length:n},(_,i) => name+" "+String(i+1).padStart(2,"0"));
    return [...(scope?.root ? refs("AGENTS.md",5) : []), ...(scope?.supplement ? refs("R7",12) : [])];
  });
  readonly otherCard = computed(() => this.view()?.cards.find(c => c.id===this.side()));
  readonly mandatory = computed(() => this.view()?.plan.filter(p => p.must).length);
  readonly hasFindings = computed(() => this.view()?.prior?.notes.some(n => n.subject==="finding"));
  needsScope(gaps:string[]) { return gaps.some(id => this.view()?.sheet.issued.includes(id)); }
  mayAssessFix(point:string, test:string) { return this.matchingPoint(point).some(t => t.test===test); }
  async saveFix(finding:number, key:string) {
    if (await this.apply({kind:"fix",finding,test:this.text(key+"test"),reason:this.text(key+"reason")},key)) {
      this.show("sheet");
    }
  }
  matchingPoint(point:string) {
    const v = this.view()!;
    return v.tests.filter(t => !t.foreign && v.sheet.ratings[t.test]?.rating==="pass" &&
      !t.conflict && t.points.includes(point) && v.targets.includes(point));
  }
  samePoint(point:string) {
    const s = this.view()!.sheet;
    return s.notes.filter(n => n.subject==="finding" && n.point===point && !point.startsWith("GD-") &&
      !s.links.some(l => l.current===n.at));
  }
  resolved(at:number) { return this.view()!.sheet.resolutions.find(r => r.question===at); }
  readonly previousTab = signal("ask");
  readonly side = signal("");
  readonly other = computed(() => parse(this.view()?.cards.find(c => c.id===this.side())?.body ?? ""));
  async saveAssessment(action:Extract<ExerciseAction,{kind:"assess"}>,key:string) {
    if (await this.apply(action,key)) this.show("sheet");
  }
  readonly anchors = computed(() => this.view()?.snapshots.filter(h => h.name && h.stage === this.view()?.stage));
  readonly subjects = ["question","finding","review","customer","lead"] as const;
  readonly ratings: Rating[] = ["pass","fail","unclear","foreign"];
  readonly results: Assessment[] = ["yes","no","open"];
  readonly dirty = signal(false);
  private drafts = new Map<string,string>();
  private selection = new Map<string,string>();
  ngAfterViewInit() {
    this.dialog().nativeElement.showModal();
    void this.send({op:"list"});
  }
  warn(event:BeforeUnloadEvent) {
    if (this.dirty() || this.busy()) { event.preventDefault(); event.returnValue = true; }
  }
  ask(message:string, run:()=>void) {
    const active = this.dialog().nativeElement.ownerDocument.activeElement;
    this.beforeConfirmation = active instanceof HTMLElement ? active : undefined;
    this.question.set(message);
    this.confirmAction = run;
    afterNextRender(() => this.stay()?.nativeElement.focus(),{injector:this.injector});
  }
  cancel() {
    if (this.question()) {
      this.question.set("");
      afterNextRender(() => this.beforeConfirmation?.focus(),{injector:this.injector});
    } else if (this.directory()?.nativeElement.open) {
      const directory = this.directory()!.nativeElement;
      directory.open = false;
      directory.querySelector("summary")?.focus();
    } else if (this.compare()) this.compare.set("");
    else this.exit();
  }
  confirm() { this.question.set(""); this.confirmAction(); }
  leave(run:()=>void) {
    if (this.busy()) return;
    if (this.dirty()) this.ask("discard",run);
    else run();
  }
  exit() {
    this.leave(() => {
      this.dialog().nativeElement.close();
      this.close.emit();
    });
  }
  navigate(req: PracticeRequest) { this.leave(() => void this.send(req)); }
  remove(id:string, revision:number) { this.ask("deleteAsk",() => void this.send({op:"remove",id,revision})); }
  openAt(at:number) { this.navigate({op:"open",id:this.view()!.id,at}); }
  show(tab:string) {
    if (tab==="help" && this.tab()!=="help") this.previousTab.set(this.tab());
    this.tab.set(tab);
    this.compare.set("");
    this.panel()?.nativeElement.scrollTo(0,0);
  }
  read(id:string, top=0) {
    if (!this.view()?.sheet.issued.includes(id)) return;
    const directory = this.directory()?.nativeElement;
    if (directory) directory.open = false;
    this.previousDocument.set(null);
    this.card.set(id);
    afterNextRender(() => this.reader()?.nativeElement.scrollTo(0,top),{injector:this.injector});
  }
  jump(id:string, test?:string) {
    const last = {id:this.card(),top:this.reader()?.nativeElement.scrollTop ?? 0};
    this.read(id);
    if (last.id!==id) this.previousDocument.set(last);
    afterNextRender(() => {
      const reader = this.reader()?.nativeElement;
      if (!reader) return;
      reader.focus({preventScroll:true});
      // Several tests share one original. Match the first column exactly,
      // never a mention elsewhere in a different result.
      if (test) {
        const cell = Array.from(reader.querySelectorAll("tbody td:first-child"))
          .find(c => c.textContent?.split(" · ")[0]?.trim()===test);
        cell?.scrollIntoView({block:"center"});
      }
    },{injector:this.injector});
  }
  stageTitle(stage:Delivery) { return assignment(this.lang(),stage); }
  label(id:string) { return documentTitle(this.lang(),id); }
  ref(id:string) { return documentRef(this.lang(),id); }
  testName(id:string) { return testTitle(this.lang(),id); }
  pointName(id:string) { return practicePoint(this.lang(),id,this.view()!.sheet); }
  questionName(id:string) { return practiceQuestion(this.lang(),id); }
  effect(id:string) { return practiceEffect(this.lang(),id); }
  prompt(id:string) { return enquiry(this.lang(),id); }
  needs(gaps:string[]) { return prerequisites(this.lang(),this.view()!.sheet,gaps); }
  result(id:string) { return this.t(id==="yes"?"met":id==="no"?"unmet":id); }
  pointStatus(id:string) {
    const v = this.view()!;
    const index = v.sheet.assessments.findLastIndex(a => a.point === id);
    const entry = v.sheet.assessments[index];
    if (!entry || entry.stale) return this.t("open");
    if (entry.result==="yes" && v.gaps[index]?.length) return this.t("pending");
    return this.result(entry.result);
  }
  labels(ids:string[]) { return ids.map(id => this.label(id)).join(" · "); }
  gapLabels(ids:string[]) { return ids.map(id => evidenceLabel(this.lang(),id)).join(" · "); }
  text(key:string,fallback="") { return this.drafts.get(key) ?? fallback; }
  edit(key:string,value:string) {
    if (key.startsWith("note.")) this.noteSource();
    this.drafts.set(key,value);
    this.dirty.set(true);
  }
  choice(key:string,fallback="") { return this.selection.get(key) ?? fallback; }
  choose(key:string,value:string) { this.selection.set(key,value); }
  checked(key:string,fallback=false) { return this.text(key,String(fallback)) === "true"; }
  toggle(key:string,value:boolean) { this.edit(key,String(value)); }
  noteSource() { this.choose("source",this.choice("source",this.card())); }
  clear(prefix:string) {
    for (const key of this.drafts.keys()) if (prefix === "" || key === prefix || (prefix.endsWith(".") && key.startsWith(prefix))) this.drafts.delete(key);
    this.dirty.set(!!this.drafts.size);
  }
  async send(req:PracticeRequest,prefix="") {
    if (this.busy()) return false;
    this.busy.set(true);
    this.error.set("");
    try {
      const reply = await call<PracticeReply>("POST","/api/practice",{practice:req});
      if ("error" in reply) { this.error.set(reply.error); return false; }
      const reset = req.op !== "apply" || ["advance","finish"].includes(req.action.kind);
      if (reset) {
        this.clear("");
        this.selection.clear();
        this.side.set("");
        this.compare.set("");
      } else if (prefix) this.clear(prefix);
      if ("view" in reply && !reply.view.targets.includes(this.choice("point"))) this.choose("point","deletion");
      if ("list" in reply) { this.attempts.set(reply); this.view.set(null); }
      else {
        this.view.set(reply.view);
        const stage = reply.view.sheet.stage;
        if (reset) {
          const start = stage==="X" ? "tests" : "ask";
          this.previousTab.set(start);
          this.show(start);
          this.read(stage === "X" ? "x" : stage === "K1" ? "brief" : stage);
          if (reply.view.at) this.show("sheet");
          else if (reply.view.sheet.end) this.show("next");
        }
        if (req.op === "apply" && req.action.kind === "issue") this.jump(req.action.id);
      }
      return true;
    } catch { this.error.set("unavailable"); return false; }
    finally { this.busy.set(false); }
  }
  apply(action:ExerciseAction,prefix="") {
    const v = this.view()!;
    return this.send({op:"apply",id:v.id,revision:v.revision,action},prefix);
  }
  end(action:ExerciseAction) {
    const run = () => void this.apply(action);
    if ([...this.drafts.keys()].some(k => !(action.kind === "finish" && k === "end"))) this.ask("discard",run);
    else run();
  }
  openHelp(help:"location" | "solution", id:string) {
    const at = this.view()!.at;
    return this.apply(at ? {kind:"revisit",at,help,id} : {kind:help,id});
  }
  async solution(id:string) {
    if (this.view()?.opened.includes(id) || await this.openHelp("solution",id)) this.compare.set(id);
  }
  selectAll() { for (const file of this.view()!.files) this.toggle("scope."+file,true); }
  saveScope() {
    const v = this.view()!;
    const s = v.sheet.scope;
    void this.apply({kind:"scope",scope:{root:this.checked("scope.root",s.root),supplement:this.checked("scope.f1",s.supplement),
      files:v.files.filter(k => this.checked("scope."+k,s.files.includes(k)))}}, "scope.");
  }
  savePlan() {
    const v = this.view()!;
    const c = v.sheet.classification;
    const answers:Record<string,string> = {};
    for (const q of v.questions) {
      const value = this.text("plan."+q.id,c?.answers[q.id]).trim();
      if (value) answers[q.id]=value;
    }
    void this.apply({kind:"classify",answers,basis:this.text("plan.basis",c?.basis)}, "plan.");
  }
  saveNote(subject:string,source:string,key:string) {
    const path = this.view()!.paths.find(id => id===this.text(key+"path"));
    void this.apply({kind:"note",point:this.choice("point","deletion"),subject:subject as typeof this.subjects[number],
      ...(subject==="finding" && path ? {path}:{}),source,reason:this.text(key)},key);
  }
  selectedFiles(key:string) { return this.view()!.files.filter(f => this.checked(key+"file."+f)); }
  includeAll(key:string) { for (const id of this.view()!.files) this.toggle(key+"file."+id,true); }
  rate(test:string,key:string) {
    void this.apply({kind:"rate",test,files:this.selectedFiles(key),rating:this.text(key+"rating") as Rating,reason:this.text(key+"reason")},key);
  }
  judge(point:string,key:string) {
    const sources = this.view()!.sheet.issued.filter(k => this.checked(key+k));
    void this.saveAssessment({kind:"assess",point,result:this.text(key+"result") as Assessment,reason:this.text(key+"reason"),
      sources,coverage:this.checked(key+"coverage")},key);
  }
}
