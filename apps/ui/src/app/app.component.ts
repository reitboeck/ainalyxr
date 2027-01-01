import type { EarlierProject } from "../../../../packages/core/src/origin-contract.js";
import { OriginComponent } from "./origin.component.js";
import { InlineActionDirective } from "./inline-action.directive.js";
import { pointName } from "./names.js";
import { PracticeComponent } from "./practice.component.js";
import { VerdictDrafts } from "./verdict-help.js";
import { StepHelpComponent } from "./step-help.component.js";
import { InterviewComponent } from "./interview.component.js";
import { targetName, type Target } from "./interview.js";
import { fixGroups, stillCopyable } from "./fixes.js";
import { CycleSelectComponent } from "./cycle-report.component.js";
import { matchesReportRead, sameReportBasis, reportQuery, type SelectedReport } from "./cycle-report.js";
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, viewChild, type ElementRef } from "@angular/core";
import { PlanExclusionsComponent } from "./plan-exclusions.component.js";
import { PathComponent } from "./path.component.js";
import type { MakeHandover } from "./handover.component.js";
import type { OnDestroy, OnInit } from "@angular/core";
import { AboutComponent } from "./about.component.js";
import { AgentsComponent } from "./agents.component.js";
import { LogoComponent } from "./logo.component.js";
import { IconComponent } from "./icon.component.js";
import { projectLeaf, reportReady, VERSION, windowTitle } from "./head.js";
import { stepTarget, tabEdges } from "./tabstrip.js";
import { pageAfterClose, type Page } from "./back.js";
import { call, queryReview, readReview, type ReviewWrites, type WriteRequest, partName, reloadPage, dirLabel, excludedText, ROOT_DIR, shell, tokens, type FollowUpAnchor, type FollowUpAsk, type AgentInfo, type CatalogueChange, type Choice, type ContradictionItem, type MarkChange, type ClassChange, type EnvChoice, type Estimate, type FileRow, type FileView, type Job, type Fixes, type Handover, type Overview, type Position, type ReviewChange, type SecretHit, type SplitChange, type Summary, type NoteView, type ExportPack, type ProjectList, type PromptKey, type PromptTemplate, type ReportData, type Provider, type Quota, type InputMaterial, type HeldRunView, type RunKind } from "./api.js";
import { limitLines, limitText, parseLimit } from "./run-limit.js";
import { foreignOut, toolNote, toolsHint, toolsLine, withTool, type ToolRow } from "./tools.js";
import { dirOut, withDir } from "./scope-rule.js";
import { ChoiceComponent } from "./choice.component.js";
import { choiceText, estimateNote, offered, providerLines, providerNames, recipientText, runText, scaledFor, signInText } from "./choice.js";
import { classLine, classShort, frameLacks, frameLine } from "./classification.js";
import { ClassificationComponent } from "./classification.component.js";
import { EnvironmentComponent } from "./environment.component.js";
import { FileViewComponent } from "./file-view.component.js";
import { FollowComponent } from "./follow.component.js";
import { FrameComponent, FrameFollowComponent } from "./frame.component.js";
import { gapGroups } from "./gaps.js";
import { HandbookComponent } from "./handbook.component.js";
import { HeldComponent } from "./held.component.js";
import { releaseLines, withoutHeld, type Held, type HeldGroup } from "./held.js";
import { layerNotes } from "./layers.js";
import { askLines as followUpLines } from "./followups.js";
import { badLocations, breakKey, breaksOf, endText, explainState, menuWindow, notesShown, readLayout, resized, shown, steps, toggled, type Break, type BottomWin, type Layout, type LeftWin, type RightWin, type Step } from "./layout.js";
import { MapComponent } from "./map.component.js";
import { depthProposals, nextStep, onward, type Action, type Next } from "./next.js";
import { allJobs, includeStarted, jobLabel, JobWatch, nextNotices, withMessage, type Notice } from "./notices.js";
import { MODEL_CALLS_AT_ONCE } from "./progress.js";
import { ProjectsComponent } from "./projects.component.js";
import { projectName } from "./projects.js";
import { PromptsComponent } from "./prompts.component.js";
import { NotesComponent, type SaveNote } from "./notes.component.js";
import { linesText, noteGroups, type NotePlace } from "./notes.js";
import { ReportComponent } from "./report.component.js";
import { promptOf } from "./prompts.js";
import { MarkComponent } from "./mark.component.js";
import { ReviewComponent } from "./review.component.js";
import { ClosingComponent, RuleComponent } from "./closing.component.js";
import { askEstimate, environmentQuestions, dateText, DOC_POINTS, fitOf, fittingGroups, groupAsk, groupEnds, groupsToAsk, guidanceState, reviewShort } from "./review.js";

const files = (n: number) => T().shell.ask.files(n);
import { OutlineComponent } from "./outline.component.js";
import { OverviewComponent, type Jump } from "./overview.component.js";
import { ProgressComponent } from "./progress.component.js";
import { UsageComponent } from "./usage.component.js";
import { usageCell } from "./usage.js";
import { quotaLine, quotaText, quotaTitle, quotaWarning } from "./quota.js";
import { StartComponent } from "./start.component.js";
import { StatusComponent } from "./status.component.js";
import type { Go } from "./status.js";
import { language, LANGUAGE_NAMES, LANGUAGES, T, type Lang } from "./i18n/index.js";
import { applyTheme, isMode, isScheme, MODES, SCHEMES, theme } from "./theme.js";

interface Row { path: string; name: string; depth: number; dir: boolean; open: boolean; file?: FileRow; count: number; scoped: number }
/** `lines` gets the recipient as text, so the question always names what it is about to use. */
interface Ask {
  environment?: Held["job"]["environment"];
  /** A mixed release stays open for independent calls. The service checks each one. */
  includesIndependentCalls?: boolean;
  /** `e` scales an estimate for the provider chosen in the question (section 64). */
  /** `run`: the run opened for this confirmation, when it starts several calls (decision 89). */
  title: string; lines: (to: string, choice: Choice, e: (estimate: Estimate) => Estimate) => string[]; confirm: (choice: Choice, run: string | null) => void;
  /**
   * Several calls under one confirmation (decision 89): each call's estimate, input and output, in
   * the order they go, for the model chosen in the question. With more than one the question
   * offers a limit, and confirming opens a run first. `resume` takes up a stopped run.
   */
  run?: { token: string; kind: RunKind; targets: string[]; perCall: (choice: Choice, e: (estimate: Estimate) => Estimate) => number[]; resume?: string; points?: string[] };
  /** The model is fixed, as for a stopped run taken up: no other is offered. */
  fixedChoice?: Choice;
  /** A release is for one recipient, so this question offers no other. */
  release?: boolean;
  /** The fixed prompt this question is about to send, shown on request. */
  prompt?: PromptKey;
  /** What the call needs, checked against the model chosen in the question before it is sent (section 60). */
  estimate?: Estimate;
  /** The summary of parts: what it takes is looked up per model, one call or in stages (section 62). */
  synthesis?: true;
  /** What the prompt mostly carries; the estimate is scaled for it per provider (section 64). Default: code. */
  material?: InputMaterial;
}
type Started = Job | Job[] | { held: { hits: SecretHit[]; key: string; estimate: Estimate } };

/** The frame is local. Individual EN questions are listed separately in the preview. */
const frameLines = (s: Summary) => [
  T().shell.ask.threat(T().shell.threats[s.threat === "feindliche-quelle" ? "feindliche-quelle" : "ki-fehler"]),
  T().shell.ask.heldFor(frameLine(s).env),
];
/** The allowance a provider last named; LM Studio has none. */
const quotaOf = (s: Summary, provider: Provider): Quota | null => (provider === "claude" ? s.quota.claude : provider === "codex" ? s.quota.codex ?? null : null);
/** A number of lines, written for the language of the page. */
const count = (n: number) => n.toLocaleString(T().common.locale);

/**
 * The frame: the path and the steps of the review on top, the code or the overview in the
 * middle, tool windows around it, the state below. Every model call goes through `ask`: the
 * user sees what goes along and confirms before anything is sent.
 */
@Component({
  selector: "av-root",
  providers: [{ provide: VerdictDrafts, useFactory: () => new VerdictDrafts() }],
  host: { "(window:beforeunload)": "warnDrafts($event)" },
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InlineActionDirective, PracticeComponent, StepHelpComponent, InterviewComponent, PlanExclusionsComponent, CycleSelectComponent, LogoComponent, IconComponent, OriginComponent, ProjectsComponent, PromptsComponent, NotesComponent, ReportComponent, OverviewComponent, FileViewComponent, AgentsComponent, ChoiceComponent, HeldComponent, ProgressComponent, StartComponent, StatusComponent, OutlineComponent, AboutComponent, MapComponent, ClassificationComponent, FollowComponent, EnvironmentComponent, FrameComponent, FrameFollowComponent, ReviewComponent, MarkComponent, ClosingComponent, RuleComponent, HandbookComponent, PathComponent, UsageComponent],
  templateUrl: "./app.component.html",
  styleUrl: "./app.component.css",
})
export class AppComponent implements OnInit, OnDestroy {
  /** The texts of the language set for this page; switching reloads the page. */
  readonly t = T();
  readonly partName = partName;
  readonly practice = signal(false);
  readonly lang = language();
  readonly languages = LANGUAGES.map((id) => ({ id, name: LANGUAGE_NAMES[id] }));
  readonly schemes = SCHEMES;
  readonly modes = MODES;
  readonly theme = theme;
  readonly path = signal(localStorage.getItem("ainalyxr.path") ?? "");
  readonly summary = signal<Summary | null>(null);
  readonly interview = viewChild(InterviewComponent);
  readonly drafts = inject(VerdictDrafts);
  warnDrafts(event: BeforeUnloadEvent) {
    if (this.drafts.dirty()) { event.preventDefault(); event.returnValue = true; }
  }
  readonly welcome = signal(!localStorage.getItem("ainalyxr.interviewOffered"));
  readonly settingsQuestions = computed(() => this.summary()?.support?.attention?.filter(e => e.decisive && e.kind !== "point") ?? []);
  readonly sharing = computed(() => {
    const choice = this.askChoice();
    return choice ? this.summary()?.support?.sharing?.[choice.provider] ?? [] : [];
  });
  dismissInterview() {
    this.welcome.set(false);
    localStorage.setItem("ainalyxr.interviewOffered", "1");
  }
  readonly targetName = targetName;
  openBlocker(id: string) {
    if (this.settingsQuestions().some(e => e.id === id)) this.openInterview(undefined, "", id);
    else this.openReview(id);
  }
  // Opening a question right after a local edit must use the revision returned by that edit.
  private readonly settingWrites = new Set<Promise<void>>();
  private writeSetting(work: () => Promise<void>) {
    const saving = this.guard(work);
    this.settingWrites.add(saving);
    void saving.finally(() => this.settingWrites.delete(saving));
  }
  openInterview(target?: Target, tests = "", setting?: string) {
    this.dismissInterview();
    const ready = Promise.all(this.settingWrites).then(() => this.summary());
    void this.interview()?.open(ready, target, tests, setting);
  }
  receiveReviewUpdate(s: Summary) {
    const h = this.summary()?.history;
    if (h && s.history?.project === h.project && s.history.revision >= h.revision) this.summary.set(s);
  }
  readonly overview = signal<Overview | null>(null);
  /** Work instructions for the contradictions: what a call would send, and what a model wrote. */
  readonly fixes = signal<Fixes | null>(null);
  /** The item of a layer break, for its mark. */
  breakItem(b: Break): ContradictionItem | undefined {
    const key = breakKey(b);
    return this.contraList().find((c) => c.key === key);
  }
  private fixesRequest = 0;
  readonly fixesError = signal<string | null>(null);

  /** Apply one snapshot only while it belongs to the displayed project and overview. */
  private async loadFixes(present: boolean, root = this.summary()?.root, at = this.overview()?.run.at): Promise<Fixes | null> {
    const request = ++this.fixesRequest;
    try {
      const current = present ? await call<Fixes>("GET", "/api/fixes") : null;
      if (request !== this.fixesRequest) return null;
      if (current && (current.root !== root || current.overviewAt !== at)) throw new Error(this.t.shell.bottom.fixReload);
      this.fixes.set(current);
      this.fixesError.set(null);
      return current;
    } catch (error) {
      if (request === this.fixesRequest) {
        this.fixes.set(null);
        this.fixesError.set(error instanceof Error ? error.message : String(error));
      }
      return null;
    }
  }
  /** Marks a contradiction irrelevant with a reason, or takes the mark back; goes to no model. */
  markContradiction(change: MarkChange): void {
    void this.guard(async () => {
      const root = this.summary()?.root;
      try { await call("POST", "/api/contradictions", change); }
      finally { if (root === this.summary()?.root) await this.loadFixes(true); }
    });
  }
  readonly fixRunning = computed(() => this.running().some((j) => j.kind === "fix"));
  /** A split or a classification of the guidance by a model runs; the two are asked one at a time (decision 83). */
  readonly splitRunning = computed(() => this.running().some((j) => j.kind === "split" || j.kind === "sort"));
  readonly guidanceState = guidanceState;
  /** The instruction whose text was just copied, for a moment. */
  readonly copied = signal<string | null>(null);
  readonly file = signal<FileView | null>(null);
  /** Where the viewer should go; the counter makes the same line a new request. */
  readonly jump = signal({ line: 1, n: 0 });
  readonly tab = signal<Page>("start");
  /** The last page in front other than the viewer: closing the last file leads back to it (section 66). */
  private pageBeforeFile: Page | null = null;
  private readonly keepPage = effect(() => {
    const now = this.tab();
    if (now !== "file") this.pageBeforeFile = now;
  });
  /** The check point shown on its tab; null shows the plan. */
  readonly reviewPoint = signal<string | null>(null);
  /** The files with a tab, in the order they were opened. Only one is loaded at a time. */
  readonly openPaths = signal<readonly string[]>([]);
  /** The section of the overview to scroll to. */
  readonly focus = signal<{ key: string; n: number } | null>(null);
  readonly layout = signal<Layout>(readLayout(localStorage.getItem("ainalyxr.layout")));
  private readonly work = viewChild<ElementRef<HTMLElement>>("work");
  private readonly content = viewChild<ElementRef<HTMLElement>>("content");
  readonly openDirs = signal<ReadonlySet<string>>(new Set());
  readonly notices = signal<readonly Notice[]>([]);
  /** Calls stopped because of possible secrets, until they are released or dismissed. */
  readonly held = signal<readonly Held[]>([]);
  readonly paths = computed(() => new Set((this.summary()?.files ?? []).map((f) => f.path)));
  readonly ask = signal<Ask | null>(null);
  readonly planToConfirm = signal<string | null>(null);
  /** For the call being asked about; starts with the project's choice. */
  readonly askChoice = signal<Choice | null>(null);
  readonly agents = signal<AgentInfo[] | null>(null);
  readonly searching = signal(false);
  readonly showAgents = signal(false);
  readonly loading = signal(false);
  readonly onlyScope = signal(true);
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly watch = new JobWatch();
  private polling = false;
  /** Ticks while something runs, so that the elapsed time moves, and otherwise now and then. */
  readonly now = signal(Date.now());

  /** A single part's description, shown instead of the whole when the user picks one. */
  readonly partView = signal<{ name: string; overview: Overview } | null>(null);

  readonly running = computed(() => (this.summary()?.jobs ?? []).filter((j) => j.status === "running"));
  /** The places a follow-up question is running at, by their key (decision 91). */
  readonly checking = computed(() => this.running().filter((j) => j.kind === "challenge").map((j) => j.target));
  readonly followUpRunning = computed(() => this.running().filter((j) => j.kind === "followup").map((j) => j.target));
  /** Also those of projects opened before. */
  readonly runningAll = computed(() => { const s = this.summary(); return s ? allJobs(s).filter((j) => j.status === "running") : []; });
  readonly triageRunning = computed(() => this.running().some((j) => j.kind === "triage"));
  readonly synthesisRunning = computed(() => this.running().some((j) => j.kind === "synthesis"));
  readonly runningParts = computed<ReadonlySet<string>>(() => new Set(this.running().filter((j) => j.kind === "part").map((j) => j.target)));
  /** Calls that ended since the service started, the latest first. */
  readonly ended = computed(() => { const s = this.summary(); return s ? allJobs(s).filter((j) => j.status !== "running").reverse() : []; });
  readonly stepList = computed<Step[]>(() => { const s = this.summary(); return s ? steps(s) : []; });
  /** The classification as the service has it; null until there is an overview. */
  readonly classification = computed(() => this.summary()?.classification ?? null);
  readonly classLabel = computed(() => { const c = this.classification(); return c ? classLine(c) : ""; });
  readonly classShort = computed(() => { const c = this.classification(); return c ? classShort(c) : ""; });
  /** The check points and the closing as the service has them; null view until the classification is laid down. */
  readonly review = computed(() => this.summary()?.review ?? null);
  readonly reviewView = computed(() => this.review()?.view ?? null);
  readonly reviewLabel = computed(() => { const v = this.reviewView(); return v ? reviewShort(v) : ""; });
  /** Points a question is running for, from the points of running calls. */
  readonly asking = computed<ReadonlySet<string>>(() => new Set(this.running().filter((j) => j.kind === "check").flatMap((j) => j.points ?? j.target.split(", "))));
  /** How the last call of each point and group ended, where it brought no answer (decision 90). */
  readonly groupEnds = computed(() => { const s = this.summary(); return s ? groupEnds(allJobs(s).filter((j) => (j.root ?? s.root) === s.root)) : new Map(); });
  /** The limits of the model calls are made with, to say whether a question fits. */
  readonly limits = computed(() => { const s = this.summary(); return s?.models.find((m) => m.provider === s.choice.provider && m.id === s.choice.model)?.limits ?? null; });
  /** The target environment of the frame against what was read; it exists before the overview does. */
  readonly environment = computed(() => this.summary()?.frame.environment ?? null);
  /** The strip above the work: what the review is held for. */
  readonly frameLine = computed(() => { const s = this.summary(); return s ? frameLine(s) : null; });

  /** What the map and the overview tab show: a single part, when the user picked one. */
  readonly shownOverview = computed(() => this.partView()?.overview ?? this.overview());
  /** Contradictions are counted for the whole project only; a part's stand in its own view. */
  /** The contradictions as the service gives them now, with the user's marks (decision 85). */
  readonly contraList = computed(() => this.fixes()?.items ?? []);
  /** Keys of the contradictions whose mark holds now: they do not count and drop out of every open list. */
  readonly markedKeys = computed<ReadonlySet<string>>(() => new Set(this.contraList().filter((c) => c.holds).map((c) => c.key)));
  readonly markedItems = computed(() => this.contraList().filter((c) => c.holds));
  readonly breaks = computed(() => breaksOf(this.overview(), this.markedKeys()));
  readonly broken = computed<ReadonlySet<string>>(() => new Set(this.breaks().map((b) => b.from)));
  readonly fileBreaks = computed(() => { const path = this.file()?.entry.path; return this.breaks().filter((b) => b.from === path); });
  readonly bad = computed(() => badLocations(this.overview()));
  /** Contradictions between guidance files as the overview's model names them: claims, shown as such; marked ones apart. */
  readonly guidanceConflicts = computed(() => this.contraList().filter((c) => c.kind === "vorgabe" && !c.holds));
  readonly contradictions = computed(() => this.breaks().length + (this.bad().bad > 0 ? 1 : 0) + this.guidanceConflicts().length);
  private readonly layerLines = computed(() => { const layers = this.overview()?.layers; return layers ? layerNotes(layers) : []; });
  /** Below, the result stands above the single places and everything else under them: the list must not be pushed out of sight. */
  readonly layerLead = computed(() => this.layerLines().slice(0, 1));
  readonly layerRest = computed(() => this.layerLines().slice(1));
  /** Files worth reading in depth, from the overview of the whole project and the facts read. */
  readonly proposals = computed(() => depthProposals(this.summary()?.files ?? [], this.overview(), this.environment(), this.markedKeys()));
  readonly next = computed<Next | null>(() => {
    const [s, f] = [this.summary(), this.file()];
    if (!s) return null;
    const file = f && this.tab() === "file" ? { path: f.entry.path, state: explainState(f), busy: this.fileRunning() } : null;
    return nextStep({ summary: s, proposals: this.proposals(), file, tab: this.tab(), running: this.running(), point: this.reviewPoint() });
  });
  /** Where the frame's page leads on once both of its questions are answered. */
  readonly onward = computed(() => { const n = this.next(); return n ? onward(n.step) : null; });
  readonly messageCount = computed(() => this.notices().length + this.held().length);

  readonly gaps = computed(() => gapGroups(this.summary()?.gaps ?? []));

  readonly choiceLabel = computed(() => {
    const s = this.summary();
    return s ? choiceText(s.choice, s.models) : "";
  });
  /** The agent the call being asked about would go through. */
  private readonly askAgent = computed(() => this.agents()?.find((a) => a.used && a.provider === this.askChoice()?.provider) ?? null);
  /** How to sign in, when that agent says that nobody is. */
  readonly signedOut = computed(() => (this.askAgent()?.signIn?.signedIn === false ? this.askAgent()?.signInHint ?? "" : null));
  readonly askUnavailable = computed(() => {
    const [choice, s] = [this.askChoice(), this.summary()];
    return choice !== null && s !== null && offered(choice, s.models) === null;
  });
  /**
   * The call does not fit the model chosen in the question (section 60): said before sending, with
   * the offered models it would fit, and "Senden" is refused. The service checks the same again.
   */
  readonly askTooLarge = computed<string | null>(() => {
    const [ask, choice, s] = [this.ask(), this.askChoice(), this.summary()];
    const model = choice && s ? offered(choice, s.models) : null;
    if (ask?.synthesis && model && s) {
      const all = s.plan?.synthesis.byModel ?? [];
      const plan = all.find((p) => p.provider === model.provider && p.model === model.id);
      if (!plan || plan.kind === "one" || plan.kind === "stages") return null;
      const fitting = s.models.filter((m) => all.some((p) => p.provider === m.provider && p.model === m.id && (p.kind === "one" || p.kind === "stages")))
        .map((m) => `${providerNames[m.provider]} ${m.label}`).join(", ");
      return plan.kind === "tooLarge" ? this.t.shell.dialog.partTooLarge(model.label, plan.part ?? "", fitting) : this.t.shell.dialog.noRoom(model.label, fitting);
    }
    if (!ask?.estimate || !model || !s) return null;
    // Each model is held to the estimate as its own provider counts (section 64).
    const as = (provider: Provider) => scaledFor(s, provider, ask.material)(ask.estimate!);
    const need = as(model.provider);
    const fit = fitOf(need, model.limits);
    if (fit === "fits") return null;
    const fitting = s.models.filter((m) => fitOf(as(m.provider), m.limits) === "fits").map((m) => `${providerNames[m.provider]} ${m.label}`).join(", ");
    return fit === "output_too_large"
      ? this.t.shell.dialog.outputTooLarge(model.label, tokens(need.outputTokens), tokens(model.limits.output), fitting)
      : this.t.shell.dialog.tooLarge(model.label, tokens(need.inputTokens + need.outputTokens), tokens(model.limits.context), fitting);
  });
  readonly environmentHeld = computed(() => {
    const ask = this.ask();
    return !!ask?.environment?.length && !ask.includesIndependentCalls && this.sharing().includes("environment");
  });
  readonly askLines = computed<string[]>(() => {
    const [ask, choice, s] = [this.ask(), this.askChoice(), this.summary()];
    if (!ask || !choice || !s) return [];
    const note = estimateNote(choice, s);
    const left = quotaLine(choice.provider, quotaOf(s, choice.provider), this.now());
    return [...ask.lines(recipientText(choice, s.models), choice, scaledFor(s, choice.provider, ask.material)), ...providerLines(choice), ...(note ? [note] : []), ...(left ? [left] : []), this.clientLine(), ...frameLines(s)];
  });

  /** For the provider of the project's choice; LM Studio has no allowance (Codex since section 61). */
  /** The project's consumption in the status bar, from the summary (decision 79). */
  readonly usageCell = computed(() => usageCell(this.summary()?.usage));
  readonly quotaLabel = computed(() => {
    const s = this.summary();
    return s && s.choice.provider !== "lmstudio" ? quotaText(quotaOf(s, s.choice.provider), this.now()) : "";
  });
  readonly quotaTitle = computed(() => { const s = this.summary(); return s ? quotaTitle(quotaOf(s, s.choice.provider), this.now()) : ""; });
  readonly quotaLow = computed(() => { const s = this.summary(); return !!s && quotaWarning(quotaOf(s, s.choice.provider), this.now()) !== null; });
  /** The limit as typed in the question (decision 89), and its default from the settings. */
  readonly askLimit = signal("");
  readonly runLimitDefault = signal<number | null>(null);
  readonly runLimitSaved = signal(false);
  readonly runLimitText = computed(() => limitText(this.runLimitDefault()));
  /** The run the question would start: its calls' estimates and what is said about the limit; null for one call. */
  readonly askRun = computed(() => {
    const [ask, choice, s] = [this.ask(), this.askChoice(), this.summary()];
    if (!ask?.run || !choice || !s) return null;
    const perCall = ask.run.perCall(choice, scaledFor(s, choice.provider, ask.material));
    return perCall.length < 2 ? null : { perCall, ...limitLines(this.askLimit(), perCall) };
  });
  readonly askQuotaWarning = computed(() => { const [s, c] = [this.summary(), this.askChoice()]; return s && c ? quotaWarning(quotaOf(s, c.provider), this.now()) : null; });

  /** Through which sign-in a call goes, as far as the client says so. */
  private clientLine(): string {
    const used = this.askAgent();
    if (!used) return this.t.shell.ask.agentUnknown;
    return this.t.shell.ask.agent(used.name, used.version, used.provider === "lmstudio" ? this.t.shell.ask.noSignIn : signInText(used));
  }

  readonly fileRunning = computed(() => this.running().some((j) => j.kind === "explain" && j.target === this.file()?.entry.path));

  /** The tree as flat rows: only what is visible is rendered, so large folders stay cheap. */
  readonly rows = computed<Row[]>(() => {
    const summary = this.summary();
    if (!summary) return [];
    const files = this.onlyScope() ? summary.files.filter((f) => f.inScope) : summary.files;
    const open = this.openDirs();
    const stats = new Map<string, { count: number; scoped: number }>();
    for (const f of files) {
      const parts = f.path.split("/");
      for (let i = 1; i < parts.length; i++) {
        const dir = parts.slice(0, i).join("/");
        const s = stats.get(dir) ?? { count: 0, scoped: 0 };
        stats.set(dir, { count: s.count + 1, scoped: s.scoped + (f.inScope ? 1 : 0) });
      }
    }
    const rows: Row[] = [];
    const emitted = new Set<string>();
    for (const f of files) {
      const parts = f.path.split("/");
      let visible = true;
      for (let i = 1; i < parts.length && visible; i++) {
        const dir = parts.slice(0, i).join("/");
        if (!emitted.has(dir)) {
          emitted.add(dir);
          const s = stats.get(dir) ?? { count: 0, scoped: 0 };
          rows.push({ path: dir, name: parts[i - 1] ?? "", depth: i - 1, dir: true, open: open.has(dir), ...s });
        }
        visible = open.has(dir);
      }
      if (visible) rows.push({ path: f.path, name: parts[parts.length - 1] ?? "", depth: parts.length - 1, dir: false, open: false, file: f, count: 0, scoped: 0 });
    }
    return rows;
  });

  private readonly tabBar = viewChild<ElementRef<HTMLElement>>("tabBar");

  /** Whether the tab bar hides tabs on either side; the arrows show only when it does. */
  readonly tabEdge = signal({ left: false, right: false });
  private tabObserver: ResizeObserver | null = null;

  measureTabs(): void {
    const bar = this.tabBar()?.nativeElement;
    if (!bar) return;
    const next = tabEdges(bar.scrollLeft, bar.clientWidth, bar.scrollWidth);
    const now = this.tabEdge();
    if (next.left !== now.left || next.right !== now.right) this.tabEdge.set(next);
  }

  /** One tab further, like the arrows beside the sheet tabs of a spreadsheet. */
  pageTabs(direction: "left" | "right"): void {
    const bar = this.tabBar()?.nativeElement;
    if (!bar) return;
    // The bar is positioned (CSS), so a tab's offsetLeft is measured within it.
    const spans = [...bar.children].map((c) => { const e = c as HTMLElement; return { left: e.offsetLeft, right: e.offsetLeft + e.offsetWidth }; });
    const target = stepTarget(direction, spans, bar.scrollLeft, bar.clientWidth);
    // An immediate jump, as in a spreadsheet: during a smooth scroll a quick second click would read
    // the old position and repeat the same step instead of going one tab further.
    if (target !== null) bar.scrollLeft = target;
  }

  /** A vertical wheel moves the tab bar sideways; it has no scrollbar to drag. */
  scrollTabs(event: WheelEvent): void {
    const bar = event.currentTarget as HTMLElement;
    if (bar.scrollWidth <= bar.clientWidth || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    bar.scrollLeft += event.deltaY;
    event.preventDefault();
  }

  constructor() {
    this.drafts.save = (basis, change) => {
      if (!sameReportBasis(basis, this.summary()?.history)) return Promise.resolve(false);
      return this.writeReview("/api/review", { change }, true);
    };
    // The chosen tab is scrolled into view, so a tab opened at the end of a full bar is not hidden.
    effect(() => {
      this.tab();
      this.file();
      this.openPaths();
      const bar = this.tabBar()?.nativeElement;
      if (bar) requestAnimationFrame(() => {
        bar.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
        this.measureTabs();
      });
    });
    // A note asked for in the viewer is started as soon as the column is there.
    effect(() => {
      const pending = this.pendingNote();
      const block = this.fileNotesBlock();
      if (!pending || !block) return;
      this.pendingNote.set(null);
      if (this.file()?.entry.path !== pending.path) return;
      block.start({ kind: "file", path: pending.path, lines: pending.lines }, this.t.viewer.noteStart(linesText(pending.lines)));
    });
    // The arrows follow the width of the bar: a narrower window or a wider side window can hide tabs.
    effect(() => {
      const bar = this.tabBar()?.nativeElement;
      this.tabObserver?.disconnect();
      this.tabObserver = null;
      if (!bar || typeof ResizeObserver === "undefined") return;
      this.tabObserver = new ResizeObserver(() => this.measureTabs());
      this.tabObserver.observe(bar);
    });
    // A message must not go unnoticed: the window below opens with it. Closing it is the user's.
    let seen = 0;
    effect(() => {
      const count = this.messageCount();
      if (count > seen && this.layout().bottom !== "msgs") this.setLayout({ ...this.layout(), bottom: "msgs" });
      seen = count;
    });
  }

  private setLayout(layout: Layout): void {
    this.layout.set(layout);
    localStorage.setItem("ainalyxr.layout", JSON.stringify(layout));
  }

  toggle(side: "left" | "right" | "bottom", win: LeftWin | RightWin | BottomWin): void {
    this.setLayout(toggled(this.layout(), side, win));
  }

  setBottom(win: BottomWin | null): void {
    this.setLayout({ ...this.layout(), bottom: win });
  }

  /** Dragging an edge; the size is kept. The stripes are 28 px wide each; the notes column stands left of the right window. */
  drag(event: PointerEvent, side: "left" | "right" | "bottom" | "notes"): void {
    const box = this.work()?.nativeElement.getBoundingClientRect();
    if (!box) return;
    event.preventDefault();
    const move = (e: PointerEvent) => {
      const layout = this.layout();
      const right = layout.right ? layout.rightWidth : 0;
      const value = side === "left" ? e.clientX - box.left - 28 : side === "right" ? box.right - 28 - e.clientX
        : side === "notes" ? box.right - 28 - right - e.clientX : box.bottom - e.clientY;
      this.setLayout(resized(layout, side, value, { width: box.width - 56, height: box.height }, this.notesVisible()));
    };
    const stop = () => {
      removeEventListener("pointermove", move);
      document.body.style.userSelect = "";
    };
    document.body.style.userSelect = "none";
    addEventListener("pointermove", move);
    addEventListener("pointerup", stop, { once: true });
  }

  goStep(key: Step["key"]): void {
    if ((key === "review" || key === "close") && this.reviewView()) return key === "review" ? this.openReview(null) : this.openClose();
    if ((key === "review" || key === "close") && this.classification()) return this.openClassify();
    if (key === "overview" && this.shownOverview()) return this.tab.set("overview");
    if (key === "classify" && this.classification()) return this.openClassify();
    if (key === "read") return this.showFiles();
    if (key === "frame") return this.openFrame();
    this.tab.set("start");
  }

  /** Where a line of the page "where you stand" leads (decision 81). */
  goFrom(go: Go): void {
    if (go.kind === "setting") return this.openBlocker(go.id);
    if (go.kind === "point") return this.openReview(go.id);
    if (go.kind === "step") return this.goStep(go.key);
    this.tab.set("start");
  }

  /** From the frame's page to the page of the step that is next. */
  goOn(): void {
    const to = this.onward();
    if (to) this.goStep(to.key);
  }

  private showFiles(): void {
    if (this.layout().left !== "files") this.toggle("left", "files");
  }

  /** What the bar offers. A model call is only asked for here; the question follows. */
  act(a: Action): void {
    switch (a.id) {
      case "frame": return this.openFrame();
      case "triage": return this.askTriage();
      case "overview": return this.askOverview();
      case "parts": return this.askParts(a.names ?? []);
      case "synthesis": return this.askSynthesis();
      case "explain": return this.askExplain();
      case "read": return this.readOverview();
      case "proposals": return this.tab.set("start");
      case "progress": return this.setBottom("jobs");
      case "classify": return this.openClassify();
      case "env": return this.tab.set("env");
      case "bulk": return this.changeClassification({ confirm: (a.names ?? []).map((id) => ({ id })) });
      case "fix": return this.changeClassification({ fix: true });
      case "unfix": return this.changeClassification({ fix: false });
      case "review": return this.openReview(null);
      case "setting": return this.openBlocker(a.names![0]!);
      case "close": return this.openClose();
      case "report": return this.openReport();
      case "scopePlan": return this.scopeByPlan();
      case "point": return this.openReview(a.names?.[0] ?? null);
    }
  }

  /** Sets the scope to what the plan of the triage said, with recognised tools kept out (decision 54). */
  scopeByPlan(confirmation: string | null = null): void {
    const plan = this.summary()?.plan;
    if (!plan) return;
    const required = plan.confirmation;
    this.planToConfirm.set(null);
    if (required !== null && required !== confirmation) {
      this.planToConfirm.set(required);
      return;
    }
    void this.guard(() => this.applyScope("/api/scope/plan", { confirmation, token: plan.token }));
  }

  private async applyScope(path: string, change: object): Promise<void> {
    const root = this.summary()?.root;
    const updated = await call<Summary>("POST", path, change);
    if (root !== updated.root || this.summary()?.root !== root) return;
    this.summary.set(updated);
    await this.refreshFile(updated);
  }

  /** Scope and overview changes can affect a comment in a tab that is already open. */
  private async refreshFile(summary: Summary): Promise<void> {
    const before = this.file();
    if (!before || this.summary()?.root !== summary.root) return;
    const view = await call<FileView>("GET", `/api/file?path=${encodeURIComponent(before.entry.path)}`);
    if (this.file() === before && this.summary()?.root === summary.root) this.file.set(view);
  }

  /** The window with what follows opens along, unless the user has closed the right side. */
  openClassify(): void {
    this.tab.set("classify");
    const layout = this.layout();
    if (layout.right !== "follow" && !layout.rightClosed) this.setLayout({ ...layout, right: "follow" });
  }

  /** The check points, with the state of the rule beside them, unless the user has closed the right side. */
  openReview(point: string | null): void {
    this.pickPoint(point);
    this.tab.set("review");
    const layout = this.layout();
    if (layout.right !== "follow" && !layout.rightClosed) this.setLayout({ ...layout, right: "follow" });
  }

  /** A point and the plan are different pages: the view starts at their top, not where the other was scrolled to. */
  pickPoint(point: string | null): void {
    const changed = this.reviewPoint() !== point;
    this.reviewPoint.set(point);
    if (changed) requestAnimationFrame(() => this.content()?.nativeElement.scrollTo({ top: 0 }));
  }

  openClose(): void {
    this.tab.set("close");
    const layout = this.layout();
    if (layout.right !== "follow" && !layout.rightClosed) this.setLayout({ ...layout, right: "follow" });
  }

  /** A verdict, a bulk confirmation, a finding's verdict, evidence from outside or the decision; a refusal becomes a message. */
  changeReview(change: ReviewChange): void {
    void this.writeReview("/api/review", { change });
  }

  readonly savingReview = signal(false);

  async writeReview<P extends keyof ReviewWrites>(path: P, body: ReviewWrites[P], refreshOnError = false): Promise<boolean> {
    const current = this.summary()?.history;
    if (!current || current.error || this.savingReview()) {
      this.notices.update((all) => withMessage(all, current?.error ?? this.t.status.waitForSave));
      return false;
    }
    const { project, revision, basis } = current;
    const request: WriteRequest = { project, revision, basis, operation: crypto.randomUUID() };
    this.savingReview.set(true);
    let saved = false;
    await this.guard(async () => {
      try {
        const updated = await call<Summary>("POST", path, { ...body, request });
        const shown = this.summary()?.history;
        if (shown?.project === project && updated.history?.project === project && updated.history.revision >= shown.revision) {
          this.summary.set(updated);
          saved = true;
        }
      } catch (error) {
        if (refreshOnError && this.summary()?.history?.project === project) {
          // A rejected write leaves the local text intact. Show the competing revision for reassessment.
          const fresh = await readReview("/api/project").catch(() => null);
          if (fresh) this.receiveReviewUpdate(fresh);
        }
        throw error;
      } finally { this.savingReview.set(false); }
    });
    return saved;
  }

  /**
   * Asks a model about check points; the question names what goes along. All code in scope goes
   * with the guidance, for one point as for several: a point's evidence may lie anywhere.
   */
  askCheck(asked: { ids: string[]; again?: boolean }, resume?: HeldRunView): void {
    const ids = asked.ids;
    const s = this.summary();
    const r = this.review();
    const v = r?.view;
    if (!s || !r || !v || ids.length === 0) return;
    const code = s.files.filter(f => f.inScope && f.kind !== "guidance");
    // The documentation goes along alone, in place of the code (decision 88).
    const docs = ids.every((id) => DOC_POINTS.includes(id)) ? r.docsAsk ?? null : null;
    // A project that does not fit one call is asked in groups of source files (decision 90).
    if (!docs && (r.ask.groups ?? []).length > 0) {
      this.askCheckGroups(s, ids, resume ? resume.rest : groupsToAsk(v, r.ask, ids, asked.again ?? false), resume);
      return;
    }
    const environment = environmentQuestions(v.points, ids);
    const unscaled = askEstimate(docs ?? r.ask, ids.length);
    const t = this.t.shell.ask.check;
    this.askFor(s, {
      title: t.title(ids.map(pointName)), environment,
      lines: (to, choice, e) => {
        const estimate = e(unscaled);
        const model = offered(choice, s.models);
        return [
        docs ? t.sentDocs(docs.files, count(docs.lines), to) : t.sent(files(code.length), count(code.reduce((n, f) => n + f.lines, 0)), to),
        ...(docs ? [] : this.guidanceLines(s)),
        t.asked(ids.map(pointName).join(" · ")),
        t.consumption(tokens(estimate.inputTokens), tokens(estimate.outputTokens)),
        ...(fitOf(estimate, model?.limits ?? null) === "fits" ? [] : [t.tooLong]),
        t.whole,
        ];
      },
      confirm: this.send("/api/check", { token: s.dispatch.check, points: ids }, { kind: "check", target: ids.join(", "), environment }),
      prompt: "check",
    });
  }

  /**
   * Asks check points in groups of source files (decision 90): one call per group under one
   * confirmation, as one run with its limit. The question names the groups, the calls, what each
   * carries and the consumption together, and the groups it leaves out and why.
   */
  private askCheckGroups(s: Summary, ids: string[], names: string[], resume?: HeldRunView): void {
    const r = s.review;
    if (!r) return;
    const environment = environmentQuestions(r.view?.points ?? [], ids);
    const all = r.ask.groups ?? [];
    const chosen = fittingGroups(r.ask).filter((g) => names.includes(g.name));
    if (chosen.length === 0) return;
    const unfit = all.filter((g) => !g.fits).map((g) => g.name);
    const answered = fittingGroups(r.ask).filter((g) => !names.includes(g.name)).map((g) => g.name);
    const per = chosen.map((g) => groupAsk(r.ask, g, ids.length));
    const t = this.t.shell.ask.check;
    const largest = per.reduce((a, b) => (b.inputTokens > a.inputTokens ? b : a));
    this.askFor(s, {
      title: resume ? this.t.runs.resumeTitle : t.title(ids.map(pointName)), environment,
      lines: (to, _choice, e) => {
        const scaled = per.map(e);
        return [
          t.sentGroups(chosen.length, files(chosen.reduce((n, g) => n + g.files.length, 0)), count(chosen.reduce((n, g) => n + g.lines, 0)), to),
          ...this.guidanceLines(s),
          t.groups(chosen.map((g) => `${g.name} (${files(g.files.length)})`).join(", ")),
          t.asked(ids.map(pointName).join(" · ")),
          t.consumptionGroups(chosen.length, tokens(scaled.reduce((n, x) => n + x.inputTokens, 0)), tokens(scaled.reduce((n, x) => n + x.outputTokens, 0))),
          ...(unfit.length ? [t.unfit(unfit.join(", "))] : []),
          ...(answered.length && !resume ? [t.answered(answered.join(", "))] : []),
          // The service's queue (section 56).
          ...(chosen.length > MODEL_CALLS_AT_ONCE ? [this.t.shell.ask.parts.queued(chosen.length, MODEL_CALLS_AT_ONCE)] : []),
          ...(resume ? [this.t.runs.resumeNote] : []),
          t.wholeGroups,
        ];
      },
      confirm: (choice, run) => this.send("/api/check", { token: s.dispatch.check, points: ids, groups: chosen.map((g) => g.name), ...(run ? { run } : {}) }, { kind: "check", target: ids.join(", "), environment })(choice),
      run: {
        token: s.dispatch.check, kind: "check", targets: chosen.map((g) => g.name), points: ids, ...(resume ? { resume: resume.id } : {}),
        perCall: (_choice, e) => per.map((x) => { const y = e(x); return y.inputTokens + y.outputTokens; }),
      },
      ...(resume ? { fixedChoice: resume.choice } : {}),
      // Each group is a call of its own: the largest one has to fit.
      estimate: largest,
      prompt: "check",
    });
  }

  /** The frame's page, with what follows from the environment beside it, unless the user has closed the right side. */
  openFrame(): void {
    this.tab.set("frame");
    const layout = this.layout();
    if (layout.right !== "follow" && !layout.rightClosed) this.setLayout({ ...layout, right: "follow" });
  }

  /** The environment the review is held for. The service takes only what lies there now. */
  setEnvironment(environment: EnvChoice): void {
    this.writeSetting(async () => this.summary.set(await call<Summary>("POST", "/api/environment", { environment, token: this.summary()?.settingTokens.environment })));
  }

  /** From the picture: where the project stands in the chosen catalogue's environment. It belongs to the choice. */
  placeProject(position: Position | null): void {
    const choice = this.summary()?.frame.choice;
    if (choice?.kind === "catalogue") this.setEnvironment({ kind: "catalogue", key: choice.key, position });
  }

  /** Every change goes to the service; what is shown afterwards is its answer, a refusal a message. */
  changeClassification(change: ClassChange): void {
    this.writeSetting(async () => this.summary.set(await call<Summary>("POST", "/api/classification", change)));
  }

  /** The catalogues are read anew with every summary; this asks for one without changing anything. */
  reloadSummary(): void {
    void this.guard(async () => this.summary.set(await readReview("/api/project")));
  }

  /** A described picture goes into its catalogue file; the service reads it as strictly as a file and refuses it whole. */
  changeCatalogue(change: CatalogueChange): void {
    this.writeSetting(async () => this.summary.set(await call<Summary>("POST", "/api/catalogue", { ...change, token: this.summary()?.settingTokens.environment })));
  }

  /**
   * "Anlegen und wählen": the service creates the file and makes it this project's environment.
   * Its page is opened, so that describing starts where the user is. Nothing is confirmed by this.
   */
  createCatalogue(input: { name: string; owner: string; about: string }): void {
    this.writeSetting(async () => {
      this.summary.set(await call<Summary>("POST", "/api/catalogue", { create: input, token: this.summary()?.settingTokens.environment }));
      if (this.environment()) this.tab.set("env");
    });
  }

  goSection(key: string): void {
    this.tab.set("overview");
    this.focus.set({ key, n: (this.focus()?.n ?? 0) + 1 });
  }

  readOverview(): void {
    this.partView.set(null);
    if (this.overview()) this.tab.set("overview");
  }

  /** Within the file that is open: nothing is loaded again. */
  reveal(line: number): void {
    this.tab.set("file");
    this.jump.set({ line, n: this.jump().n + 1 });
  }

  closeFile(path: string): void {
    const rest = this.openPaths().filter((p) => p !== path);
    const at = this.openPaths().indexOf(path);
    this.openPaths.set(rest);
    if (this.file()?.entry.path !== path) return;
    const next = rest[Math.min(at, rest.length - 1)];
    if (next !== undefined) return this.show({ path: next, line: 1 });
    this.file.set(null);
    if (this.tab() !== "file") return;
    this.tab.set(pageAfterClose(this.pageBeforeFile, {
      overview: !!this.shownOverview(), classification: !!this.classification(), environment: !!this.environment(), review: !!this.reviewView(),
    }));
  }

  leaf(path: string): string {
    return path.slice(path.lastIndexOf("/") + 1);
  }
  jobLabel = jobLabel;
  endText = endText;

  ngOnInit(): void {
    void call<{ chosen?: Lang; runLimit?: number | null }>("GET", "/api/settings").then((settings) => {
      this.chosenLang.set(settings.chosen ?? null);
      this.runLimitDefault.set(settings.runLimit ?? null);
    }, () => undefined);
    void this.guard(async () => {
      const summary = await readReview("/api/project");
      if (summary) await this.take(summary);
      else await this.loadProjects();
    });
    shell?.onMenu?.((item) => {
      if (this.practice()) return;
      if (item === "projects") this.openProjects();
      if (item === "settings") this.openSettings();
      if (item === "handbook") this.openHandbook();
      if (item === "about") this.showAbout.set(true);
      // "win:<side>:<window>" from the View menu: show that window, never toggle it away.
      const win = menuWindow(item);
      if (win) this.setLayout(shown(this.layout(), win.side, win.win));
    });
    this.timer = setInterval(() => void this.poll(), 1000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.tabObserver?.disconnect();
  }

  private async guard(work: () => Promise<void>): Promise<void> {
    try {
      await work();
    } catch (error) {
      this.notices.update((all) => withMessage(all, error instanceof Error ? error.message : String(error)));
    }
  }

  private async take(summary: Summary): Promise<void> {
    if (!this.agents() && !this.searching()) void this.loadAgents(false);
    // A project bound to another language is shown in it: the page is loaded anew in that language.
    if (summary.lang.shown !== this.lang) {
      reloadPage();
      return;
    }
    // Expose navigation only with the initial view. A click while the overview
    // and fixes load would otherwise be undone by the late switch to status.
    const overview = summary.overview.present ? await call<Overview>("GET", "/api/overview") : null;
    await this.loadFixes(summary.overview.present, summary.root, overview?.run.at);
    this.summary.set(summary);
    this.path.set(summary.root);
    localStorage.setItem("ainalyxr.path", summary.root);
    this.watch.begin(allJobs(summary));
    const issue = this.fixesError();
    this.notices.set(issue ? withMessage([], issue) : []);
    this.held.set([]);
    this.focusedPath.set("");
    this.openDirs.set(new Set(summary.dirs.filter((d) => !dirOut(d.dir, summary.scope) && d.files <= 60).map((d) => d.dir)));
    this.overview.set(overview);
    this.partView.set(null);
    this.file.set(null);
    this.openPaths.set([]);
    this.reviewPoint.set(null);
    // An open frame comes first: without it nothing can be asked. Otherwise the page that says
    // where the review stands, what changed since the last opening and what is lacking (decision 81).
    this.tab.set(frameLacks(summary).length > 0 ? "frame" : "status");
  }

  /** Only the desktop shell can show the system's folder dialog. */
  readonly canPick = shell !== null;

  pickProject(): void {
    void this.guard(async () => {
      const path = await shell?.pickDirectory();
      if (!path) return;
      this.path.set(path);
      this.openProject();
    });
  }

  closeNotice(notice: Notice): void {
    this.notices.update((all) => all.filter((n) => n !== notice));
  }

  // ------------------------------------------------------------------ projects kept by ainalyxr

  readonly projectList = signal<ProjectList | null>(null);
  readonly showProjects = signal(false);
  readonly projectsBusy = signal(false);
  /** What the last export or deletion did, said beside the list. */
  readonly projectsNote = signal<string | null>(null);

  private async loadProjects(): Promise<void> {
    this.projectList.set(await call<ProjectList>("GET", "/api/projects"));
  }

  openProjects(): void {
    this.projectsNote.set(null);
    this.showProjects.set(true);
    void this.guard(() => this.loadProjects());
  }

  // ------------------------------------------------------------------ the fixed prompts

  readonly promptList = signal<PromptTemplate[] | null>(null);
  /** Which prompt the dialog shows; null when it is closed. */
  readonly promptShown = signal<PromptKey | null>(null);

  openPrompts(key: PromptKey = "triage"): void {
    this.promptShown.set(key);
    if (this.promptList() === null) void this.guard(async () => this.promptList.set(await call<PromptTemplate[]>("GET", "/api/prompts")));
  }

  // ------------------------------------------------------------------ notes of the reviewer

  readonly showNotes = signal(false);
  readonly notes = computed(() => this.summary()?.notes.list ?? []);

  // The notes column beside the file in front (decision 51).
  readonly fileNotePlace = computed<NotePlace | null>(() => {
    const f = this.file();
    return this.tab() === "file" && f ? { kind: "file", path: f.entry.path } : null;
  });
  private readonly fileHasNotes = computed(() => {
    const place = this.fileNotePlace();
    return place?.kind === "file" && this.notes().some((n) => n.anchor.kind === "file" && n.anchor.path === place.path);
  });
  readonly notesVisible = computed(() => notesShown(this.layout(), this.fileNotePlace() !== null, this.fileHasNotes()));
  /** A new note at lines asked for while the column was not drawn yet; started once it is. */
  private readonly pendingNote = signal<{ path: string; lines: [number, number] } | null>(null);
  private readonly fileNotesBlock = viewChild<NotesComponent>("fileNotes");

  /** The button at the right edge and the column's ×: open or close it; the choice stays. */
  toggleNotes(): void {
    this.setLayout({ ...this.layout(), notes: !this.notesVisible() });
  }
  private openNotes(): void {
    if (!this.notesVisible()) this.setLayout({ ...this.layout(), notes: true });
  }
  /** "Note on line …" in the viewer: the note is written in the column, which opens for it. */
  startNote(lines: [number, number]): void {
    const f = this.file();
    if (!f) return;
    this.openNotes();
    this.pendingNote.set({ path: f.entry.path, lines });
  }
  /** A note's lines were clicked in the column: the viewer goes there. */
  goLine(line: number): void {
    this.jump.set({ line, n: this.jump().n + 1 });
  }
  readonly notesError = computed(() => this.summary()?.notes.error ?? null);
  readonly noteGroups = computed(() => noteGroups(this.notes()));
  /** The classification's questions by id, so that a note names the question it stands at. */
  readonly classTitles = computed<Readonly<Record<string, string>>>(() => Object.fromEntries([
    ...(this.classification()?.rows ?? []).map((r) => [r.id, r.title]),
    ...(this.reviewView()?.points ?? []).map((p) => [p.id, p.question]),
  ]));

  /** Findings as text for the agent (decision 75): only built, nothing stored or sent; a refusal becomes a message. */
  readonly makeHandover: MakeHandover = async (findings, verdicts) => {
    try {
      return await call<Handover>("POST", "/api/handover", { findings, verdicts });
    } catch (error) {
      this.notices.update((all) => withMessage(all, error instanceof Error ? error.message : String(error)));
      return null;
    }
  };

  /** Each change goes to the service; a refusal becomes a message, and the text being typed stays. */
  readonly saveNote: SaveNote = async (change) => {
    try {
      const project = this.summary()?.history?.project;
      const updated = await call<Summary>("POST", "/api/notes", { ...change, project });
      if (project === this.summary()?.history?.project) this.summary.set(updated);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  };

  notePlace(n: NoteView): NotePlace {
    return n.anchor.kind === "file" ? { kind: "file", path: n.anchor.path } : n.anchor;
  }

  /** Goes to where a note stands. */
  goNote(n: NoteView): void {
    this.showNotes.set(false);
    const a = n.anchor;
    if (a.kind === "file") this.show({ path: a.path, line: n.now === "gleich" ? a.lines?.[0] ?? 1 : 1 });
    else if (a.kind === "overview") this.goSection(a.key);
    else if (a.kind === "classification") this.openClassify();
    else if (a.kind === "point") this.openReview(a.id);
  }

  // ------------------------------------------------------------------ report

  readonly showReport = signal(false);
  private reportEpoch = 0;
  private choiceRequest = 0;
  readonly selectingCycle = signal(false);
  readonly selectedReport = signal<SelectedReport | null>(null);
  readonly presented = computed(() => {
    const s = this.summary(), chosen = this.selectedReport();
    if (!s?.history || !chosen || s.cycleReport?.cycle.id === chosen.report.cycle.id) return s;
    return sameReportBasis(s.history, chosen) ? { ...s, cycleReport: chosen.report } : s;
  });

  selectCycle(id: string): void {
    const h = this.summary()?.history;
    if (!h || h.error) return;
    const ticket = ++this.choiceRequest;
    this.selectingCycle.set(true);
    void this.guard(async () => {
      try {
        const response = await readReview("/api/cycles", reportQuery(h, id));
        if (ticket !== this.choiceRequest) return;
        if (response.report?.cycle.id !== id || !sameReportBasis(h, this.summary()?.history) ||
            !matchesReportRead(h, response, response.refreshed?.rebuiltFrom) ||
            (response.refreshed && !sameReportBasis(response, response.refreshed.history))) {
          throw new Error(this.t.cycles.changed);
        }
        this.reportNote.set(null);
        if (response.refreshed) this.summary.set(response.refreshed);
        const { project, revision, basis, report } = response;
        this.selectedReport.set({ project, revision, basis, report });
      } catch (e) {
        if (ticket === this.choiceRequest) {
          this.reportNote.set(this.t.cycles.changed);
          throw e;
        }
      } finally {
        if (ticket === this.choiceRequest) this.selectingCycle.set(false);
      }
    });
  }

  /** Files whose comments go into the report; the user picks them in the dialog. */
  readonly reportFiles = signal<ReadonlySet<string>>(new Set());
  /** The report as it is rendered for printing; null outside of that. */
  readonly report = signal<ReportData | null>(null);
  readonly reportBusy = signal(false);
  readonly reportNote = signal<string | null>(null);
  readonly commented = computed(() => (this.summary()?.files ?? []).filter((f) => f.explained !== null));
  readonly canSavePdf = shell?.savePdf !== undefined;
  /** The desktop app's menu holds "Settings …"; without it (the browser) the top bar has a button. */
  readonly hasMenu = shell?.onMenu !== undefined;
  readonly showSettings = signal(false);
  openSettings() {
    this.showSettings.set(true);
    if (!this.agents() && !this.searching()) void this.loadAgents(false);
  }
  readonly showHandbook = signal(false);
  private readonly book = viewChild.required<ElementRef<HTMLDialogElement>>("book");
  openHandbook(): void {
    this.showHandbook.set(true);
    requestAnimationFrame(() => { if (this.showHandbook()) this.book().nativeElement.showModal(); });
  }
  closeBackdrop(event: MouseEvent): void {
    const dialog = this.book().nativeElement;
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  }
  private readonly reviewPage = viewChild(ReviewComponent);
  fromHandbook(id: string | null): void {
    this.book().nativeElement.close();
    if (id) {
      this.openReview(id);
      requestAnimationFrame(() => this.reviewPage()?.applyTopic(id));
    } else this.openClassify();
  }
  readonly showAbout = signal(false);
  readonly version = VERSION;
  readonly projectLeaf = projectLeaf;
  readonly reportReady = reportReady;
  /** The window (and tab) title names the open project; the desktop window takes it from the page. */
  private readonly titled = effect(() => { document.title = windowTitle(this.summary()?.root ?? null); });
  readonly aiLabel = computed(() => this.t.shell.status.ai(this.summary() ? this.choiceLabel() : this.t.shell.status.agents));
  readonly commentedPaths = computed(() => this.commented().map((f) => f.path));

  openReport(): void {
    this.reportEpoch++;
    this.reportNote.set(null);
    // Every comment there is goes along unless the user takes it out.
    this.reportFiles.set(new Set(this.commentedPaths()));
    this.showReport.set(true);
  }

  pickAllReportFiles(on: boolean): void {
    this.reportFiles.set(new Set(on ? this.commentedPaths() : []));
  }

  pickReportFile(path: string, on: boolean): void {
    this.reportFiles.update((all) => {
      const next = new Set(all);
      if (on) next.add(path); else next.delete(path);
      return next;
    });
  }

  /**
   * Reads the report's data, renders it for paper and prints it: the desktop app writes a PDF
   * where the user says, a browser opens its print dialog, where "save as PDF" is one choice.
   */
  makeReport(): void {
    const source = this.presented(), h = source?.history;
    if (!h || this.reportBusy() || this.selectingCycle()) return;
    const cycle = source.cycleReport?.cycle.id;
    const generation = this.reportEpoch, files = this.reportFiles();
    const current = () => generation === this.reportEpoch && files === this.reportFiles() && this.showReport() &&
      sameReportBasis(h, this.summary()?.history) && this.presented()?.cycleReport?.cycle.id === cycle;
    void this.guard(async () => {
      this.reportBusy.set(true);
      this.reportNote.set(null);
      try {
        const query = reportQuery(h, cycle);
        for (const path of files) query.append("file", path);
        const data = await readReview("/api/report", query);
        if (!current() || !data.printCheck || !sameReportBasis(h, data.summary.history) ||
            (cycle !== undefined && data.summary.cycleReport?.cycle.id !== cycle)) {
          if (generation === this.reportEpoch) this.reportNote.set(this.t.cycles.changed);
          return;
        }
        this.report.set(data);
        // Layout alone does not guarantee that the image on the hidden cover is ready.
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const logo = document.querySelector<HTMLImageElement>(".print-host av-logo img");
        // If decoding fails, keep the report printable with the image's alternative text.
        await logo?.decode().catch(() => undefined);
        if (!current()) {
          if (generation === this.reportEpoch) this.reportNote.set(this.t.cycles.changed);
          return;
        }
        document.body.classList.add("printing-report");
        try {
          if (shell?.savePdf) {
            const answer = await shell.savePdf(data.printCheck);
            if (!answer.ok) throw new Error(answer.error);
            this.reportNote.set(answer.data === null ? this.t.shell.done.notSaved : this.t.shell.done.savedAt(answer.data.path));
          } else {
            await queryReview("/api/report/check", data.printCheck);
            if (!current()) { this.reportNote.set(this.t.cycles.changed); return; }
            window.print();
            this.reportNote.set(this.t.shell.done.printDialog);
          }
        } finally {
          document.body.classList.remove("printing-report");
        }
      } catch (error) {
        if (generation === this.reportEpoch) this.reportNote.set(error instanceof Error ? error.message : this.t.cycles.changed);
      } finally {
        this.report.set(null);
        this.reportBusy.set(false);
      }
    });
  }

  openStored(root: string): void {
    this.showProjects.set(false);
    this.path.set(root);
    this.openProject();
  }

  /** The desktop asks where to save and writes the file; a browser downloads it. */
  exportProject(id: string): void {
    const p = this.projectList()?.projects.find((x) => x.id === id);
    void this.guard(async () => {
      this.projectsBusy.set(true);
      try {
        if (shell?.saveExport) {
          const answer = await shell.saveExport(id);
          if (!answer.ok) throw new Error(answer.error);
          this.projectsNote.set(answer.data === null ? this.t.shell.done.exportCancelled : this.t.shell.done.exported(answer.data.path, files(answer.data.files)));
          return;
        }
        const pack = await call<ExportPack>("GET", `/api/export?id=${encodeURIComponent(id)}`);
        const bytes = Uint8Array.from(atob(pack.data), (c) => c.charCodeAt(0));
        await call("POST", "/api/export/check", { id, token: pack.token });
        const url = URL.createObjectURL(new Blob([bytes], { type: "application/zip" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = pack.name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        this.projectsNote.set(this.t.shell.done.downloaded(pack.name, p ? projectName(p) : id, files(pack.files)));
      } finally {
        this.projectsBusy.set(false);
      }
    });
  }

  deleteProject(id: string): void {
    if ((id === this.projectList()?.current || id === this.summary()?.history?.project) && !this.drafts.mayLeave()) return;
    void this.guard(async () => {
      this.projectsBusy.set(true);
      try {
        const done = await call<{ deleted: { root: string | null }; closed: boolean; lang: Lang }>("POST", "/api/delete", { id });
        if (done.closed) this.drafts.clear();
        if (done.closed && done.lang !== this.lang) {
          reloadPage();
          return;
        }
        if (done.closed) this.clearView();
        this.projectsNote.set(this.t.shell.done.deleted(done.deleted.root ?? id, done.closed));
        await this.loadProjects();
      } finally {
        this.projectsBusy.set(false);
      }
    });
  }

  /** The path being read while the view is empty; null when nothing is being opened. */
  readonly reading = signal<string | null>(null);

  /**
   * What was shown leaves the view before the new directory is read, so that nothing of the
   * previous project stands next to the new one or is taken for it. The service keeps the
   * previous project open until the new one is read (decision 19): if opening fails
   * or is cancelled, the view comes back as it was, and what changed meanwhile is asked for.
   */
  readonly earlier = signal<EarlierProject | null>(null);
  private checkingOrigin = false;

  finishOrigin(root: string | null) {
    this.earlier.set(null);
    if (root) this.openStored(root);
    void this.guard(() => this.loadProjects());
  }

  openProject(): void {
    if (this.checkingOrigin || this.loading() || this.earlier() || this.interview()?.active()) return;
    const path = this.path();
    this.checkingOrigin = true;
    void this.guard(async () => {
      try {
        const earlier = await call<EarlierProject | null>("POST", "/api/origin", { action: "check", path });
        if (this.path() !== path) return;
        if (earlier) this.earlier.set(earlier);
        else this.openCheckedProject();
      } finally { this.checkingOrigin = false; }
    });
  }

  private openCheckedProject(): void {
    if (this.interview()?.active() || !this.drafts.mayLeave()) return;
    const path = this.path();
    const before = this.summary() ? this.shown() : null;
    this.clearView();
    this.reading.set(path);
    void this.guard(async () => {
      this.loading.set(true);
      try {
        localStorage.setItem("ainalyxr.path", path);
        const opened = await call<Summary>("POST", "/api/open", { path });
        this.drafts.clear();
        await this.take(opened);
      } catch (error) {
        if (before) await this.restore(before, path);
        throw error;
      } finally {
        this.loading.set(false);
        this.reading.set(null);
      }
    });
  }

  private shown() {
    return {
      summary: this.summary(), overview: this.overview(), fixes: this.fixes(), fixesError: this.fixesError(), file: this.file(), openPaths: this.openPaths(), partView: this.partView(),
      tab: this.tab(), held: this.held(), notices: this.notices(), openDirs: this.openDirs(),
    };
  }

  private clearView(): void {
    this.reportEpoch++;
    this.choiceRequest++;
    this.selectingCycle.set(false);
    this.selectedReport.set(null);
    this.showReport.set(false);
    this.report.set(null);
    this.reportFiles.set(new Set());
    this.projectsNote.set(null);
    this.summary.set(null);
    this.overview.set(null);
    this.fixesRequest++;
    this.fixesError.set(null);
    this.fixes.set(null);
    this.file.set(null);
    this.openPaths.set([]);
    this.partView.set(null);
    this.held.set([]);
    this.notices.set([]);
    this.ask.set(null);
    this.planToConfirm.set(null);
    this.tab.set("start");
  }

  private async restore(before: ReturnType<AppComponent["shown"]>, typed: string): Promise<void> {
    this.summary.set(before.summary);
    this.overview.set(before.overview);
    this.fixesRequest++;
    this.fixesError.set(before.fixesError);
    this.fixes.set(before.fixes);
    this.file.set(before.file);
    this.openPaths.set(before.openPaths);
    this.partView.set(before.partView);
    this.tab.set(before.tab);
    this.held.set(before.held);
    this.notices.set(before.notices);
    this.openDirs.set(before.openDirs);
    // The path the user typed stays, so that it can be corrected.
    this.path.set(typed);
    try {
      const now = await readReview("/api/project");
      if (now && this.summary() === before.summary && now.root === before.summary?.root) this.summary.set(now);
    } catch {
      // The view as it was stays; the failure of opening is reported by the caller.
    }
  }

  /** While something runs, the service is asked for its state; a finished job reloads what it produced. */
  private async poll(): Promise<void> {
    if (this.practice()) return;
    const shown = this.summary();
    const pending = shown !== null && this.watch.pending(allJobs(shown));
    if (pending || Date.now() - this.now() >= 30_000) this.now.set(Date.now());
    if (!pending) return;
    if (this.polling) return;
    this.polling = true;
    try {
      await this.guard(() => this.look());
    } finally {
      this.polling = false;
    }
  }

  private async look(): Promise<void> {
    const before = this.summary();
    const state = await readReview("/api/jobs");
    // An answer that comes late must not replace what is newer: another project, a new call.
    if (!state || !before || this.summary() !== before || state.root !== before.root) return;
    if (!this.watch.ended(allJobs(state))) return this.summary.set({ ...before, jobs: state.jobs, elsewhere: state.elsewhere });
    const summary = await readReview("/api/project");
    if (!summary || this.summary() !== before || summary.root !== before.root) return;
    const finished = this.watch.observe(allJobs(summary));
    this.notices.update((all) => nextNotices(all, finished));
    this.summary.set(summary);
    for (const job of finished) {
      // The same directory opened anew counts as elsewhere, but its results are these.
      // An answer about check points is part of the summary just read.
      if (job.status !== "done" || job.kind === "check" || job.kind === "challenge" || (job.root ?? summary.root) !== summary.root) continue;
      if (job.kind === "overview" || job.kind === "synthesis" || job.kind === "triage") await this.refreshFile(summary);
      if (job.kind === "explain" || job.kind === "followup") {
        // The tab the user is on stays; only what the open file shows is renewed.
        // A follow-up at a finding is part of the summary just read; one at a comment renews the open file.
        const path = job.kind === "explain" ? job.target : this.file()?.entry.path;
        if (path !== undefined && this.file()?.entry.path === path && (job.kind === "explain" || job.target.startsWith("kommentar|"))) {
          const view = await call<FileView>("GET", `/api/file?path=${encodeURIComponent(path)}`);
          if (this.file()?.entry.path === path) this.file.set(view);
        }
      } else if (summary.overview.present) {
        this.overview.set(await call<Overview>("GET", "/api/overview"));
        // A new overview makes earlier instructions stale; new ones belong to this overview.
        await this.loadFixes(true);
        // Whoever waited on the start page gets the result; a file being read stays in front.
        if ((job.kind === "overview" || job.kind === "synthesis") && this.tab() === "start") this.readOverview();
      }
    }
  }

  private async loadFile(path: string, line: number): Promise<void> {
    this.file.set(await call<FileView>("GET", `/api/file?path=${encodeURIComponent(path)}`));
    if (!this.openPaths().includes(path)) this.openPaths.update((all) => [...all, path]);
    this.jump.set({ line, n: this.jump().n + 1 });
    this.tab.set("file");
    const layout = this.layout();
    if (layout.right === null && !layout.rightClosed) this.setLayout({ ...layout, right: "about" });
  }

  show(jump: Jump): void {
    void this.guard(() => this.loadFile(jump.path, jump.line));
  }

  // One tab stop for the file list, including when a filter hides the last focused row.
  readonly focusedPath = signal("");
  readonly fileTabStop = computed(() => {
    const path = this.focusedPath();
    const rows = this.rows();
    return rows.some(row => row.path === path) ? path : rows[0]?.path;
  });
  moveFileFocus(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const row = event.target;
    if (!(row instanceof HTMLButtonElement)) return;
    let next: Element | null | undefined;
    switch (event.key) {
      case "ArrowUp": next = row.previousElementSibling; break;
      case "ArrowDown": next = row.nextElementSibling; break;
      case "Home": next = row.parentElement?.firstElementChild; break;
      case "End": next = row.parentElement?.lastElementChild; break;
      default: return;
    }
    event.preventDefault();
    if (next instanceof HTMLButtonElement) next.focus();
  }

  toggleRow(row: Row): void {
    if (!row.dir) return this.show({ path: row.path, line: 1 });
    const next = new Set(this.openDirs());
    if (next.has(row.path)) next.delete(row.path);
    else next.add(row.path);
    this.openDirs.set(next);
  }

  /** The language asked about before switching; null when no question is open. */
  readonly askLang = signal<Lang | null>(null);
  /** The language chosen in the settings; differs from the page's while a project bound to another is open. */
  readonly chosenLang = signal<Lang | null>(null);
  readonly langName = (lang: Lang): string => LANGUAGE_NAMES[lang];

  /** Why the language switch is as it is: free without a project, locked with one (decision 47). */
  readonly langTitle = computed(() => {
    const s = this.summary();
    if (!s) return this.t.common.languageTitle;
    const bound = s.lang.bound;
    const chosen = this.chosenLang();
    return [
      bound ? this.t.shell.lang.bound(this.langName(bound)) : this.t.shell.lang.unbound(this.langName(this.lang)),
      ...(bound && chosen && chosen !== bound ? [this.t.shell.lang.differs(this.langName(chosen))] : []),
      this.t.shell.lang.locked,
    ].join(" ");
  });

  /**
   * Asks before switching, because the language also goes into the prompts and binds a project
   * with its first call. The select shows the language in force until the user has confirmed.
   */
  setLanguage(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const lang = LANGUAGES.find((l) => l === select.value);
    select.value = this.lang;
    if (lang === undefined || lang === this.lang || this.summary()) return;
    this.askLang.set(lang);
  }

  /** Stores the language with the service and loads the page anew in it. */
  confirmLanguage(): void {
    const lang = this.askLang();
    this.askLang.set(null);
    if (lang === null) return;
    void this.guard(async () => {
      await call<{ lang: Lang }>("POST", "/api/settings", { lang });
      reloadPage();
    });
  }

  /** Back to the start page; the page is loaded anew, in the language chosen in the settings. */
  closeProject(): void {
    if (this.interview()?.active() || !this.drafts.mayLeave()) return;
    void this.guard(async () => {
      await call<{ closed: boolean }>("POST", "/api/close", {});
      this.drafts.clear();
      reloadPage();
    });
  }

  /** Stores a hue or a mode with the service and applies what it stored; no reload is needed. */
  setScheme(scheme: string | null, mode: string | null): void {
    const change = { ...(isScheme(scheme) ? { scheme } : {}), ...(isMode(mode) ? { mode } : {}) };
    if (Object.keys(change).length === 0) return;
    void this.guard(async () => {
      const stored = await call<{ scheme?: unknown; mode?: unknown }>("POST", "/api/settings", change);
      applyTheme(stored.scheme, stored.mode);
    });
  }

  setThreat(value: string): void {
    this.writeSetting(async () => this.summary.set(await call<Summary>("POST", "/api/threat", { threat: value, token: this.summary()?.settingTokens.threat })));
  }

  setChoice(choice: Choice): void {
    void this.guard(async () => this.summary.set(await call<Summary>("POST", "/api/choice", { choice, token: this.summary()?.settingTokens.choice })));
  }

  async loadAgents(again: boolean): Promise<void> {
    this.searching.set(true);
    try {
      await this.guard(async () => this.agents.set(await call<AgentInfo[]>("GET", `/api/agents${again ? "?again=1" : ""}`)));
    } finally {
      this.searching.set(false);
    }
    // Looking again may have found models the open project can now choose.
    if (again && this.summary()) await this.guard(async () => this.summary.set(await readReview("/api/project")));
  }

  /** Asks for the state right away: the line then says that it is being cancelled. */
  cancelJobs(ids: string[]): void {
    void this.guard(async () => {
      const answers = await Promise.all(ids.map((id) => call<{ cancelled: boolean }>("POST", "/api/cancel", { id })));
      const late = answers.filter((a) => !a.cancelled).length;
      if (late > 0) this.notices.update((all) => withMessage(all, this.t.shell.done.tooLate(late)));
      await this.poll();
    });
  }

  cancelOther(what: "open" | "agents"): void {
    void this.guard(async () => { await call("POST", "/api/cancel", { what }); });
  }

  private askFor(s: Summary, ask: Ask): void {
    this.now.set(Date.now());
    this.askChoice.set(ask.fixedChoice ?? s.choice);
    this.askLimit.set(limitText(this.runLimitDefault()));
    this.ask.set(ask);
  }

  readonly dirLabel = dirLabel;
  readonly toolNote = toolNote;
  readonly toolsHint = toolsHint;
  readonly toolsLine = toolsLine;

  toggleTool(tool: ToolRow, included: boolean): void {
    const scope = this.summary()?.scope;
    if (scope) this.setScope(withTool(scope.excludedDirs, tool, included), scope.includedDirs ?? [], scope.extensions);
  }

  /** Keeps a probably foreign project out: only on the user's click, never by itself (decision 74). */
  excludeForeign(path: string): void {
    const scope = this.summary()?.scope;
    if (!scope) return;
    const next = foreignOut(scope, path);
    this.setScope(next.excludedDirs, next.includedDirs, scope.extensions);
  }

  readonly rootDir = ROOT_DIR;
  hasRootRow(s: Summary): boolean { return s.dirs.some((d) => d.dir === ROOT_DIR); }

  /** What the scope keeps out of the plan, in a line; null when nothing (decision 54). */
  planGapText(s: Summary): string | null {
    const gaps = s.plan?.gaps ?? [];
    if (gaps.length === 0) return null;
    return this.t.shell.win.planGaps(gaps.reduce((n, g) => n + g.files, 0), gaps.map((g) => `${g.path} (${g.files})`).join(", "));
  }

  /** Whether a folder's own files are in scope; the deepest folder named decides (decision 54). */
  dirIn(s: Summary, dir: string): boolean {
    return !dirOut(dir, s.scope);
  }

  toggleDir(dir: string, included: boolean): void {
    const scope = this.summary()?.scope;
    if (!scope) return;
    const next = withDir(scope, dir, included);
    this.setScope(next.excludedDirs, next.includedDirs, scope.extensions);
  }

  toggleExt(ext: string, included: boolean): void {
    const scope = this.summary()?.scope;
    if (!scope) return;
    this.setScope([...scope.excludedDirs], [...(scope.includedDirs ?? [])], included ? [...scope.extensions, ext] : scope.extensions.filter((e) => e !== ext));
  }

  private setScope(excludedDirs: string[], includedDirs: string[], extensions: string[]): void {
    void this.guard(() => this.applyScope("/api/scope", { excludedDirs, includedDirs, extensions, token: this.summary()?.settingTokens.scope }));
  }

  private guidanceLines(s: Summary) {
    const t = this.t.shell.ask;
    return s.overview.guidance.map(g => t.excerpt(t.guidancePerCall, g.path, g.cut));
  }

  askOverview(): void {
    const s = this.summary();
    if (!s) return;
    const t = this.t.shell.ask;
    const code = s.files.filter(f => f.inScope && f.kind !== "guidance");
    this.askFor(s, {
      title: t.overview.title,
      lines: (to, _choice, e) => [
        t.overview.sent(files(code.length), count(code.reduce((n, f) => n + f.lines, 0)), to),
        ...this.guidanceLines(s),
        t.consumption(tokens(e(s.overview.estimate).inputTokens), tokens(s.overview.estimate.outputTokens), s.overview.estimate.outputBasis),
        t.overview.excluded(excludedText(s.scope.excludedDirs)),
        ...((s.scope.includedDirs ?? []).length > 0 ? [t.overview.included((s.scope.includedDirs ?? []).join(", "))] : []),
      ],
      confirm: this.send("/api/overview", { token: s.dispatch.overview }, { kind: "overview", target: s.root }),
      estimate: s.overview.estimate,
      prompt: "overview",
    });
  }

  private send(path: string, body: object, job: Held["job"], release?: string): (choice: Choice) => void {
    return (choice) => void this.guard(async () => {
      const root = this.summary()?.root ?? "";
      const started = await call<Started>("POST", path, { ...body, choice, ...(release ? { release } : {}) });
      // What is held belongs to the project it was asked in; opening another one drops it.
      if (this.summary()?.root === root) {
        this.held.update((all) => [...withoutHeld(all, { root, path, body }), ...("held" in started ? [{ root, path, body, job, choice, ...started.held }] : [])]);
      }
      if ("held" in started || this.summary()?.root !== root) return;
      this.summary.update((s) => s && { ...s, jobs: includeStarted(s.jobs, started) });
      const refreshed = await readReview("/api/project");
      if (refreshed?.root !== root || this.summary()?.root !== root) return;
      this.summary.set(refreshed);
      if (this.layout().bottom === null) this.setBottom("jobs");
    });
  }

  askRelease(group: HeldGroup): void {
    const s = this.summary();
    if (!s) return;
    this.askFor(s, {
      title: this.t.shell.ask.release,
      environment: group.held.flatMap(h => h.job.environment ?? []),
      includesIndependentCalls: group.held.some(h => !h.job.environment?.length),
      lines: (to) => releaseLines(group, to),
      confirm: (choice) => { for (const h of group.held) this.send(h.path, h.body, h.job, h.key)(choice); },
      release: true,
      ...(group.held[0] ? { prompt: promptOf(group.held[0].job.kind, s.plan?.parts.length ?? 0) } : {}),
    });
    this.askChoice.set(group.choice);
  }

  dismissHeld(group: HeldGroup): void {
    this.held.update((all) => all.filter((h) => !group.held.includes(h)));
  }

  askTriage(): void {
    const s = this.summary();
    if (!s) return;
    const t = this.t.shell.ask;
    this.askFor(s, {
      title: t.triage.title,
      lines: (to, _choice, e) => [
        t.triage.sent(to),
        ...s.triage.excerpts.map(f => t.excerpt(this.t.interview.material[f.kind], f.path, f.cut)),
        ...(!s.triage.excerpts.length ? [t.triage.none] : []),
        ...(s.triage.omittedBuilds.length ? [this.t.start.omittedBuilds(s.triage.omittedBuilds.join(" · "))] : []),
        t.consumption(tokens(e(s.triage.estimate).inputTokens), tokens(s.triage.estimate.outputTokens), s.triage.estimate.outputBasis),
        t.triage.answer,
      ],
      confirm: this.send("/api/triage", { token: s.triage.token }, { kind: "triage", target: s.root }),
      estimate: s.triage.estimate,
      material: "text",
      prompt: "triage",
    });
  }

  askParts(names: string[], resume?: HeldRunView): void {
    const s = this.summary();
    const parts = (s?.plan?.parts ?? []).filter((p) => names.includes(p.name));
    if (!s || parts.length === 0) return;
    const t = this.t.shell.ask.parts;
    this.askFor(s, {
      title: resume ? this.t.runs.resumeTitle : t.title(parts.length, parts[0] ? partName(parts[0].name) : undefined),
      lines: (to, _choice, e) => [
        t.sent(files(parts.reduce((n, p) => n + p.files, 0)), count(parts.reduce((n, p) => n + p.lines, 0)), parts.length, to),
        ...this.guidanceLines(s),
        t.consumption(tokens(parts.reduce((n, p) => n + e({ inputTokens: p.inputTokens, outputTokens: 0, outputBasis: "" }).inputTokens, 0)), tokens(s.overview.estimate.outputTokens)),
        t.list(parts.map((p) => partName(p.name)).join(", ")),
        // The service's queue (section 56).
        ...(parts.length > MODEL_CALLS_AT_ONCE ? [t.queued(parts.length, MODEL_CALLS_AT_ONCE)] : []),
        ...(resume ? [this.t.runs.resumeNote] : []),
      ],
      confirm: (choice, run) => { for (const part of parts) this.send("/api/part", { token: s.dispatch.part, name: part.name, ...(run ? { run } : {}) }, { kind: "part", target: part.name })(choice); },
      run: {
        token: s.dispatch.part, kind: "part", targets: parts.map((p) => p.name), ...(resume ? { resume: resume.id } : {}),
        perCall: (_choice, e) => parts.map((p) => { const x = e({ inputTokens: p.inputTokens, outputTokens: s.overview.estimate.outputTokens, outputBasis: "" }); return x.inputTokens + x.outputTokens; }),
      },
      ...(resume ? { fixedChoice: resume.choice } : {}),
      // Each part is a call of its own: the largest one has to fit.
      estimate: { inputTokens: Math.max(...parts.map((p) => p.inputTokens)), outputTokens: s.overview.estimate.outputTokens, outputBasis: s.overview.estimate.outputBasis },
      prompt: promptOf("part", s.plan?.parts.length ?? 0),
    });
  }

  askSynthesis(): void {
    const s = this.summary();
    const plan = s?.plan;
    if (!s || !plan) return;
    const t = this.t.shell.ask.synthesis;
    this.askFor(s, {
      title: t.title,
      lines: (to, choice, scale) => {
        const p = plan.synthesis.byModel?.find((m) => m.provider === choice.provider && m.model === choice.model);
        // Without a plan for this model the estimate of one call stands, and the check in the service decides.
        if (!p || p.kind !== "stages") {
          const one = p?.kind === "one" ? { inputTokens: p.inputTokens ?? 0, outputTokens: p.outputTokens ?? 0 } : scale(plan.synthesis.estimate);
          return [t.sent(plan.parts.length, to), t.consumption(tokens(one.inputTokens), tokens(one.outputTokens), plan.synthesis.estimate.outputBasis), t.checked];
        }
        return [
          t.sent(plan.parts.length, to),
          t.stages(p.groups ?? [], p.calls ?? 0),
          t.stagesConsumption(tokens(p.inputTokens ?? 0), tokens(p.outputTokens ?? 0), plan.synthesis.estimate.outputBasis),
          t.stagesWeaker,
          t.checked,
        ];
      },
      confirm: (choice, run) => this.send("/api/synthesis", { token: s.dispatch.synthesis, ...(run ? { run } : {}) }, { kind: "synthesis", target: s.root })(choice),
      run: {
        token: s.dispatch.synthesis, kind: "synthesis", targets: [],
        // Stages are planned per model; their calls are taken at the average of their estimate.
        perCall: (choice) => {
          const p = plan.synthesis.byModel?.find((m) => m.provider === choice.provider && m.model === choice.model);
          if (!p || p.kind !== "stages" || !p.calls) return [0];
          return Array.from({ length: p.calls }, () => Math.round(((p.inputTokens ?? 0) + (p.outputTokens ?? 0)) / p.calls!));
        },
      },
      synthesis: true,
      material: "json",
      prompt: "synthesis",
    });
  }

  showPart(name: string): void {
    void this.guard(async () => {
      const overview = await call<Overview | null>("GET", `/api/part?name=${encodeURIComponent(name)}`);
      this.partView.set(overview ? { name, overview } : null);
      if (overview) this.tab.set("overview");
    });
  }

  askExplain(): void {
    const path = this.file()?.entry.path;
    if (path !== undefined) void this.guard(() => this.offerExplain(path));
  }

  /**
   * Reads the file's view again first: an overview finished since it was opened changes what
   * goes along, and the question has to name what is sent now.
   */
  private async offerExplain(path: string): Promise<void> {
    const s = this.summary();
    if (!s) return;
    const f = await call<FileView>("GET", `/api/file?path=${encodeURIComponent(path)}`);
    if (this.summary()?.root !== s.root || this.file()?.entry.path !== path) return;
    this.file.set(f);
    const t = this.t.shell.ask;
    this.askFor(s, {
      title: t.explain.title(f.entry.path),
      lines: (to, _choice, e) => [
        t.explain.sent(f.entry.lines, to),
        t.explain.around(s.state, f.uses.join(", "), f.usedBy.join(", "), [...new Set(f.effects.map((e) => t.explain.effectAt(e.kind, e.line)))].join(", ")),
        f.claims.length === 0 ? t.explain.noClaims : t.explain.claims(f.claims.length, f.claims.join(" | ")),
        t.consumption(tokens(e(f.estimate).inputTokens), tokens(f.estimate.outputTokens), f.estimate.outputBasis),
      ],
      confirm: this.send("/api/explain", { path: f.entry.path, token: f.token }, { kind: "explain", target: f.entry.path }),
      estimate: f.estimate,
      prompt: "explain",
    });
  }

  askChallenge(finding: string): void {
    void this.guard(async () => {
      const s = this.summary(), h = s?.history;
      if (!s || !h || h.error) return;
      const a = await queryReview("/api/challenge/ask", { finding });
      if (!sameReportBasis(h, this.summary()?.history)) return;
      if (a.project !== h.project || a.revision !== h.revision || a.finding !== finding) throw new Error(this.t.cycles.changed);
      const t = this.t.cycles.challenge;
      const environment = a.environment ? [a.environment] : [];
      this.askFor(s, {
        title: t.title + " · B" + a.n + " · " + a.point, environment,
        lines: (to, _choice, e) => [to, t.send, a.files.join(", "),
          ...(a.cut.length ? [t.cut + " · " + a.cut.join(", ")] : []),
          ...(a.omitted.length ? [t.omitted + " · " + a.omitted.join(", ")] : []),
          this.t.shell.ask.consumption(tokens(e(a.estimate).inputTokens), tokens(a.estimate.outputTokens), a.estimate.outputBasis)],
        confirm: this.send("/api/challenge", { finding, token: a.token }, { kind: "challenge", target: "B" + a.n, environment }),
        estimate: a.estimate, prompt: "challenge",
      });
    });
  }

  /**
   * A follow-up question to a comment or a finding (decision 91). The service says first what would
   * go along and what it takes; the question before the call shows it, with the question itself.
   */
  askFollowUp(ask: { anchor: FollowUpAnchor; question: string; label: string }): void {
    void this.guard(async () => {
      const s = this.summary();
      if (!s) return;
      const what = await call<FollowUpAsk>("POST", "/api/followup/ask", { anchor: ask.anchor, question: ask.question });
      if (this.summary()?.root !== s.root) return;
      const t = this.t.followups;
      const environment = what.environment ? [what.environment] : [];
      const where = ask.anchor.kind === "befund" ? ask.label : t.commentWhere(ask.anchor.path, ask.label);
      this.askFor(s, {
        title: t.askTitle(where), environment,
        lines: (to, _choice, e) => [
          ...followUpLines(what, ask.question, to),
          this.t.shell.ask.consumption(tokens(e(what.estimate).inputTokens), tokens(what.estimate.outputTokens), what.estimate.outputBasis),
        ],
        confirm: this.send("/api/followup", { anchor: ask.anchor, question: ask.question, token: what.token }, { kind: "followup", target: what.key, environment }),
        estimate: what.estimate,
        prompt: "followup",
      });
    });
  }

  /** Apply the decision to the split the reviewer saw. */
  changeSplit(change: SplitChange): void {
    const split = this.summary()?.split;
    const path = "keep" in change ? change.keep.path : "exclude" in change ? change.exclude.path : null;
    const token = path ? split?.decisions[path] : split?.token;
    if (!token) return;
    void this.guard(async () => {
      const summary = await call<Summary>("POST", "/api/split", { ...change, token });
      if (this.summary()?.root !== summary.root) return;
      this.summary.set(summary);
      await this.loadFixes(summary.overview.present);
    });
  }

  /** Asks a model to split the guidance, all of it (null) or one file; only the guidance goes along. */
  askSplit(file: string | null): void {
    const s = this.summary();
    const ask = s?.split?.ask;
    if (!s || !ask) return;
    const paths = file === null ? Object.keys(ask.files) : [file];
    const target = file === null ? ask : ask.files[file];
    if (!target || paths.length === 0) return;
    const { estimate, token } = target;
    const lines = paths.reduce((n, p) => n + (ask.files[p]?.lines ?? 0), 0);
    const cut = ask.cut.filter((p) => paths.includes(p));
    const t = this.t.shell.ask.split;
    this.askFor(s, {
      title: t.title(file),
      lines: (to, _choice, e) => [
        t.sent(paths.length, lines, to),
        ...(cut.length ? [t.cut(cut.join(", "))] : []),
        t.consumption(tokens(e(estimate).inputTokens), tokens(estimate.outputTokens), estimate.outputBasis),
        t.claim,
      ],
      confirm: this.send("/api/split/ask", { file, token }, { kind: "split", target: file ?? "" }),
      estimate,
      prompt: "split",
      material: "text",
    });
  }

  /** Asks a model which Markdown files of the root steer the build (decision 83); only these files go along. */
  askSort(): void {
    const s = this.summary();
    const ask = s?.split?.sortAsk;
    if (!s || !ask || ask.files.length === 0) return;
    const t = this.t.shell.ask.sort;
    this.askFor(s, {
      title: t.title,
      lines: (to, _choice, e) => [
        t.sent(ask.files.length, to),
        ...(ask.cut.length ? [t.cut(ask.cut.join(", "))] : []),
        t.consumption(tokens(e(ask.estimate).inputTokens), tokens(ask.estimate.outputTokens), ask.estimate.outputBasis),
        t.claim,
      ],
      confirm: this.send("/api/split/sort", { token: ask.token }, { kind: "sort", target: "" }),
      estimate: ask.estimate,
      prompt: "sort",
      material: "text",
    });
  }

  /** Reads anew what would go along: the contradictions follow the files as they are now. */
  askFixes(): void {
    void this.guard(async () => {
      const open = (await this.loadFixes(true))?.open;
      const s = this.summary();
      if (!s || !open) return;
      const t = this.t.shell.ask;
      this.askFor(s, {
        title: t.fixes.title,
        lines: (to, _choice, e) => [
          t.fixes.items(open.count, open.notSent),
          ...(open.marked ? [t.fixes.marked(open.marked)] : []),
          t.fixes.sent(open.files.length, open.lines, to),
          t.fixes.consumption(tokens(e(open.estimate).inputTokens), tokens(open.estimate.outputTokens), open.estimate.outputBasis),
          t.fixes.claim,
        ],
        confirm: this.send("/api/fixes", { token: open.token }, { kind: "fix", target: s.root }),
        estimate: open.estimate,
        prompt: "fix",
      });
    });
  }

  readonly fixGroups = fixGroups;
  readonly fixDate = dateText;
  readonly runLine = runText;
  placeFine(status: string): boolean { return status === "ok" || status === "ok_multiline"; }
  showPlace(place: { path: string; lines: string }): void {
    if (this.paths().has(place.path)) this.show({ path: place.path, line: Number(/^\d+/.exec(place.lines)?.[0] ?? 1) });
  }

  /** The instruction as text to take over into a prompt; places as path and lines, never quotes of code. */
  copyFix(item: NonNullable<Fixes["result"]>["items"][number]): void {
    const at = this.fixes()?.result?.run.at;
    if (!item.canCopy || !at) return;
    void this.guard(async () => {
      const fresh = (await this.loadFixes(true))?.result;
      if (!stillCopyable(item, at, fresh)) {
        throw new Error(this.t.shell.bottom.fixReload);
      }
      this.writeInstruction(item);
    });
  }

  private writeInstruction(item: NonNullable<Fixes["result"]>["items"][number]): void {
    const x = item.instruction;
    if (!x || !item.canCopy) return;
    const b = this.t.shell.bottom;
    const places = x.places.map((p) => `${p.path}:${p.lines}`).join(", ");
    const text = [x.task, places ? `(${places})` : "", x.verify ? `${b.fixVerify}: ${x.verify}` : ""].filter(Boolean).join("\n");
    void navigator.clipboard.writeText(text).then(() => {
      this.copied.set(item.id);
      setTimeout(() => { if (this.copied() === item.id) this.copied.set(null); }, 1500);
    }, () => undefined);
  }

  /**
   * Sends what the question was about. Several calls are opened as a run with its limit first
   * (decision 89); opening it sends nothing, and if it is refused, nothing is sent at all.
   */
  confirm(): void {
    if (this.environmentHeld()) return;
    const ask = this.ask();
    const choice = this.askChoice();
    const run = this.askRun();
    this.ask.set(null);
    if (!ask || !choice) return;
    if (!ask.run || !run) { ask.confirm(choice, null); return; }
    const of = ask.run;
    const limit = parseLimit(this.askLimit()) ?? null;
    void this.guard(async () => {
      const opened = await queryReview("/api/run", { token: of.token, kind: of.kind, targets: of.targets, limit, choice, ...(of.points ? { points: of.points } : {}), ...(of.resume ? { resume: of.resume } : {}) });
      ask.confirm(choice, opened.id);
    });
  }

  /** Takes up a run the limit stopped: its parts without a current overview, or its groups without an answer, with its model (decision 89, 90). */
  resumeRun(id: string): void {
    const run = this.summary()?.runs.held.find((h) => h.id === id);
    if (!run) return;
    if (run.kind === "check") this.askCheck({ ids: [...(run.points ?? [])], again: true }, run);
    else this.askParts(run.rest, run);
  }

  dismissRun(id: string): void {
    void this.guard(async () => this.summary.set(await queryReview("/api/run/dismiss", { id })));
  }

  /** The default of the limit in the question; empty for none (decision 89). */
  setRunLimit(text: string): void {
    const limit = parseLimit(text);
    this.runLimitSaved.set(false);
    if (limit === undefined) return;
    void this.guard(async () => {
      const stored = await call<{ runLimit?: number | null }>("POST", "/api/settings", { runLimit: limit });
      this.runLimitDefault.set(stored.runLimit ?? null);
      this.runLimitSaved.set(true);
    });
  }

  value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }
  checked(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }
}
