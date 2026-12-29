import { accessFor, ProjectSupport } from "./project-support.js";
import { createHash } from "node:crypto";
import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  MATERIALS, PROVIDERS, fits, frameOf, INPUT_FACTORS, isMeasured, language, MEASURED_EFFORT, partFits, resolveEnv, reviewKey,
  type ReviewBasis,
} from "@ainalyxr/core";
import type { Connectors } from "./connectors.js";
import type { ProjectSettings } from "./project-settings.js";
import type { ProjectNotes } from "./project-notes.js";
import type { Visit } from "./project-visit.js";
import type { Gap } from "./project.js";
import type { ProjectComments } from "./project-comments.js";
import type { ProjectContradictions } from "./project-contradictions.js";
import type { ProjectDispatch } from "./project-dispatch.js";
import type { Missing } from "./project-files.js";
import { readFixes } from "./project-fixes.js";
import type { ProjectFollowUps } from "./project-followups.js";
import { historySection, reviewState } from "./project-history-view.js";
import type { ProjectGuidance } from "./project-guidance.js";
import type { ProjectJobs } from "./project-jobs.js";
import { readOverview } from "./project-overview.js";
import { reportDetails } from "./project-report.js";
import type { ProjectReviewContext } from "./project-review-context.js";
import { checkSelection, type ProjectRuns } from "./project-runs.js";
import { effectiveKind } from "./project-scope.js";
import { synthesisPreview } from "./project-synthesis.js";
import { excerptHash, type ProjectTriage } from "./project-triage.js";
import { readCatalogues } from "./catalogues.js";
import { withProjectLock } from "./project-storage.js";
import { checkCosts } from "./review-questions.js";
import { readJournal } from "./review-store.js";
import { S } from "./texts/index.js";
import type { UsageTotals } from "./usage.js";

interface Sources {
  settings: ReturnType<ProjectSettings["tokens"]>;
  reviewContext: ProjectReviewContext;
  catalogueDir: string;
  triage: ProjectTriage;
  comments: ProjectComments;
  questions: ProjectFollowUps;
  dispatch: ProjectDispatch;
  connectors: Connectors;
  tasks: ProjectJobs;
  runs: ProjectRuns;
  runBasis(): string;
  visit: Visit;
  usage(): Promise<UsageTotals>;
  notes: ProjectNotes["read"];
  contradictionStore(hashes: Map<string, string>): ProjectContradictions;
  fixSources(hashes: Map<string, string>): Promise<Parameters<typeof readFixes>[2]>;
}

/** Keep the inputs used by the summary together for a report. Only requested comments need their answers retained. */
async function summaryData(s: Sources, selectedCycle?: string, requested?: ReadonlySet<string>, rebuiltFrom?: ReviewBasis) {
  const { reviewContext, triage, dispatch: approval, connectors, tasks } = s;
  const { root, dataDir, overviews, choice, limits, standard, selection, facts, gaps, state, threat } = reviewContext.source;
  const { files, scope, texts, guide, scoped, selected } = selection;
  const overview = await readOverview(dataDir);
  const { plan, parts } = await overviews.plannedParts();
  const journal = await readJournal(dataDir).catch((e: Error) => e);
  const current = journal instanceof Error ? null : journal.current;
  const { context, env, classification, working } = await reviewContext.read(current, overview, parts);
  if (!(journal instanceof Error)) new ProjectSupport(journal.support, working, reviewContext.stateFacts(journal.current), journal.current);
  const { input, basis } = working;
  const material = triage.material(limits);
  // A truncation notice can be longer than the omitted text.
  const guidance = standard.files().map(g => ({ path: g.entry.path, cut: g.text !== texts.get(g.entry.path) }));
  const hashes = new Map(files.map((f) => [f.path, f.sha256]));
  const { explanations, chosen, explained } = await s.comments.index(overview, hashes, requested);
  const estimate = overviews.overviewEstimate();
  const overviewFiles = overviews.overviewFiles();
  const results = await overviewFiles.partResults(dataDir, parts);
  const effectKinds = new Map<string, Set<string>>();
  for (const e of facts.effects) effectKinds.set(e.file, (effectKinds.get(e.file) ?? new Set()).add(e.kind));
  const followUps = requested || input?.classification.fixed
    ? await s.questions.views(explanations) : { items: [], error: null };
  const review = input ? reviewState(dataDir, journal, input,
    checkCosts(input, reviewContext.checkMaterial(input), limits), followUps) : null;
  const { cycle, cycles, cycleReport, history, support } = await historySection(dataDir, journal,
    basis, input, review?.view ?? null, selectedCycle,
    (entries) => tasks.pendingReview(entries));
  const { split, sorted } = standard.preview(classification?.need === "hoch" ? "hoch" : "normal", limits);
  if (!requested && support?.restrictions && !(journal instanceof Error)) {
    support.sharing = {};
    for (const p of PROVIDERS) {
      const access = accessFor(connectors, p);
      const affected = MATERIALS.filter(m => journal.support.held(p, access, [m]));
      if (affected.length) support.sharing[p] = affected;
    }
  }
  const base = overviews.overviewToken();
  const part = approval.parts(base, parts);
  const dispatch = {
    overview: base, part, synthesis: approval.synthesis(part, results),
    check: approval.checks(basis, input, current?.tracking?.active?.id),
  };
  const summary = {
    ...(rebuiltFrom ? { rebuiltFrom } : {}),
    ...(support ? { support } : {}),
    dispatch, cycle, cycles, cycleReport, history, root, state, threat, scope, settingTokens: s.settings,
    choice, models: connectors.models(),
    // Models whose estimate is measured, at the effort it was measured with (`MEASURED_EFFORT`).
    // The factors on the input estimate per provider (section 64); the questions scale with them.
    inputFactors: INPUT_FACTORS,
    measured: connectors.models().filter((m) => isMeasured({ provider: m.provider, model: m.id, effort: MEASURED_EFFORT })).map((m) => m.id),
    ...selection.summary(),
    // A file is shown as guidance where it goes along as guidance now (decision 86); one taken out at GD0 does not go along.
    files: files.map((f) => ({
      path: f.path, lines: f.lines, bytes: f.bytes, sha256: f.sha256,
      kind: effectiveKind(f, guide),
      inScope: selected.has(f),
      explained: explained.get(f.path) ?? null,
      // Kinds of outward effect found by the fixed name list; only code in scope is searched.
      effects: [...(effectKinds.get(f.path) ?? [])].sort(),
    })),
    totals: { files: files.length, scoped: scoped.length, scopedLines: scoped.reduce((n, f) => n + f.lines, 0), scopedBytes: scoped.reduce((n, f) => n + f.bytes, 0) },
    overview: { guidance, estimate, fit: fits(estimate, limits), present: overview !== null,
      ...context.coverage, from: overview?.from ?? null, stages: overview?.stages?.map((stage) => stage.length) ?? null },
    triage: { token: material.token, estimate: material.estimate, excerpts: material.excerpts, omittedBuilds: material.omittedBuilds },
    plan: plan === null ? null : {
      ...triage.summary(plan, material.context),
      parts: results.map((r) => ({
        name: r.part.name, content: r.part.content, files: r.part.files.length, lines: r.part.files.reduce((n, f) => n + f.lines, 0),
        inputTokens: r.part.inputTokens, note: r.part.note, fits: partFits(r.part, limits), status: r.status,
      })),
      synthesis: synthesisPreview(results, connectors.models()),
    },
    // Runs the limit stopped (decision 89): what they did, what is left, and whether they can be taken up.
    runs: await s.runs.view(results, s.runBasis, (kind) => {
      if (kind !== "check") return { names: parts.map((p) => p.name), preview: part, material: () => part };
      if (journal instanceof Error) throw journal;
      return checkSelection(dispatch.check, { ...journal, basis: dispatch.check, input }, () => reviewContext.checkMaterial(input));
    }),
    classification,
    review,
    split,
    // What the review is held for. It stands before the first question to a model and does not wait for the overview.
    frame: { ...frameOf(env.resolved.choice, env.catalogues, facts.readings, classification), catalogueDir: s.catalogueDir },
    // A guidance file is cut where it goes along as guidance now (decision 86), so this gap is found anew.
    gaps: [...gaps, ...guidance.filter(g => g.cut).map((g): Missing => ({ path: g.path, reason: "guidanceCut" }))]
      .map((gap): Gap => ({ path: gap.path, reason: S().project.gaps[gap.reason] })),
    notes: await s.notes(),
    quota: { claude: await connectors.quota?.get("claude") ?? null, codex: await connectors.quota?.get("codex") ?? null },
    // What this project's calls consumed, as the clients reported it; shown in the status bar from the start (decision 79).
    usage: await s.usage(),
    // What changed in the files since the project was last opened (decision 81).
    visit: s.visit,
    jobs: tasks.list(),
  };
  return { summary, catalogueHash: working.catalogueHash, overview, overviewFiles, plan, results, hashes, guide, selected, sorted, explanations, chosen, followUps,
    journal: journal instanceof Error ? null : journal };
}

type SummaryData = Awaited<ReturnType<typeof summaryData>>;

/** A closed cycle has its own cutoff. Only the release is always read as of today. */
function questionOutput(data: SummaryData) {
  if (!data.journal) return { error: S().project.invalidHistory, current: [], cycle: [] };
  const { support, entries } = data.journal;
  const report = data.summary.cycleReport;
  const frozen = report?.end ? entries[report.revision - 1]?.questionEffects : undefined;
  return { current: support.project(support.effects()), cycle: frozen ? support.project(frozen) : report?.end ? support.output(report.revision) : [] };
}

async function buildReport(s: Sources, data: SummaryData, paths: readonly string[]) {
  const { dataDir, selection } = s.reviewContext.source;
  const { summary, overview: stored, followUps, chosen, selected } = data;
  const overview = data.overviewFiles.view(stored);
  const views = s.comments;
  const comments = new Map<string, ReturnType<ProjectComments["view"]>>();
  for (const entry of selection.files) {
    const item = chosen.get(entry.path);
    if (item) comments.set(entry.path, views.view({ ...entry, kind: effectiveKind(entry, data.guide) }, selected.has(entry), stored, item, followUps));
  }
  const set = await s.contradictionStore(data.hashes).report(overview);
  const { storedFixes, fixes } = await readFixes(dataDir, set, await s.fixSources(data.hashes));
  const details = reportDetails({
    summary, stored, storedFixes, fixes, followUps: followUps.items,
    plan: data.plan, results: data.results, hashes: data.hashes, sorted: data.sorted,
    explanations: data.explanations, journal: data.journal,
    partNames: await readdir(join(dataDir, "parts")).catch(() => []),
    contradictions: set?.entries ?? [],
    excerptHash: (path) => excerptHash(selection.texts.get(path)),
  }, paths, comments);
  const questions = questionOutput(data);
  const { project, revision, basis } = summary.history;
  const output = { project, revision, basis, files: [...paths], cycle: summary.cycleReport?.cycle.id ?? null };
  // Bind the actual report including selected comments, not merely the journal revision.
  // A rebuilt view is safe to read, but the reviewer has not requested this version for print.
  const { made, ...content } = details;
  const { rebuiltFrom, jobs, quota, ...snapshot } = summary;
  const printCheck = rebuiltFrom ? null : {
    ...output,
    token: createHash("sha256").update(reviewKey({ output, snapshot, content, overview, fixes, questions })).digest("hex"),
  };
  return { ...content, made, summary, overview, fixes, usage: summary.usage, questions, printCheck };
}

/** Results are published by atomic rename. Watch the replaced files and the two
 * directories of per-file and per-part answers. Progress and quota are live
 * observations, never a reason to reject the review. */
async function publications(dir: string, report: boolean) {
  // The frame and choice are compared by value. Binding a language on the first job also writes project.json.
  const names = ["overview.json", "classification.json", "plan.json", "vorgabe.json",
    "review.json", "rueckfragen.json", "notes.json", "laeufe.json", "files", "parts"];
  if (report) names.push("widersprueche.json", "fixes.json");
  const versions = await Promise.all(names.map(async (name) => {
    try {
      const file = await lstat(join(dir, name), { bigint: true });
      return [file.dev, file.ino, file.ctimeNs, file.mtimeNs, file.size].join("/");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }));
  return JSON.stringify(versions);
}

export class ProjectSummary {
  constructor(
    private readonly dir: string,
    private readonly standard: ProjectGuidance,
    private readonly refreshFrame: () => Promise<boolean>,
    private readonly sources: () => Sources,
  ) {}

  summary(selectedCycle?: string) {
    return this.consistent(selectedCycle, undefined, (_s, data) => data.summary);
  }

  questions(expected: ReviewBasis, cycle: string | null) {
    return this.consistent(cycle ?? undefined, undefined, (_s, data) => {
      const { history, cycleReport } = data.summary;
      if (expected.project !== history.project || expected.revision !== history.revision || expected.basis !== history.basis
        || cycle !== (cycleReport?.cycle.id ?? null)) throw new Error(S().project.historyConflict);
      return questionOutput(data);
    });
  }

  report(paths: readonly string[], selectedCycle?: string) {
    return this.consistent(selectedCycle, new Set(paths), (s, data) => buildReport(s, data, paths));
  }

  /** Do the expensive work outside the project lock. Only the final comparison
   * needs to wait for an in-progress multi-file publication to finish. */
  private async consistent<T>(selected: string | undefined, requested: ReadonlySet<string> | undefined,
    finish: (source: Sources, data: SummaryData) => Promise<T> | T): Promise<T> {
    const report = requested !== undefined;
    let rebuiltFrom: ReviewBasis | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      const before = await publications(this.dir, report);
      const standard = await this.standard.refresh();
      const source = this.sources();
      const lang = language();
      const data = await summaryData(source, selected, requested, rebuiltFrom);
      const result = await finish(source, data);
      const stable = await this.unchanged(source, before, report, data.catalogueHash);
      if (stable && standard === this.standard.current && lang === language()) return result;
      // Only a proven concurrent publication or context change gets a second read.
      // Malformed data, missing cycles and failed reads retain their own errors.
      const { project, revision, basis } = data.summary.history;
      rebuiltFrom = { project, revision, basis };
    }
    throw new Error(S().project.repeatedChange);
  }

  private async unchanged(source: Sources, before: string, report: boolean, catalogueHash: string | null) {
    const previous = source.reviewContext.source;
    const catalogues = previous.envChoice?.kind === "catalogue" ? await readCatalogues(source.catalogueDir) : [];
    const catalogue = resolveEnv(previous.envChoice, catalogues).file?.hash ?? null;
    const same = await withProjectLock(this.dir, async () => {
      if (await this.refreshFrame()) return false;
      return before === await publications(this.dir, report);
    });
    const latest = this.sources().reviewContext.source;
    return same && catalogue === catalogueHash && previous.selection === latest.selection &&
      previous.threat === latest.threat && reviewKey(previous.envChoice) === reviewKey(latest.envChoice) &&
      reviewKey(previous.choice) === reviewKey(latest.choice) && reviewKey(previous.limits) === reviewKey(latest.limits);
  }
}
