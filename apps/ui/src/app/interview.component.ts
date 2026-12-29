import { planEffect } from "./names.js";
import { TestEditorComponent } from "./test-editor.component.js";
import { testCommand, type TestEdit } from "./test-evidence.js";
import { afterNextRender, inject, Injector, ChangeDetectionStrategy, Component, computed, input, output, signal, viewChild, type ElementRef } from "@angular/core";
import { call, queryReview, readReview, type MaterialKind, type Provider, type QuestionEffect, type ReviewBasis,
  type Summary, type SupportDetails, type SupportCommand, type WriteRequest } from "./api.js";
import { T } from "./i18n/index.js";
import { targetName, materialNames, confirmedValue, targetOptions, topics, workspace, type RecordOf, type Target, type Topic } from "./interview.js";

type Mode = "evidence" | "home" | "statement" | "question" | "clarification" | "confirmation" | "release" | "withdraw" | "restriction" | "lift";
const ref = (q: RecordOf<"question">) => ({ id: q.id, version: q.version });
const blank = (): { key: string; importance: string; fixed: boolean; replaces?: string } => ({ key: "", importance: "", fixed: false });

@Component({
  selector: "av-interview", imports: [TestEditorComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./interview.component.html",
  styles: `
    dialog { background:var(--panel); color:var(--ink); width:min(770px,92vw); max-height:86vh; padding:0; border:1px solid var(--line); border-radius:12px; }
    /* Reserve space for keyboard focus. Let both bars scroll away in short windows. */
    dialog { scroll-padding-block:80px; }
    dialog::backdrop { background:#0007; }
    header, footer, .actions { display:flex; flex-wrap:wrap; gap:9px; align-items:center; }
    header, footer { position:sticky; background:var(--panel); padding:14px 22px; z-index:1; }
    header { top:0; border-bottom:1px solid var(--line); } footer { bottom:0; border-top:1px solid var(--line); }
    main { padding:0 22px 18px; } h2 { font-size:17px; flex:1; margin:0; } h3 { font-size:15px; }
    p, article { line-height:1.5; overflow-wrap:anywhere; white-space:pre-wrap; }
    article { padding:12px 0; border-top:1px solid var(--line); }
    fieldset { border:none; padding:0; margin:0; min-width:0; }
    label { display:grid; gap:5px; margin:12px 0; font-weight:550; }
    select, input, textarea { font:inherit; font-weight:400; min-width:0; max-width:100%; box-sizing:border-box; }
    select, textarea { width:100%; } textarea { resize:vertical; }
    .options { max-height:175px; overflow:auto; } .options label { display:block; font-weight:400; overflow-wrap:anywhere; }
    .warn { background:var(--look); border-left:3px solid var(--look-rule); padding:9px; }
    .muted { color:var(--soft); } [role=alert] { flex-basis:100%; margin:0; }
    footer:has([role=alert]) { position:static; }
    @media (max-height:650px), (max-width:680px) {
      header, footer { position:static; }
      dialog { scroll-padding-block:8px; }
    }
    @media print { :host { display:none } }
  `,
  host: { "(window:beforeunload)": "unload($event)" },
})
export class InterviewComponent {
  readonly t = T();
  testFocus = "";
  testEdit: TestEdit | null = null;
  editTest(edit: TestEdit) {
    this.begin("evidence");
    this.testEdit = edit;
  }
  proofs() {
    return this.summary().review?.view?.points.find(p => p.id === this.link?.id)?.tests?.results.filter(r => !r.issue && r.sufficient) ?? [];
  }
  readonly x = this.t.interview;
  readonly y = this.t.support;
  readonly summary = input.required<Summary>();
  readonly saved = output<Summary>();
  readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>("panel");
  readonly data = signal<SupportDetails | null>(null);
  readonly list = computed(() => workspace(this.data()));
  readonly options = computed(() => targetOptions(this.summary()));
  readonly paths = computed(() => this.summary().files.filter(f => f.inScope));
  readonly topics = topics;
  readonly materials = Object.keys(this.x.material) as MaterialKind[];
  readonly busy = signal(false);
  readonly error = signal("");
  readonly message = signal("");
  readonly mode = signal<Mode>("home");
  readonly pending = signal<SupportCommand | null>(null);
  readonly active = signal(false);
  readonly drafts = { use: "", data: "", damage: "", owner: "" };
  links = [blank()];
  subject: Topic = "use";
  oldStatement: RecordOf<"statement"> | null = null;
  q: RecordOf<"question"> | null = null;
  rule: RecordOf<"restriction"> | null = null;
  link: QuestionEffect | null = null;
  short = "";
  fromDraft = false;
  answer = "";
  scope = "";
  material = "";
  dirty = false;
  private baseline?: ReviewBasis;
  private request?: WriteRequest;

  readonly materialNames = materialNames;
  detached(key: string) { return this.data()?.detached?.includes(key); }
  switches(key: string) {
    const row = this.summary().classification?.rows.find(r => "classification/" + r.id === key);
    return row && planEffect(row.id, row.switches);
  }
  label(t: Target) { return this.options().find(o => o.id === t.id && o.kind === t.kind)?.label ?? targetName(t.id); }
  value(t: Target) { return confirmedValue(this.summary(), t); }
  changed() { return this.dirty || !!this.pending() || Object.values(this.drafts).some(t => !!t.trim()); }
  unload(e: Event) { if (this.changed()) e.preventDefault(); }
  discard() { return !this.changed() || window.confirm(this.x.discard); }
  close() {
    if (this.busy() || !this.discard()) return;
    for (const key of topics) this.drafts[key] = "";
    this.reset();
    this.data.set(null);
    this.dialog().nativeElement.close();
    this.active.set(false);
  }
  private reset() {
    this.mode.set("home");
    this.testEdit = null;
    this.pending.set(null);
    this.dirty = this.fromDraft = false;
    this.q = this.link = this.rule = this.oldStatement = null;
    this.answer = this.scope = this.material = this.short = "";
    this.links = [blank()];
    this.error.set("");
    this.message.set("");
    this.dialog().nativeElement.scrollTop = 0;
  }
  back() {
    if (this.pending()) { this.pending.set(null); this.error.set(""); return; }
    if (!this.dirty || window.confirm(this.x.discard)) this.reset();
  }
  private readonly injector = inject(Injector);
  async open(ready: Promise<Summary | null>, target?: Target, tests = "", setting?: string) {
    if (this.active()) return;
    this.reset();
    this.testFocus = tests;
    this.active.set(true);
    this.dialog().nativeElement.showModal();
    if (target) { this.mode.set("question"); this.links[0]!.key = target.kind + "/" + target.id; }
    this.busy.set(true);
    const root = this.summary().root;
    const current = await ready;
    if (!current || current.root !== root) {
      this.busy.set(false);
      this.close();
      return;
    }
    await this.load(current);
    if (setting) afterNextRender(() => {
      const panel = this.dialog().nativeElement;
      if (!panel.open) return;
      const action = Array.from(panel.querySelectorAll<HTMLElement>("[data-setting]")).find(el => el.dataset["setting"] === setting);
      action?.focus();
      action?.scrollIntoView({ block: "center" });
    }, { injector: this.injector });
  }
  async load(s: Summary) {
    const h = s.history;
    this.busy.set(true);
    try {
      if (!h || h.error) throw new Error(h?.error || this.t.cycles.changed);
      const { project, revision, basis } = h;
      const body = { project, revision, basis };
      const d = await queryReview("/api/support/details", body);
      if (this.summary().history?.project !== project || d.project !== project || d.revision !== revision) throw new Error(this.t.cycles.changed);
      this.baseline = body;
      this.data.set(d);
      this.error.set("");
    } catch (e) { this.error.set(String(e)); }
    finally { this.busy.set(false); }
  }
  async refresh() {
    this.busy.set(true);
    this.pending.set(null);
    try {
      const current = await readReview("/api/project");
      if (!current || current.history?.project !== this.summary().history?.project) throw new Error(this.t.cycles.changed);
      this.saved.emit(current);
      await this.load(current);
    } catch (e) { this.error.set(String(e)); }
    finally { this.busy.set(false); }
  }
  begin(mode: Mode, q?: RecordOf<"question">, link?: QuestionEffect, wording?: string | null) {
    this.reset();
    this.mode.set(mode);
    this.q = q ?? null;
    this.link = link ?? null;
    this.short = wording ?? "";
    if (q && mode === "question") this.links = q.targets.map(t => ({
      ...(this.detached(t.key) ? { replaces: t.key, key: "" } : { key: t.kind + "/" + t.id }), importance: t.decisive ? "yes" : "no", fixed: true,
    }));
  }
  topic(key: Topic, mode: "statement" | "question", previous?: RecordOf<"statement">) {
    this.begin(mode);
    this.subject = key;
    this.fromDraft = !previous;
    this.oldStatement = previous ?? null;
  }
  preview(form: HTMLFormElement) {
    this.error.set("");
    const c = this.read(new FormData(form));
    if (!c || !this.baseline) { this.error.set(this.testEdit ? this.t.tests.invalid : this.x.invalid); return; }
    this.request = { ...this.baseline, operation: crypto.randomUUID() };
    this.pending.set(c);
  }
  private read(data: FormData): SupportCommand | null {
    if (this.testEdit) return testCommand(this.testEdit, data);
    const get = (k: string) => String(data.get(k) ?? "").trim();
    const many = (k: string) => data.getAll(k).map(String);
    const reason = get("reason"), text = get("text"), mode = this.mode();
    const q = this.q, link = this.link, old = this.oldStatement;
    if (mode === "statement" && text && get("origin")) return { kind: "statement", text, subject: this.subject,
      id: old?.id ?? crypto.randomUUID(), version: (old?.version ?? 0) + 1, origin: get("origin"), certainty: get("certainty") as "known" | "assumed" };
    if (mode === "question" && text && get("occasion") && get("expected") && get("expertise")) {
      const targets = this.links.flatMap(l => {
        const t = this.options().find(o => o.key === l.key);
        return t && l.importance ? [{ ...(l.replaces ? { replaces: l.replaces } : {}), id: t.id, kind: t.kind, decisive: l.importance === "yes" }] : [];
      });
      if (!targets.length || targets.length !== this.links.length || new Set(this.links.map(l => l.key)).size !== targets.length) return null;
      return { kind: "question", id: q?.id ?? crypto.randomUUID(), version: (q?.version ?? 0) + 1,
        text, occasion: get("occasion"), expertise: get("expertise"), expected: get("expected"), targets };
    }
    if (mode === "clarification" && q && link && reason) {
      const status = get("status") as "resolved" | "partial" | "downgraded";
      const choice = get("scope") as "files" | "all" | "external";
      if ((status === "partial" || choice === "external") && !get("source")) return null;
      if (choice === "files" && !many("files").length) return null;
      const proof = this.proofs().find(r => r.id === get("proof"));
      if (get("proof") && !proof) return null;
      return { kind: "clarification", ...(proof ? { proof: { id: proof.id, version: proof.version } } : {}), question: ref(q), target: link.target, reason, status, source: get("source") || null,
        scope: status === "partial" ? null : { mode: choice, files: many("files"), statements: many("statements") } };
    }
    if (mode === "confirmation" && q && link && this.value(link)) return { kind: "confirmation", question: ref(q), target: link.target };
    if (mode === "withdraw" && q) return { kind: "release", question: ref(q), wording: null };
    if (mode === "release" && q && get("wording")) return { kind: "release", question: ref(q), wording: get("wording") };
    if (mode === "lift" && this.rule && reason) return { kind: "restriction", id: this.rule.id, version: this.rule.version + 1,
      state: "lifted", reason, provider: this.rule.recipient?.provider ?? null, materials: this.rule.materials as MaterialKind[] | null };
    if (mode === "restriction" && reason) {
      const materials = get("which") === "all" ? null : many("materials") as MaterialKind[];
      if (materials?.length === 0) return null;
      return { kind: "restriction", id: crypto.randomUUID(), version: 1, state: get("state") as "unknown" | "denied",
        provider: get("provider") === "all" ? null : get("provider") as Provider, materials, reason };
    }
    return null;
  }
  async save() {
    const change = this.pending(), request = this.request;
    if (this.busy() || !change || !request) return;
    this.busy.set(true);
    try {
      const s = await call<Summary>("POST", "/api/support", { change, request });
      if (s.history?.project !== request.project || this.summary().history?.project !== request.project) throw new Error(this.t.cycles.changed);
      this.saved.emit(s);
      if (this.fromDraft && "text" in change) this.drafts[this.subject] = "";
      this.reset();
      this.message.set(this.x.done);
      await this.load(s);
    } catch (e) { this.error.set(this.x.conflict + " " + String(e)); }
    finally { this.busy.set(false); }
  }
}
