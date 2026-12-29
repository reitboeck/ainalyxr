import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  isLang, readEnvChoice, reviewKey, shapeOfChoice,
  type Choice, type EnvChoice, type FileEntry, type Lang, type Scope,
} from "@ainalyxr/core";
import { inventoryScope } from "./project-scope.js";
import { publish, withProjectLock } from "./project-storage.js";
import { S } from "./texts/index.js";

export type Threat = "ki-fehler" | "feindliche-quelle";
export interface Settings {
  root: string;
  scope: Scope | null;
  threat: Threat | null;
  choice?: Choice | null;
  environment?: EnvChoice | null;
  /** Tools excluded on first sight, including those deliberately restored later. */
  tools?: string[];
  /** A scope edit during triage takes precedence even after restoring the old values. */
  scopeEdit?: string;
  lang?: Lang;
}

type Field = "scope" | "threat" | "environment" | "choice";
export interface SettingEdit { token: string; isOpen(): boolean }
const changed = () => new Error(S().project.stateChanged + "project.json");
const strings = (v: unknown) => Array.isArray(v) && v.every((item) => typeof item === "string");

export function validScope(value: unknown): value is Scope {
  const v = value as Partial<Scope> | null;
  return !!v && strings(v.excludedDirs) && strings(v.extensions) && (v.includedDirs === undefined || strings(v.includedDirs));
}

/** The same reader guards opening, refreshing and merging. Only absence permits defaults. */
export async function readProjectSettings(dir: string, root: string): Promise<Settings | null> {
  let text: string;
  try { text = await readFile(join(dir, "project.json"), "utf8"); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw new Error(S().project.settingsUnreadable);
  }
  let s: Settings;
  const invalid = () => new Error(S().project.settingsInvalid);
  try { s = JSON.parse(text); } catch { throw invalid(); }
  if (!s || typeof s.root !== "string") throw invalid();
  if (s.root !== root) throw new Error(S().project.settingsForeign);
  if ((s.scope !== null && !validScope(s.scope)) ||
      (s.threat !== null && s.threat !== "ki-fehler" && s.threat !== "feindliche-quelle") ||
      (s.choice != null && !shapeOfChoice(s.choice)) ||
      (s.environment != null && !readEnvChoice(s.environment)) ||
      (s.tools !== undefined && !strings(s.tools)) ||
      (s.scopeEdit !== undefined && typeof s.scopeEdit !== "string") ||
      (s.lang !== undefined && !isLang(s.lang))) throw invalid();
  return s;
}

export class ProjectSettings {
  inventory: ReturnType<typeof inventoryScope>;

  constructor(
    private readonly dir: string, private readonly root: string, private saved: Settings | null,
    private readonly formerLanguage: Lang | null, private readonly files: FileEntry[],
    private readonly texts: ReadonlyMap<string, string>, private readonly refreshFacts: () => void,
  ) {
    this.inventory = inventoryScope(files, texts, saved?.scope ?? null, saved?.tools);
  }

  get scope() { return this.inventory.scope; }
  get scopeEdit() { return this.saved?.scopeEdit; }
  get threat() { return this.saved?.threat ?? null; }
  get environment() { return readEnvChoice(this.saved?.environment); }
  get choice() { return shapeOfChoice(this.saved?.choice); }
  get language() { return this.saved?.lang ?? this.formerLanguage; }

  /** A refreshed service instance must not silently rebase a form still open in another tab. */
  private token(field: Field) {
    return createHash("sha256").update(reviewKey([this.root, field, this[field]])).digest("hex");
  }

  tokens() {
    return { scope: this.token("scope"), threat: this.token("threat"),
      environment: this.token("environment"), choice: this.token("choice") };
  }

  async read() {
    const next = await readProjectSettings(this.dir, this.root);
    if (!next && this.saved) throw changed();
    return next;
  }

  /** A newly found tool can make the working scope tighter than its stored predecessor.
   * Another window can restore the tool without changing the saved scope at all. */
  scopeChanged(next: Settings) {
    if (reviewKey(next.tools) !== reviewKey(this.saved?.tools)) {
      const inventory = inventoryScope(this.files, this.texts, next.scope, next.tools);
      return reviewKey(inventory.scope) !== reviewKey(this.scope);
    }
    const proposed = reviewKey(next.scope);
    return proposed !== reviewKey(this.saved?.scope) && proposed !== reviewKey(this.scope);
  }

  private frameChanged(next: Settings) {
    return next.threat !== this.threat || reviewKey(readEnvChoice(next.environment)) !== reviewKey(this.environment) ||
      this.scopeChanged(next);
  }

  async verifyFrame() {
    const next = await this.read();
    if (next && this.frameChanged(next)) throw changed();
  }

  /** Presentations can rebuild on a concurrent change. Model choice alone does not affect verdicts. */
  async refresh() {
    const next = await this.read();
    if (!next) return false;
    const rebuild = this.frameChanged(next) || reviewKey(shapeOfChoice(next.choice)) !== reviewKey(this.choice);
    this.use(next);
    return rebuild;
  }

  use(next: Settings) {
    const recompute = reviewKey(next.scope) !== reviewKey(this.saved?.scope) || reviewKey(next.tools) !== reviewKey(this.saved?.tools);
    this.saved = next;
    if (recompute) {
      const before = this.scope;
      this.inventory = inventoryScope(this.files, this.texts, next.scope, next.tools);
      if (reviewKey(this.scope) !== reviewKey(before)) this.refreshFacts();
    }
  }

  save(patch: Partial<Pick<Settings, Field>>, edit?: SettingEdit) {
    return withProjectLock(this.dir, () => this.saveLocked(patch, edit));
  }

  private checkField(key: Field, latest: Settings | null, edit?: SettingEdit) {
    if (edit && (!edit.isOpen() || edit.token !== this.token(key))) throw changed();
    if (!latest) return;
    if (key === "scope") {
      if (this.scopeChanged(latest)) throw changed();
      return;
    }
    const value = key === "choice" ? shapeOfChoice(latest.choice)
      : key === "environment" ? readEnvChoice(latest.environment) : latest.threat;
    if (reviewKey(value) !== reviewKey(this[key])) throw changed();
  }

  /** Check before creating the shared catalogue as well as when selecting it. */
  async verifyEnvironment(edit?: SettingEdit) {
    this.checkField("environment", await this.read(), edit);
  }

  /** Called with the project lock, including from classification and triage. */
  async saveLocked(patch: Partial<Pick<Settings, Field>>, edit?: SettingEdit) {
    const latest = await this.read();
    for (const key of Object.keys(patch) as Field[]) {
      if (!edit && latest && reviewKey(latest[key]) === reviewKey(patch[key])) continue;
      this.checkField(key, latest, edit);
    }
    const next: Settings = { ...(latest ?? { root: this.root, scope: null, threat: null }), ...patch };
    if (patch.scope) next.scopeEdit = randomUUID();
    // Do not restore an automatic exclusion over another window's explicit tool selection.
    if (patch.scope || !latest || !this.scopeChanged(latest)) {
      next.scope = patch.scope ?? this.scope;
      next.tools = [...new Set([...(latest?.tools ?? []), ...this.inventory.handled])];
    }
    await this.publish(next);
  }

  /** Decisions 47 and 105. The caller holds the project lock through publication. */
  async bindLanguageLocked(lang: Lang, signal: AbortSignal) {
    const latest = await this.read();
    signal.throwIfAborted();
    const bound = latest?.lang ?? this.language;
    if (bound && lang !== bound) throw new Error(S().project.languageConflict);
    // The caller has checked the dependencies of this specific prompt under
    // the same lock. Preserve independent edits, e.g. a new threat during triage.
    if (!latest?.threat || !latest.environment) throw changed();
    if (latest.lang) { this.use(latest); return; }
    try {
      await this.publish({ ...latest, lang }, signal);
    } catch {
      signal.throwIfAborted();
      throw new Error(S().project.languageFailed);
    }
  }

  private async publish(next: Settings, signal?: AbortSignal) {
    await publish(join(this.dir, "project.json"), JSON.stringify(next, null, 1), signal);
    this.use(next);
  }
}
