import type { LiveSection, ReviewBasis, ReviewReads, ReviewQueries } from "@ainalyxr/core";
import { homedir } from "node:os";
import { reviewKey, isLang, language, promptTemplates, readRunLimit, RUN_LIMIT_MAX, setLanguage, stateSummary, type Lang } from "@ainalyxr/core";
import { detectAgents, findClaude, findCodex, type AgentInfo, type Machine } from "./agents.js";
import { clientOptions, windowsScript } from "./client.js";
import { codexHome } from "./codex.js";
import { Connectors, withSignal } from "./connectors.js";
import { lmStudioOptions } from "./lmstudio.js";
import { Cancelled, orCancelled } from "./programs.js";
import { Held, Project, type Job, type Threat } from "./project.js";
import { QuotaStore } from "./quota.js";
import { isMode, isScheme, SettingsStore, type SettingsView } from "./settings.js";
import { readWriteRequest } from "./review-store.js";
import { validScope } from "./project-settings.js";
import { PracticeService } from "./practice.js";
import { dataRoot, ProjectStore, projectId, projectDirectory } from "./store.js";
import { S } from "./texts/index.js";

/**
 * What the user interface can ask for, independent of how it asks: the local web server and
 * the desktop shell are two hosts of this one function. It trusts nothing it is given; who
 * may ask at all is the host's business.
 */

/** A refusal with the status a web server would answer with. */
export class Refusal extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

/** What a held call needs to be released: text alone crosses the hosts as an error, so this is an answer. */
async function orHeld(start: () => Job | Job[] | Promise<Job | Job[]>): Promise<unknown> {
  try {
    return await start();
  } catch (error) {
    if (error instanceof Held) return { held: { hits: error.hits, key: error.key, estimate: error.estimate } };
    throw error;
  }
}

function text(value: unknown, name: string): string {
  if (typeof value !== "string" || value === "") throw new Refusal(400, S().application.missing(name));
  return value;
}

export class Application {
  private project: Project | null = null;
  /** All opened ones: a call goes on when another project is opened. */
  private readonly projects = new Set<Project>();
  private agents: Promise<AgentInfo[]> | null = null;
  private opening: AbortController | null = null;
  private deleting: string | null = null;
  private searching: AbortController | null = null;

  private readonly practice: PracticeService;
  private readonly store: ProjectStore;
  private readonly settings: SettingsStore;

  private constructor(private readonly env: NodeJS.ProcessEnv, private readonly machine: Machine, readonly connectors: Connectors) {
    this.practice = new PracticeService(dataRoot(env));
    this.store = ProjectStore.in(env);
    this.settings = SettingsStore.in(env);
  }

  static async create(env: NodeJS.ProcessEnv): Promise<Application> {
    const configured = env["AINALYXR_CODEX"];
    const script = process.platform === "win32" && configured && windowsScript(configured);
    const machine: Machine = { path: env["PATH"] ?? env["Path"] ?? "", home: homedir(), platform: process.platform,
      ...(script ? { codexScript: configured } : {}) };
    const options = clientOptions(env);
    const client = machine.platform === "win32" && options.command === "claude"
      ? { ...options, windowsExecutable: await findClaude(machine) } : options;
    const codexCommand = script ? null : configured ?? await findCodex(machine);
    const connectors = new Connectors({
      client,
      codex: codexCommand === null ? null : {
        command: codexCommand, home: codexHome(env), timeoutMs: client.timeoutMs,
        ...(env["AINALYXR_CODEX_ARGS"] ? { leadingArgs: JSON.parse(env["AINALYXR_CODEX_ARGS"]) as string[] } : {}),
      },
      lmstudio: lmStudioOptions(env),
    }, QuotaStore.in(env));
    const application = new Application(env, machine, connectors);
    // The language holds for every text of the service and the core, prompts included.
    await application.applyLanguage();
    return application;
  }

  /** Calls that are running; quitting would discard them. */
  running(): number {
    return [...this.projects].flatMap((p) => [...p.jobs.values()]).filter((job) => job.status === "running").length;
  }

  /**
   * Sets the language of the service: the open project's when it is bound to one, otherwise the
   * one chosen in the settings (decision 47). The list of agents holds texts of the
   * language it was looked up in and is looked up anew when the language changes.
   */
  private async applyLanguage(project = this.project): Promise<SettingsView> {
    const before = language();
    const view = await this.settings.load();
    const lang: Lang = project?.boundLanguage ?? view.lang;
    setLanguage(lang);
    if (lang !== before && this.searching === null) this.agents = null;
    return view;
  }

  /** The settings as the page needs them: `lang` is the language in force, `chosen` the stored one. */
  private async settingsView(): Promise<unknown> {
    const view = await this.applyLanguage();
    return { ...view, lang: language(), chosen: view.lang, projectLang: this.project?.boundLanguage ?? null, projectOpen: this.project !== null };
  }

  /** Closes the project shown; refused while a call of any project runs, which would go on out of sight. */
  private async close(): Promise<unknown> {
    if (this.opening !== null) throw new Refusal(409, S().application.closeOpening);
    if (this.running() > 0) throw new Refusal(409, S().application.closeRunning);
    if (this.project) this.projects.delete(this.project);
    this.project = null;
    await this.applyLanguage();
    return { closed: true, lang: language() };
  }

  private opened(): Project {
    if (!this.project) throw new Refusal(409, S().application.noProject);
    if (this.deleting !== null && this.deleting === this.project.id) throw new Refusal(409, S().application.deleting);
    return this.project;
  }

  /** Looked up once and again on request; looking starts the connected programs, without a model. */
  private async lookUpAgents(again: boolean): Promise<AgentInfo[]> {
    if (again || this.agents === null) {
      const abort = new AbortController();
      const before = this.agents;
      const now = detectAgents(withSignal(this.connectors.targets, abort.signal), this.machine);
      this.agents = now;
      this.searching = abort;
      now.catch(() => { if (this.agents === now) this.agents = before; });
      try {
        const [found] = await Promise.all([now, orCancelled(this.connectors.ready(again, abort.signal), abort.signal)]);
        return found;
      } finally {
        if (this.searching === abort) this.searching = null;
      }
    }
    const [found] = await Promise.all([this.agents, this.connectors.ready()]);
    return found;
  }

  private async open(path: string): Promise<unknown> {
    if (this.deleting !== null) throw new Refusal(409, S().application.deleting);
    if (this.opening) throw new Refusal(409, S().application.alreadyOpening);
    const abort = new AbortController();
    this.opening = abort;
    const before = language();
    try {
      const project = await Project.open(path, this.connectors, this.env, abort.signal);
      abort.signal.throwIfAborted();
      // The settings may have changed during inventory. Finish validation before
      // replacing the current project or recording a successful visit.
      await this.applyLanguage(project);
      let summary = await project.summary();
      if (project.boundLanguage && project.boundLanguage !== language()) {
        await this.applyLanguage(project);
        summary = await project.summary();
      }
      abort.signal.throwIfAborted();
      await this.checkAssignment(project);
      abort.signal.throwIfAborted();
      this.project = project;
      this.projects.add(project);
      const visit = await project.visit(undefined, (at) => this.store.opened(project.id, project.root, at));
      return { ...summary, visit, elsewhere: this.elsewhere(), lang: { shown: language(), bound: project.boundLanguage } };
    } catch (error) {
      setLanguage(before);
      throw error;
    } finally {
      this.opening = null;
    }
  }

  /** Calls of projects opened before; out of sight, they would run on unstoppably and end unnoticed. */
  private elsewhere(): { root: string; job: Job }[] {
    return [...this.projects].filter((p) => p !== this.project)
      .flatMap((p) => p.jobList().map((job) => ({ root: p.root, job })));
  }

  private async summary(): Promise<LiveSection> {
    const project = this.opened();
    const summary = { ...await project.summary(), elsewhere: this.elsewhere(), lang: { shown: language(), bound: project.boundLanguage } };
    return summary;
  }

  /**
   * Deletes what ainalyxr stored about a project, never the project's directory. Refused while
   * one of its calls runs: its answer would be written into a folder that is gone. An opened
   * project goes with it, so that nothing writes there again.
   */
  private async delete(id: string): Promise<unknown> {
    const opened = [...this.projects].filter((p) => p.id === id);
    if (opened.some((p) => p.jobList().some((job) => job.status === "running"))) {
      throw new Refusal(409, S().application.deleteRunning);
    }
    if (this.opening !== null) throw new Refusal(409, S().application.deleteOpening);
    if (this.deleting !== null) throw new Refusal(409, S().application.deleting);
    // Keep the open project on refusal by another host, but admit no new writes while deleting.
    this.deleting = id;
    try {
      const deleted = await this.store.delete(id);
      const closed = this.project !== null && opened.includes(this.project);
      for (const p of opened) this.projects.delete(p);
      if (closed) {
        this.project = null;
        await this.applyLanguage();
      }
      return { deleted, closed, lang: language() };
    } finally {
      this.deleting = null;
    }
  }

  /** Cancels what runs. What has ended or is being stored is left as it is, and that is said. */
  private cancel(what: unknown, id: unknown): { cancelled: boolean } {
    if (what === "open" || what === "agents") {
      const abort = what === "open" ? this.opening : this.searching;
      abort?.abort(new Cancelled(what === "open" ? S().application.openCancelled : S().application.agentsCancelled));
      return { cancelled: abort !== null };
    }
    const wanted = text(id, "id");
    for (const project of this.projects) {
      const done = project.cancel(wanted);
      if (done !== null) return { cancelled: done };
    }
    throw new Refusal(404, S().application.noSuchJob);
  }

  private async checkAssignment(project: Project) {
    if (process.platform !== "linux" || project.id === projectId(project.root)) return;
    const dir = await projectDirectory(dataRoot(this.env), project.root);
    if (!await project.usesFolder(dir)) throw new Refusal(409, S().store.originChanged);
  }

  async call(method: string, path: string, query: URLSearchParams, input: Record<string, unknown>): Promise<unknown> {
    const route = `${method} ${path}`;
    if (route === "POST /api/practice" && Object.keys(input).length === 1 && !query.size) {
      return this.practice.handle(input["practice"]);
    }
    if ("practice" in input) throw new Refusal(400, S().project.stateChanged);
    const release = typeof input["release"] === "string" ? input["release"] : null;
    const edit = (project: Project) => ({ token: text(input["token"], "token"), isOpen: () => project === this.opened() });
    // Existing windows must not keep using an invalidated assignment. Leave recovery routes available.
    const current = this.project;
    if (process.platform === "linux" && current && current.id !== projectId(current.root) &&
        !["POST /api/open", "POST /api/close", "POST /api/cancel", "POST /api/origin", "GET /api/projects"].includes(route)) {
      await this.checkAssignment(current);
      if (current !== this.project) throw new Refusal(409, S().store.originChanged);
    }
    switch (route) {
      case "GET /api/project":
        return this.project ? await this.summary() : null;
      case "POST /api/open": {
        return await this.open(text(input["path"], "path"));
      }
      case "POST /api/close":
        return await this.close();
      case "POST /api/scope": {
        const project = this.opened();
        if (!validScope(input)) throw new Refusal(400, S().project.stateChanged + "project.json");
        await project.setScope(input, edit(project));
        return await this.summary();
      }
      case "POST /api/scope/plan": {
        const project = this.opened();
        await project.scopeByPlan(typeof input["confirmation"] === "string" ? input["confirmation"] : null,
          text(input["token"], "token"), () => project === this.opened());
        return await this.summary();
      }
      case "POST /api/threat": {
        const value = input["threat"];
        if (value !== "ki-fehler" && value !== "feindliche-quelle") throw new Refusal(400, S().application.unknownThreat);
        const project = this.opened();
        await project.setThreat(value satisfies Threat, edit(project));
        return await this.summary();
      }
      case "POST /api/environment": {
        const project = this.opened();
        await project.setEnvironment(input["environment"], edit(project));
        return await this.summary();
      }
      case "POST /api/choice": {
        const project = this.opened();
        await project.setChoice(input["choice"] ?? null, edit(project));
        return await this.summary();
      }
      case "GET /api/agents": {
        return await this.lookUpAgents(query.get("again") === "1");
      }
      case "POST /api/triage":
        return await orHeld(() => this.opened().startTriage(this.opened().allowed(input["choice"]), release, text(input["token"], "token")));
      case "GET /api/part":
        return await this.opened().part(text(query.get("name"), "name"));
      case "POST /api/part": {
        return await orHeld(() => this.opened().startPart(text(input["name"], "name"), this.opened().allowed(input["choice"]), release, input["run"] ?? null, text(input["token"], "token")));
      }
      case "POST /api/synthesis":
        return await orHeld(() => this.opened().startSynthesis(this.opened().allowed(input["choice"]), release, input["run"] ?? null, text(input["token"], "token")));
      case "POST /api/run":
        // A run with its limit (decision 89); it sends nothing, its calls follow one by one.
        return await this.opened().openRun(input, text(input["token"], "token")) satisfies ReviewQueries["/api/run"]["result"];
      case "POST /api/run/dismiss":
        await this.opened().dismissRun(input["id"]);
        return await this.summary() satisfies ReviewQueries["/api/run/dismiss"]["result"];
      case "GET /api/overview":
        return await this.opened().overview();
      case "POST /api/overview":
        return await orHeld(() => this.opened().startOverview(this.opened().allowed(input["choice"]), release, text(input["token"], "token")));
      case "POST /api/reading-place":
        return await this.opened().readingPlace({
          root: text(input["root"], "root"), path: text(input["path"], "path"), sha256: text(input["sha256"], "sha256"),
        }, input["checkOnly"] === true);
      case "GET /api/file":
        return await this.opened().file(text(query.get("path"), "path"));
      case "POST /api/explain": {
        const project = this.opened();
        return await orHeld(() => project.startExplain(text(input["path"], "path"), project.allowed(input["choice"]), release,
          text(input["token"], "token"), () => project === this.opened()));
      }
      case "POST /api/challenge/ask":
        return await this.opened().challengeAsk(text(input["finding"], "finding")) satisfies ReviewQueries["/api/challenge/ask"]["result"];
      case "POST /api/challenge": {
        const project = this.opened();
        return await orHeld(() => project.startChallenge(text(input["finding"], "finding"), text(input["token"], "token"),
          project.allowed(input["choice"]), release, () => project === this.opened()));
      }
      case "POST /api/followup/ask":
        // What a follow-up question would send and take, for the question before the call; nothing is sent (decision 91).
        return await this.opened().followUpAsk(input["anchor"], input["question"]);
      case "POST /api/followup": {
        // Sent only on the user's click in the app, after the question that names what goes along.
        const project = this.opened();
        return await orHeld(() => project.startFollowUp(input["anchor"], input["question"], project.allowed(input["choice"]), release,
          text(input["token"], "token"), () => project === this.opened()));
      }
      case "POST /api/classification":
        await this.opened().changeClassification(input);
        return await this.summary();
      case "POST /api/catalogue":
        // Catalogues lie with ainalyxr's data, not in the project; the open project only shows them.
        if ("create" in input) {
          const project = this.opened();
          await project.createCatalogue(input["create"], edit(project));
        } else if ("save" in input) await this.opened().saveCataloguePicture(input["save"]);
        else throw new Refusal(400, S().application.unknownCatalogueChange);
        return await this.summary();
      case "POST /api/compare":
        return await this.opened().compare(input) satisfies ReviewQueries["/api/compare"]["result"];
      case "POST /api/compare/file":
        return await this.opened().compareFile(input) satisfies ReviewQueries["/api/compare/file"]["result"];
      case "GET /api/states":
        return await this.opened().states() satisfies ReviewReads["/api/states"];
      case "GET /api/history": {
        const { state, ...history } = await this.opened().reviewHistory(query.get("state") ?? undefined);
        return { ...history, state: state ? stateSummary(state) : null } satisfies ReviewReads["/api/history"];
      }
      case "POST /api/cycles":
        await this.opened().changeCycle(input["action"], readWriteRequest(input["request"]));
        return await this.summary();
      case "POST /api/states":
        await this.opened().saveState(input["name"], readWriteRequest(input["request"]));
        return await this.summary();
      case "POST /api/review":
        // Verdicts and the decision are the user's; ainalyxr only stores them and shows whether the rule holds.
        await this.opened().changeReview(input["change"], readWriteRequest(input["request"]));
        return await this.summary();
      case "POST /api/handover":
        // Builds a text only; nothing is stored or sent. The app puts it on the clipboard on the user's click.
        return await this.opened().handover(input);
      case "POST /api/check":
        // A project that does not fit one call is asked in groups; `groups` names them, `run` the run they belong to (decision 90).
        return await orHeld(() => this.opened().startCheck(input["points"], this.opened().allowed(input["choice"]), release, input["groups"], input["run"] ?? null, text(input["token"], "token")));
      case "POST /api/split": {
        const project = this.opened();
        const { token, ...change } = input;
        await project.changeSplit(change, text(token, "token"), () => project === this.opened());
        return await this.summary();
      }
      case "POST /api/split/sort": {
        const project = this.opened();
        return await orHeld(() => project.startSort(project.allowed(input["choice"]), release, text(input["token"], "token"),
          () => project === this.opened()));
      }
      case "POST /api/split/ask": {
        const project = this.opened();
        return await orHeld(() => project.startSplit(input["file"] ?? null, project.allowed(input["choice"]), release,
          text(input["token"], "token"), () => project === this.opened()));
      }
      case "GET /api/fixes":
        return await this.opened().fixes();
      case "POST /api/fixes": {
        const project = this.opened();
        return await orHeld(() => project.startFix(project.allowed(input["choice"]), release, text(input["token"], "token"),
          () => project === this.opened()));
      }
      case "GET /api/contradictions":
        return await this.opened().contradictions();
      case "POST /api/contradictions": {
        const project = this.opened();
        const { token, ...change } = input;
        return await project.changeContradiction(change, text(token, "token"), () => project === this.opened());
      }
      case "POST /api/notes": {
        const project = this.opened();
        const { version, project: id, ...change } = input;
        if (id !== project.id) throw new Refusal(409, S().project.noteConflict);
        await project.changeNotes(change, typeof version === "string" ? version : undefined, () => project === this.opened());
        return await this.summary();
      }
      case "POST /api/support": {
        const project = this.opened();
        await project.adopt(input["change"] as import("@ainalyxr/core").SupportCommand, readWriteRequest(input["request"]));
        if (project !== this.project) throw new Refusal(409, S().project.historyConflict);
        return await this.summary();
      }
      case "POST /api/support/details":
      case "POST /api/support/output":
      case "POST /api/report/check": {
        const project = this.opened();
        const conflict = () => new Refusal(409, S().project.historyConflict);
        const revision = input["revision"];
        if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0) throw conflict();
        const expected = { project: text(input["project"], "project"), revision, basis: text(input["basis"], "basis") };
        if (expected.project !== project.id) throw conflict();
        if (path === "/api/support/details") {
          const result = await project.supportDetails(expected);
          if (project !== this.project) throw conflict();
          return result satisfies ReviewQueries["/api/support/details"]["result"];
        }
        const cycle = input["cycle"] === null ? null : text(input["cycle"], "cycle");
        if (path === "/api/support/output") {
          const output = await project.questionOutput(expected, cycle);
          if (project !== this.project) throw conflict();
          return output satisfies ReviewQueries["/api/support/output"]["result"];
        }
        const files = input["files"];
        if (!Array.isArray(files) || !files.every(f => typeof f === "string")) throw conflict();
        const report = await project.report(files, cycle ?? undefined);
        if (project !== this.project || !report.printCheck || reviewKey(report.printCheck) !== reviewKey(input)) throw conflict();
        return { root: project.root } satisfies ReviewQueries["/api/report/check"]["result"];
      }
      case "GET /api/cycles":
      case "GET /api/report": {
        const project = this.opened();
        const cycle = query.get("cycle") ?? undefined;
        const report = path === "/api/report" ? await project.report(query.getAll("file"), cycle) : null;
        const summary = report?.summary ?? await project.summary(cycle);
        const { history, rebuiltFrom } = summary;
        // A rebuild can bridge only this request's original read. Never accept a stale
        // request from before that read or cross an open-project boundary.
        const matches = (h: ReviewBasis) => query.get("project") === h.project &&
          query.get("revision") === String(h.revision) && query.get("basis") === h.basis;
        if (project !== this.project || (query.has("project") && !matches(history) &&
            (!rebuiltFrom || rebuiltFrom.project !== history.project || !matches(rebuiltFrom)))) {
          throw new Refusal(409, S().project.historyConflict);
        }
        if (report) return report satisfies ReviewReads["/api/report"];
        const refreshed = rebuiltFrom ? { ...summary, elsewhere: this.elsewhere(), lang: { shown: language(), bound: project.boundLanguage } } : null;
        return { project: history.project, revision: history.revision, basis: history.basis, report: summary.cycleReport,
          ...(refreshed ? { refreshed } : {}) } satisfies ReviewReads["/api/cycles"];
      }
      case "GET /api/settings":
        // Read again each time: the web host and the desktop app share the file.
        return await this.settingsView();
      case "POST /api/settings": {
        // Each setting may come alone; what comes must be known, and something must come.
        const { lang, scheme, mode } = input;
        const runLimit = "runLimit" in input ? readRunLimit(input["runLimit"]) : null;
        if (lang !== undefined && !isLang(lang)) throw new Refusal(400, S().application.unknownLanguage);
        if ((scheme !== undefined && !isScheme(scheme)) || (mode !== undefined && !isMode(mode))) throw new Refusal(400, S().application.unknownScheme);
        if (runLimit === undefined) throw new Refusal(400, S().project.runLimit(RUN_LIMIT_MAX));
        if (lang === undefined && scheme === undefined && mode === undefined && !("runLimit" in input)) throw new Refusal(400, S().application.unknownLanguage);
        // The language is switched only while no project is open (decision 47): prompts
        // and answers of a project are in one language.
        if (lang !== undefined && this.project !== null) throw new Refusal(409, S().application.languageInProject);
        await this.settings.choose({ ...(lang === undefined ? {} : { lang }), ...(scheme === undefined ? {} : { scheme }), ...(mode === undefined ? {} : { mode }), ...("runLimit" in input ? { runLimit } : {}) });
        return await this.settingsView();
      }
      case "GET /api/prompts":
        // The fixed prompts with placeholders; they hold nothing of a project and need none open.
        return promptTemplates();
      case "POST /api/origin":
        return await this.store.origin(input);
      case "GET /api/projects":
        return { ...await this.store.listWithEarlier(), current: this.project ? this.project.id : null };
      case "POST /api/export/check":
        await this.store.checkExport(text(input["id"], "id"), text(input["token"], "token"));
        return { current: true };
      case "GET /api/export": {
        const pack = await this.store.export(text(query.get("id"), "id"));
        return { name: pack.name, token: pack.token, files: pack.files, bytes: pack.data.length, data: pack.data.toString("base64") };
      }
      case "POST /api/delete":
        return await this.delete(text(input["id"], "id"));
      case "GET /api/jobs":
        // Asked every second while something runs; the whole summary would be too much for that.
        return (this.project ? { root: this.project.root, jobs: this.project.jobList(), elsewhere: this.elsewhere() } : null) satisfies ReviewReads["/api/jobs"];
      case "GET /api/job":
        return this.opened().jobs.get(text(query.get("id"), "id")) ?? null;
      case "POST /api/cancel":
        return this.cancel(input["what"], input["id"]);
      default:
        throw new Refusal(404, S().application.unknownCall);
    }
  }
}
