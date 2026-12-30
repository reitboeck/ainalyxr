import { basename } from "node:path";
import { effectiveKind, ProjectScope } from "./project-scope.js";
import { projectFacts } from "./project-facts.js";
import { ProjectTriage, publishPlan, readPlan } from "./project-triage.js";
import { ProjectGuidance } from "./project-guidance.js";
import { ProjectContradictions } from "./project-contradictions.js";
import { prepareFixes, readFixes, saveFixes } from "./project-fixes.js";
import { ProjectNotes } from "./project-notes.js";
import { noVisit, recordVisit } from "./project-visit.js";
export type { Visit } from "./project-visit.js";
import { ProjectComments } from "./project-comments.js";
import { ProjectFollowUps, questionAt } from "./project-followups.js";
import { checkedOverview, readOverview, saveOverview } from "./project-overview.js";
import { recordRun, type StoredRun } from "./model-results.js";
import { withProjectLock } from "./project-storage.js";
import { ProjectCheckCalls } from "./project-check-calls.js";
import { materials } from "./sharing.js";
import { accessFor, ProjectSupport } from "./project-support.js";
import { ProjectOverviewCalls } from "./project-overview-calls.js";
import { createHash } from "node:crypto";
import { assignment } from "./project-origin.js";
import { openSession } from "./project-session.js";
export { earliestRunLanguage } from "./project-session.js";
import { ProjectSettings, type SettingEdit, type Threat } from "./project-settings.js";
export type { Threat } from "./project-settings.js";
import type { UsageTotals } from "./usage.js";
import { UsageLog } from "./usage-log.js";
import {
  language, type Lang,
  fits, limitsOf, linesOf,
  parseAnswer, readChoice, readTriage,
  handover, type Handover,
  reviewOf, reviewKey, type Need, type ReviewBasis, type SupportCommand, type SupportChange,
  type EnvChoice, type Choice, type FileEntry, type Limits, type Scope,
} from "@ainalyxr/core";
import { checkedEnvironment, ProjectClassification } from "./project-classification.js";
import { createCatalogue, savePicture } from "./catalogues.js";
import { ProjectHistory } from "./project-history.js";
import { ProjectReviewContext } from "./project-review-context.js";
import { ProjectComparisons } from "./project-comparisons.js";
import { verifyProjectFiles, verifyReadingPlace, type Missing } from "./project-files.js";
import { readJournal, type WriteRequest } from "./review-store.js";
import { ProjectDispatch, confirmDispatch } from "./project-dispatch.js";
export { Held } from "./project-dispatch.js";
import { ProjectJobs, type Job } from "./project-jobs.js";
export type { Job } from "./project-jobs.js";
import type { Connectors } from "./connectors.js";
import { gitState, type GitState } from "./git.js";
import { ProjectSummary } from "./project-summary.js";
import { ProjectRuns } from "./project-runs.js";
import { S } from "./texts/index.js";

const sha = (data: Buffer | string) => createHash("sha256").update(data).digest("hex");

/** Something of the project the analysis does not have. Nothing may be missing unsaid. */
export interface Gap { readonly path: string; readonly reason: string }

/**
 * One opened project: what was read from disk, what the user allows to be sent, and what
 * earlier analyses said. The reviewed project is only read; nothing in it is executed and
 * nothing is written into it. Results go to a data folder of ainalyxr outside the project.
 */
export class Project {
  readonly jobs: Map<string, Job>;
  private readonly overviews: ProjectOverviewCalls;
  private readonly checks: ProjectCheckCalls;
  private readonly classification: ProjectClassification;
  private readonly settings: ProjectSettings;
  private readonly history: ProjectHistory;
  private readonly comparisons: ProjectComparisons;
  private readonly dispatch: ProjectDispatch;
  private readonly tasks: ProjectJobs;
  private readonly usageLog: UsageLog;
  readonly id: string;
  readonly root: string;
  private readonly git: GitState | null;
  private readonly dataDir: string;
  private readonly origin: string | null;
  private readonly catalogueDir: string;
  private readonly files: FileEntry[];
  private readonly texts: Map<string, string>;
  private readonly gaps: Missing[];
  private selection!: ProjectScope;
  private facts!: ReturnType<typeof projectFacts>;
  private triage!: ProjectTriage;
  private readonly reviewerNotes: ProjectNotes;
  private readonly readAt: string;
  private readonly standard: ProjectGuidance;
  private readonly runs: ProjectRuns;
  /** What changed in the files since the project was last opened (decision 81); `known` is false without a kept comparison. */
  private visitNow = noVisit();

  private constructor(session: Awaited<ReturnType<typeof openSession>>, private readonly connectors: Connectors) {
    const { root, dataDir, catalogueDir, files, texts, git, gaps, readAt } = session;
    this.id = basename(dataDir);
    this.root = root;
    this.dataDir = dataDir;
    this.origin = session.origin;
    this.catalogueDir = catalogueDir;
    this.files = files;
    this.texts = texts;
    this.git = git;
    this.gaps = gaps;
    this.readAt = readAt;
    this.reviewerNotes = new ProjectNotes(dataDir, files);
    this.settings = new ProjectSettings(dataDir, root, session.saved, session.former, files, texts, () => this.refreshFacts());
    this.standard = new ProjectGuidance(dataDir, () => ({
      files: this.files, texts: this.texts, state: this.state, scope: this.scope,
    }), () => this.needNow(), () => this.refreshFacts());
    this.classification = new ProjectClassification(dataDir, catalogueDir);
    this.comparisons = new ProjectComparisons(root, dataDir);
    this.runs = new ProjectRuns(dataDir);
    this.usageLog = new UsageLog(dataDir, root, async () => (await this.overviews.plannedParts()).parts.map((p) => p.name));
    this.dispatch = new ProjectDispatch(root, connectors, () => ({
      threat: this.settings.threat !== null, environment: this.envChoice !== null,
    }));
    this.tasks = new ProjectJobs(dataDir, connectors, this.dispatch, this.usageLog, this.runs, () => this.files,
      (lang, signal) => this.settings.bindLanguageLocked(lang, signal));
    this.overviews = new ProjectOverviewCalls(root, dataDir, this.dispatch, this.tasks, this.runs, this.standard, () => ({
      state: this.state, selection: this.selection, facts: this.facts, triage: this.triage, limits: this.limits(this.choice),
    }), () => this.verifyScope());
    this.checks = new ProjectCheckCalls(root, dataDir, this.dispatch, this.tasks, this.runs, {
      files: () => this.files, texts: () => this.texts, guidance: () => this.standard.files(),
      // Rebuild waiting questions from the latest GD0 draft before comparing their actual inputs.
      verifySettings: async () => { await this.standard.refresh(); await this.verifySettings(); },
      verifyFiles: () => this.verifyFiles(),
      workingReview: (stored) => this.reviewContext().working(stored), checkMaterial: (input) => this.reviewContext().checkMaterial(input),
    });
    this.history = new ProjectHistory(dataDir, {
      access: provider => accessFor(this.connectors, provider),
      workingReview: async (stored) => {
        // For writes the journal lock also protects this reading of the effective standard.
        await this.standard.refresh();
        return this.reviewContext().working(stored);
      },
      verifyFiles: () => this.verifyFiles(),
      verifySettings: () => this.verifySettings(),
      facts: (stored) => this.reviewContext().stateFacts(stored),
      pending: (entries, clean) => this.tasks.pendingReview(entries, clean),
      lookHint: (path, index) => this.comments().lookHint(path, index),
      lineExists: (path, line) => this.texts.has(path) && linesOf(this.texts.get(path)!).length >= line,
    });
    this.jobs = this.tasks.jobs;
  }

  static async open(path: string, connectors: Connectors, env: NodeJS.ProcessEnv, signal?: AbortSignal): Promise<Project> {
    const project = new Project(await openSession(path, connectors, env, signal), connectors);
    project.refreshFacts();
    await project.standard.refresh();
    return project;
  }

  private refreshFacts(): void {
    this.selection = new ProjectScope(this.files, this.texts, this.scope, this.settings.inventory, this.standard.basis());
    this.facts = projectFacts(this.selection);
    this.triage = new ProjectTriage(this.root, this.selection, this.state);
  }

  /** The state of the project as text, said in the language now set; results store it as it was said then. */
  get state(): string {
    return gitState(this.git);
  }

  get scope(): Scope {
    return this.settings.scope;
  }

  /**
   * The language the project is bound to, or null while nothing has been sent to a model. A
   * project stored before the binding existed is bound to the language of its earliest call;
   * a later call in another language does not change that, and its result stays marked.
   */
  get boundLanguage(): Lang | null {
    return this.settings.language;
  }

  async setScope(scope: Scope, edit?: SettingEdit): Promise<void> {
    const includedDirs = [...(scope.includedDirs ?? [])];
    await this.settings.save({ scope: { excludedDirs: [...scope.excludedDirs], ...(includedDirs.length ? { includedDirs } : {}), extensions: [...scope.extensions] } }, edit);
  }

  async setThreat(threat: Threat, edit?: SettingEdit): Promise<void> {
    await withProjectLock(this.dataDir, async () => {
      await this.history.guardLocked(["threat", "S12"]);
      await this.settings.saveLocked({ threat }, edit);
    });
  }

  /** The target environment as stored, or null when none is set or the stored one has no known form. */
  private get envChoice(): EnvChoice | null {
    return this.settings.environment;
  }

  /**
   * Sets what the review is held for: a simple situation, the user's own catalogue with the
   * project's position in its picture, or "not known yet". Only the user sets it; ainalyxr never
   * proposes one. It can be changed at any time: the answers of the classification that rest on
   * it are open again by themselves, and a classification laid down before no longer holds.
   * Nothing is taken that does not lie there now, so that no review is held for a catalogue
   * nobody can read.
   */
  async setEnvironment(input: unknown, edit?: SettingEdit): Promise<void> {
    const environment = await checkedEnvironment(this.catalogueDir, input);
    await withProjectLock(this.dataDir, async () => {
      await this.history.guardLocked(["environment", "S13"]);
      await this.settings.saveLocked({ environment }, edit);
    });
  }

  /**
   * What calls are made with unless the question before a call says otherwise. A stored choice
   * that is not on offer now stays and calls are refused: going on with another model, or with
   * another recipient of the source text, would be a decision nobody took.
   */
  get choice(): Choice {
    return this.settings.choice ?? { provider: "claude", model: this.connectors.targets.client.model, effort: null };
  }

  private limits(choice: Choice): Limits {
    return limitsOf(choice, this.connectors.models());
  }

  /** Checks a choice from outside; nothing given means the project's own. */
  allowed(value: unknown): Choice {
    if (value === undefined) return this.choice;
    const choice = readChoice(value, this.connectors.models());
    if (!choice) throw new Error(S().project.unknownChoice);
    return choice;
  }

  async setChoice(value: unknown, edit?: SettingEdit): Promise<void> {
    await this.settings.save({ choice: this.allowed(value) }, edit);
  }

  async usesFolder(dir: string) { return this.dataDir === dir && this.origin === await assignment(dir); }

  jobList(): Job[] {
    return this.tasks.list();
  }

  async visit(at?: Date, remember?: (time: Date) => Promise<void>) {
    this.visitNow = await recordVisit(this.dataDir, this.files, at, remember);
    return this.visitNow;
  }

  usage(): Promise<UsageTotals> {
    return this.usageLog.totals();
  }

  cancel(id: string): boolean | null {
    return this.tasks.cancel(id);
  }

  // ------------------------------------------------------------------ first look ("Sichtung")

  startTriage(choice: Choice = this.choice, release: string | null = null, token?: string): Job {
    // The language the prompt is built in; the stored result carries it.
    const lang = language();
    const material = this.triage.material(this.limits(choice));
    const { prompt, guidance, estimate, context } = material;
    const scopeEdit = this.settings.scopeEdit;
    if (token !== undefined && token !== material.token) throw new Error(S().project.planChanged);
    const released = this.dispatch.guard(["triage", prompt], guidance, estimate, choice, release, "text");
    return this.tasks.start("triage", this.root, async (send) => {
      const result = await send(prompt, choice, estimate.outputTokens, async () => {
        await this.verifyScope();
        confirmDispatch(material.token, this.triage.material(this.limits(choice)).token);
      }, ["structure", ...material.excerpts.map(f => f.kind)]);
      const run = recordRun(result, choice, released, lang, "triage");
      await withProjectLock(this.dataDir, async () => {
        // Observe edits from this window and other hosts under the same lock as publication.
        const latest = await this.settings.read();
        const deferred = latest?.scopeEdit !== scopeEdit || !!(latest && this.settings.scopeChanged(latest));
        if (latest && deferred) this.settings.use(latest);
        const read = await publishPlan(this.dataDir, material, result.text, run, deferred);
        // A later GD0 decision in another window can make the plan stale while the model is working.
        await this.standard.refresh();
        if (!deferred && context === this.triage.material(this.limits(choice)).context) await this.applyPlan(read);
      });
    });
  }

  /** The scope a plan suggests, with recognised tools that are out kept out: only the user takes them back in. */
  private async applyPlan(read: ReturnType<typeof readTriage>): Promise<boolean> {
    const scope = this.selection.proposal(read);
    if (!scope) return false;
    await this.settings.saveLocked({ scope });
    return true;
  }

  /**
   * The user's click: the scope as the stored plan says (decision 54), for a plan whose
   * scope was set before the deeper area decided, or after the scope was changed by hand.
   */
  async scopeByPlan(confirmed: string | null = null, token?: string, isOpen?: () => boolean): Promise<void> {
    await withProjectLock(this.dataDir, async () => {
      const plan = await readPlan(this.dataDir);
      if (!plan) throw new Error(S().project.noStoredPlan);
      await this.standard.refresh();
      const comparison = this.triage.compare(plan, this.triage.material(this.limits(this.choice)).context);
      if (comparison.confirmation !== confirmed || (token !== undefined && token !== comparison.token) ||
          isOpen?.() === false) throw new Error(S().project.planChanged);
      if (!(await this.applyPlan(readTriage(plan.answer)))) throw new Error(S().project.planWithoutExtensions);
    });
  }

  /** What a run is confirmed for besides model and prompt: the state, every file's hash and the scope (decision 89). */
  private runBasis(): string {
    return sha(JSON.stringify([this.state, this.files.map((f) => [f.path, f.sha256]), this.scope]));
  }

  openRun(input: unknown, token?: string): Promise<{ id: string }> {
    return this.runs.open(input, {
      allowed: (value) => this.allowed(value),
      selection: (kind) => kind === "check" ? this.checks.selection() : this.overviews.selection(kind),
      basis: () => this.runBasis(),
    }, token);
  }

  dismissRun(id: unknown): Promise<void> {
    return this.runs.dismiss(id);
  }

  startPart(name: string, choice: Choice = this.choice, release: string | null = null, runId?: unknown, token?: string) {
    return this.overviews.startPart(name, choice, release, runId, token);
  }

  startSynthesis(choice: Choice = this.choice, release: string | null = null, runId?: unknown, token?: string) {
    return this.overviews.startSynthesis(choice, release, runId, token);
  }

  async part(name: string) {
    const { parts } = await this.overviews.plannedParts();
    return this.overviews.overviewFiles().part(this.dataDir, parts, name);
  }

  // ------------------------------------------------------------------ overview in one call

  startOverview(choice: Choice = this.choice, release: string | null = null, token?: string) {
    return this.overviews.startOverview(choice, release, token);
  }

  async overview() {
    return this.overviews.overviewFiles().view(await readOverview(this.dataDir));
  }

  // ------------------------------------------------------------------ classification ("Einstufung")

  changeClassification(input: unknown): Promise<void> {
    // Classification already holds the project lock when updating the threat row.
    return this.classification.change(input, async (overview) => {
      await this.verifySettings();
      return this.reviewContext().classificationContext(overview);
    }, (threat) => this.settings.saveLocked({ threat }), (ids, fix) => this.history.guardLocked(ids, fix));
  }

  /**
   * A new catalogue of a target environment with an empty picture. Whoever creates one in the
   * frame means it: it becomes the environment of this project, with no position yet.
   */
  async createCatalogue(input: unknown, edit?: SettingEdit): Promise<string> {
    return withProjectLock(this.dataDir, async () => {
      await this.history.guardLocked(["environment", "S13"]);
      await this.settings.verifyEnvironment(edit);
      const key = await createCatalogue(this.catalogueDir, input);
      const environment = await checkedEnvironment(this.catalogueDir, { kind: "catalogue", key, position: null });
      await this.settings.saveLocked({ environment }, edit);
      return key;
    });
  }

  /** The picture of a catalogue as described in the app. An answer bound to the old file is open again by itself: its hash is another. */
  saveCataloguePicture(input: unknown): Promise<void> {
    return savePicture(this.catalogueDir, input);
  }

  // ------------------------------------------------------------------ check points ("Prüfpunkte") and closing ("Abschluss")

  private reviewContext() {
    return new ProjectReviewContext({
      root: this.root, dataDir: this.dataDir, state: this.state, git: this.git?.object ?? null, readAt: this.readAt,
      selection: this.selection, facts: this.facts, gaps: this.gaps, threat: this.settings.threat, envChoice: this.envChoice,
      choice: this.choice, limits: this.limits(this.choice), standard: this.standard, classification: this.classification, overviews: this.overviews,
    });
  }

  private async currentReview() {
    const { current, support } = await readJournal(this.dataDir);
    const context = this.reviewContext(), working = await context.working(current);
    new ProjectSupport(support, working, context.stateFacts(current), current);
    const { input } = working;
    return { current, input };
  }

  /** Recheck the read set, including files which were not readable. Never substitute today's bytes. */
  private async verifyFiles() {
    await verifyProjectFiles(this.root, this.git, this.files, this.gaps);
    await this.verifySettings();
  }

  /** A scope edited in another window must not release material selected before that edit. */
  private async verifyScope() {
    const selection = this.selection;
    const settings = await this.settings.read();
    if (settings && this.settings.scopeChanged(settings)) {
      throw new Error(S().project.stateChanged + "project.json");
    }
    await this.standard.verifySelection();
    if (selection !== this.selection) throw new Error(S().project.planChanged);
  }

  private async verifySettings() {
    const changed = (path: string) => new Error(S().project.stateChanged + path);
    await this.settings.verifyFrame();
    if (reviewKey(await this.standard.read()) !== reviewKey(this.standard.current)) throw changed("vorgabe.json");
  }

  compare(request: Record<string, unknown>) {
    return this.comparisons.compare(request, (journal, basis) => this.history.comparison(journal, basis));
  }

  compareFile(request: Record<string, unknown>) {
    return this.comparisons.compareFile(request, this.texts);
  }

  states() {
    return this.history.states();
  }

  reviewHistory(state?: string) {
    return this.history.reviewHistory(state);
  }

  saveState(value: unknown, request?: WriteRequest) {
    return this.history.saveState(value, request);
  }

  changeCycle(body: unknown, request?: WriteRequest) {
    return this.history.changeCycle(body, request);
  }

  changeReview(body: unknown, request?: WriteRequest) {
    return this.history.changeReview(body, request);
  }

  /**
   * Findings as text for the agent that wrote the code (decision 75): only on the user's click,
   * only the findings chosen, verdicts only when asked. Nothing is stored or sent; the app puts
   * the text on the clipboard.
   */
  async handover(body: unknown): Promise<Handover> {
    const input = typeof body === "object" && body !== null ? body as Record<string, unknown> : {};
    const ids = input["findings"];
    if (!Array.isArray(ids) || !ids.every((id): id is string => typeof id === "string") || typeof input["verdicts"] !== "boolean") throw new Error(S().project.unknownHandover);
    const { current, input: basis } = await this.currentReview();
    if (!basis?.classification.fixed) throw new Error(S().project.pointsNeedClassification);
    return handover(reviewOf(current, basis), [...new Set(ids)], input["verdicts"]);
  }

  startCheck(ids: unknown, choice: Choice = this.choice, release: string | null = null, groups?: unknown, runId?: unknown, token?: string) {
    return this.checks.startCheck(ids, choice, release, groups, runId, token);
  }

  challengeAsk(finding: string) {
    return this.checks.challengeAsk(finding);
  }

  startChallenge(finding: string, token: string, choice: Choice = this.choice, release: string | null = null, isOpen?: () => boolean) {
    return this.checks.startChallenge(finding, token, choice, release, isOpen);
  }

  // ------------------------------------------------------------------ the guidance split into statements (stage 2, decision 68)

  private async needNow(): Promise<Need> {
    const overview = await readOverview(this.dataDir);
    if (!overview) return "normal";
    const { classification } = await this.classification.read(overview, this.reviewContext().classificationContext(overview));
    return classification?.need === "hoch" ? "hoch" : "normal";
  }

  changeSplit(body: unknown, token?: string, isOpen?: () => boolean): Promise<void> {
    return this.standard.change(body, token, isOpen);
  }

  async startSplit(file: unknown, choice: Choice = this.choice, release: string | null = null, token?: string, isOpen?: () => boolean): Promise<Job> {
    const m = await this.standard.prepareSplit(file, token, isOpen);
    const released = this.dispatch.guard(["split", m.token, m.prompt], m.sent, m.estimate, choice, release, "text");
    const lang = language();
    return this.tasks.start("split", m.file ?? this.root, async (send) => {
      const result = await send(m.prompt, choice, m.estimate.outputTokens, async () => {
        await this.standard.prepareSplit(file, m.token);
      }, ["structure", "guidance"]);
      await m.save(result.text, recordRun(result, choice, released, lang, "split"));
    });
  }

  async startSort(choice: Choice = this.choice, release: string | null = null, token?: string, isOpen?: () => boolean): Promise<Job> {
    const m = await this.standard.prepareSort(token, isOpen);
    const released = this.dispatch.guard(["sort", m.token, m.prompt], m.sent, m.estimate, choice, release, "text");
    const lang = language();
    return this.tasks.start("sort", this.root, async (send) => {
      const result = await send(m.prompt, choice, m.estimate.outputTokens, async () => {
        await this.standard.prepareSort(m.token);
      }, ["structure", "guidance"]);
      await m.save(result.text, recordRun(result, choice, released, lang, "sort"));
    });
  }

  // ------------------------------------------------------------------ summary for the UI

  private presentation() {
    return new ProjectSummary(this.dataDir, this.standard, () => this.settings.refresh(), () => ({
      settings: this.settings.tokens(),
      reviewContext: this.reviewContext(), catalogueDir: this.catalogueDir, triage: this.triage,
      comments: this.comments(), questions: this.questions(), dispatch: this.dispatch, connectors: this.connectors,
      tasks: this.tasks, runs: this.runs, runBasis: () => this.runBasis(), visit: this.visitNow,
      usage: () => this.usage(), notes: () => this.notes(),
      contradictionStore: (hashes) => this.contradictionStore(hashes), fixSources: (hashes) => this.fixSources(hashes),
    }));
  }

  summary(selectedCycle?: string) {
    return this.presentation().summary(selectedCycle);
  }

  /** Service-internal only. No UI or host command can adopt a draft through this boundary. */
  recordSupport(change: SupportChange, request: WriteRequest) {
    return this.history.recordSupport(change, request);
  }

  adopt(command: SupportCommand, request: WriteRequest) {
    return this.history.adopt(command, request);
  }

  supportDetails(expected: ReviewBasis) {
    return this.history.details(expected);
  }

  questionOutput(expected: ReviewBasis, cycle: string | null) {
    return this.presentation().questions(expected, cycle);
  }

  report(paths: readonly string[], selectedCycle?: string) {
    return this.presentation().report(paths, selectedCycle);
  }

  // ------------------------------------------------------------------ notes of the reviewer

  notes() {
    return this.reviewerNotes.read();
  }

  changeNotes(input: unknown, version?: string, isOpen?: () => boolean) {
    return this.reviewerNotes.change(input, version, isOpen);
  }

  // ------------------------------------------------------------------ file comments and follow-up questions

  private comments() {
    return new ProjectComments(this.dataDir, {
      root: this.root, state: this.state, files: this.files, texts: this.texts,
      imports: this.facts.imports, importers: this.facts.importers, fileEffects: this.facts.fileEffects,
    });
  }

  private questions() {
    return new ProjectFollowUps(this.dataDir, {
      root: this.root, state: this.state, files: this.files, texts: this.texts,
      comments: this.comments(), currentReview: () => this.currentReview(),
    });
  }

  async readingPlace(expected: { root: string; path: string; sha256: string }, checkOnly = false) {
    await verifyReadingPlace(this.root, this.files.find(f => f.path === expected.path), expected);
    return checkOnly ? null : this.file(expected.path);
  }

  async file(path: string) {
    await this.standard.refresh();
    const entry = this.files.find((f) => f.path === path);
    if (!entry) throw new Error(S().project.unknownFile(path));
    const comments = this.comments();
    const overview = await readOverview(this.dataDir);
    const stored = await comments.read(path);
    const followUps = await this.questions().views(stored ? [stored] : [], path);
    const { guide, selected } = this.selection;
    const file = comments.file({ ...entry, kind: effectiveKind(entry, guide) }, selected.has(entry), overview, stored, followUps);
    return { ...file, fit: fits(file.estimate, this.limits(this.choice)) };
  }

  async startExplain(path: string, choice: Choice = this.choice, release: string | null = null, token?: string, isOpen?: () => boolean): Promise<Job> {
    const entry = this.files.find((f) => f.path === path);
    const text = this.texts.get(path);
    if (!entry || text === undefined) throw new Error(S().project.noTextFile(path));
    await this.standard.refresh();
    await this.verifyScope();
    if (!this.selection.selected.has(entry)) throw new Error(S().project.notInScope);
    const comments = this.comments();
    const m = await comments.prepare(entry, text);
    if ((token !== undefined && token !== m.token) || isOpen?.() === false) throw new Error(S().project.explainChanged);
    const lang = language();
    const released = this.dispatch.guard(["explain", path, m.prompt], [{ path, text }, { path: S().project.claimsSource, text: m.claims.join("\n") }],
      m.estimate, choice, release);
    return this.tasks.start("explain", path, async (send) => {
      const result = await send(m.prompt, choice, m.estimate.outputTokens, async () => {
        await this.verifyScope();
        if (!this.selection.selected.has(entry)) throw new Error(S().project.notInScope);
        confirmDispatch(m.token, (await this.comments().prepare(entry, text)).token);
      }, m.claims.length ? undefined : materials([{ entry, text }], this.selection.guide));
      await comments.store(path, entry.sha256, m.context, parseAnswer(result.text), recordRun(result, choice, released, lang, "explain"));
    });
  }

  async followUpAsk(anchorIn: unknown, questionIn: unknown) {
    const { preview } = await this.questions().prepare(questionAt(anchorIn, questionIn));
    return { ...preview, fit: fits(preview.estimate, this.limits(this.choice)) };
  }

  async startFollowUp(anchorIn: unknown, questionIn: unknown, choice: Choice = this.choice, release: string | null = null,
    token?: string, isOpen?: () => boolean): Promise<Job> {
    const question = questionAt(anchorIn, questionIn);
    const questions = this.questions();
    return this.tasks.startFollowUp(question.key, async () => {
      const m = await questions.prepare(question);
      if ((token !== undefined && token !== m.preview.token) || isOpen?.() === false) throw new Error(S().project.followUp.changed);
      const lang = language();
      const released = this.dispatch.guard(["followup", question.key, m.prompt], m.checked, m.preview.estimate, choice, release);
      return async (send) => {
        const result = await send(m.prompt, choice, m.preview.estimate.outputTokens, async () => {
          await this.verifyScope();
          confirmDispatch(m.preview.token, (await this.questions().prepare(question)).preview.token);
        });
        await questions.store(m, result.text, recordRun(result, choice, released, lang, "followup"));
      };
    });
  }

  // ------------------------------------------------------------------ contradictions and work instructions

  private contradictionStore(hashes = new Map(this.files.map((f) => [f.path, f.sha256]))) {
    // Inventory entries without readable text cannot substantiate a guidance conflict.
    const readable = new Map([...hashes].filter(([path]) => this.texts.has(path)));
    return new ProjectContradictions(this.dataDir, this.overviews.overviewFiles(), readable);
  }

  private async fixSources(hashes = new Map(this.files.map((f) => [f.path, f.sha256]))) {
    return {
      root: this.root, state: this.state, ...await this.standard.latest(), texts: this.texts, hashes,
    };
  }

  async contradictions() {
    return { items: (await this.contradictionStore().read())?.entries ?? [] };
  }

  async changeContradiction(body: unknown, token?: string, isOpen?: () => boolean) {
    return this.contradictionStore().change(body, token, isOpen);
  }

  /** The screen gets its list, marks, preview and previous result from a single evaluation. */
  async fixes() {
    const sources = await this.fixSources();
    const set = await this.contradictionStore(sources.hashes).read();
    const m = prepareFixes(set, sources);
    const { fixes } = await readFixes(this.dataDir, set, sources);
    return {
      root: this.root, items: set?.entries ?? [], overviewAt: set?.stored.run.at ?? null,
      open: m ? { ...m.preview, fit: fits(m.preview.estimate, this.limits(this.choice)) } : null,
      result: fixes,
    };
  }

  async startFix(choice: Choice = this.choice, release: string | null = null, token?: string, isOpen?: () => boolean): Promise<Job> {
    const sources = await this.fixSources();
    const set = await this.contradictionStore(sources.hashes).read();
    const m = prepareFixes(set, sources);
    if ((token !== undefined && token !== m?.preview.token) || isOpen?.() === false) throw new Error(S().project.fixesChanged);
    if (!m) throw new Error(S().project.noContradictions);
    const lang = language();
    const texts = m.sentTexts();
    const released = this.dispatch.guard(["fix", m.preview.token, m.prompt], [
      ...Array.from(texts, ([path, text]) => ({ path, text })),
      { path: S().project.fixItems, text: m.other },
    ], m.preview.estimate, choice, release);
    return this.tasks.start("fix", this.root, async (send) => {
      const result = await send(m.prompt, choice, m.preview.estimate.outputTokens, async () => {
        await this.verifyScope();
        const latest = await this.fixSources();
        const now = prepareFixes(await this.contradictionStore(latest.hashes).read(), latest);
        confirmDispatch(m.preview.token, now?.preview.token ?? "");
      });
      await saveFixes(this.dataDir, m, texts, result.text, recordRun(result, choice, released, lang, "fix"));
    });
  }

  /**
   * Takes over an answer that was produced earlier with the same answer form, so that the
   * same analysis does not consume budget twice. The usual checks run on it.
   */
  async importOverview(answer: unknown, runInfo: StoredRun): Promise<void> {
    await saveOverview(this.dataDir, checkedOverview(this.state, answer, [...this.standard.files(), ...this.overviews.code()], runInfo));
  }

  async importExplanation(path: string, answer: unknown, runInfo: StoredRun): Promise<void> {
    await this.comments().import(path, answer, runInfo);
  }
}
