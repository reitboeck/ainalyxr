import { createHash } from "node:crypto";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  anchorLooks, anchorSections, commentSubject, estimateExplain, explainContext, explainFrame, explainPrompt,
  isExplanation, language, unexplainedRanges, type Effect, type FileEntry, type FollowUpAnchor, type LookHint,
} from "@ainalyxr/core";
import type { FollowUps, StoredExplanation, StoredOverview, StoredRun } from "./model-results.js";
import { readOverview } from "./project-overview.js";
import { publish, storedResult } from "./project-storage.js";
import { S } from "./texts/index.js";

function commentProblem(item: StoredExplanation, path: string, hash: string | undefined, context: string): "datei" | "kontext" | "unbelegt" | null {
  // Questions and adopted hints also need the version time to identify this particular comment.
  if (!item.context || typeof item.run.at !== "string" || !item.run.at.trim()) return "unbelegt";
  if (item.path !== path || item.sha256 !== hash) return "datei";
  return item.context !== context ? "kontext" : null;
}

const sha = (data: string) => createHash("sha256").update(data).digest("hex");

interface Sources {
  files: readonly FileEntry[];
  texts: ReadonlyMap<string, string>;
  imports: ReadonlyMap<string, ReadonlySet<string>>;
  importers: ReadonlyMap<string, ReadonlySet<string>>;
  fileEffects: ReadonlyMap<string, Effect[]>;
  root: string;
  state: string;
}

/** One interpretation of a file comment for the screen, report, hints and follow-ups (77, 91, 93). */
export class ProjectComments {
  constructor(private readonly dataDir: string, private readonly source: Sources) {}

  /**
   * Statements of the stored overview about a file's surroundings; claims, not facts. The
   * component is returned apart, so that it is not read back out of a text in some language.
   */
  private claims(path: string, overview: StoredOverview | null): { component: string | null; claims: string[] } {
    const a = (overview?.answer ?? {}) as Record<string, any>;
    const component = (a["L5"] ?? []).find((c: any) => (c?.dateien ?? []).includes(path))?.komponente as string | undefined;
    if (!overview || !component) return { component: null, claims: [] };
    const say = S().project.claims;
    const out: string[] = [];
    if (a["L1"]?.aussage) out.push(say.product(a["L1"].aussage));
    const task = (a["L6"] ?? []).filter((c: any) => c?.komponente === component).map((c: any) => c.aufgabe).filter(Boolean).join(" ") || null;
    out.push(say.component(component, task));
    for (const b of a["L7"]?.beziehungen ?? []) if (b?.von === component || b?.nach === component) out.push(say.relation(b.von, b.nach, b.wozu));
    for (const w of a["L7"]?.wege ?? []) if ((w?.stationen ?? []).includes(path)) out.push(say.route(w.name, w.stationen as string[]));
    return { component, claims: out };
  }

  /** Just the file-specific inputs of the comment, captured before the call starts. */
  private commentMaterial(path: string, overview: StoredOverview | null) {
    const near = {
      uses: [...(this.source.imports.get(path) ?? [])].sort(),
      usedBy: [...(this.source.importers.get(path) ?? [])].sort(),
      effects: this.source.fileEffects.get(path) ?? [],
    };
    const { component, claims } = this.claims(path, overview);
    const context = sha(JSON.stringify(explainContext({ ...near, claims })));
    return { component, claims, near, context };
  }

  private explanationFile(path: string): string {
    return `files/${sha(path).slice(0, 24)}.json`;
  }

  async read(path: string) {
    const item = await storedResult<StoredExplanation>(this.dataDir, this.explanationFile(path));
    return item?.path === path && item.run ? item : null;
  }

  /** Keep full answers only for the requested report pages. Ignore staging files and stray copies. */
  async index(overview: StoredOverview | null, hashes: ReadonlyMap<string, string>, requested?: ReadonlySet<string>) {
    const explanations: Pick<StoredExplanation, "path" | "sha256" | "run">[] = [];
    const chosen = new Map<string, StoredExplanation>();
    const explained = new Map<string, "aktuell" | "veraltet" | "unbelegt">();
    for (const name of (await readdir(join(this.dataDir, "files")).catch(() => [] as string[])).sort()) {
      if (!/^[a-f0-9]{24}\.json$/.test(name)) continue;
      const item = await storedResult<StoredExplanation>(this.dataDir, `files/${name}`);
      if (!item?.run || typeof item.path !== "string" || this.explanationFile(item.path) !== `files/${name}`) continue;
      explanations.push({ path: item.path, sha256: item.sha256, run: item.run });
      if (requested?.has(item.path)) chosen.set(item.path, item);
      const { context } = this.commentMaterial(item.path, overview);
      const reason = commentProblem(item, item.path, hashes.get(item.path), context);
      if (reason) explained.set(item.path, reason === "unbelegt" ? "unbelegt" : "veraltet");
      else if (isExplanation(this.source.texts.get(item.path) ?? "", item.answer)) explained.set(item.path, "aktuell");
    }
    return { explanations, chosen, explained };
  }

  /**
   * An entry under "look more closely" of a file's stored comment, its place checked by its quote
   * as the file view shows it (decision 77). Whether the comment is still current, the review checks.
   */
  async lookHint(path: string, index: number): Promise<LookHint> {
    const entry = this.source.files.find((f) => f.path === path);
    const text = this.source.texts.get(path);
    if (!entry || text === undefined) throw new Error(S().project.unknownFile(path));
    const stored = await this.read(path);
    const answer = (stored?.answer ?? {}) as Record<string, unknown>;
    const info = answer["datei"];
    const raw = typeof info === "object" && info !== null ? (info as Record<string, unknown>)["hinsehen"] : undefined;
    const item = Array.isArray(raw) ? raw[index] as Record<string, unknown> | undefined : undefined;
    if (!stored || stored.path !== path || typeof item !== "object" || item === null) throw new Error(S().project.hintUnknown);
    const current = stored.sha256 === entry.sha256;
    if (current && commentProblem(stored, path, entry.sha256, this.commentMaterial(path, await readOverview(this.dataDir)).context)) throw new Error(S().project.commentChanged);
    if (current && !isExplanation(text, answer)) throw new Error(S().project.hintUnknown);
    const anchored = current ? (anchorLooks(text, info) as { hinsehen: { zeile: number | null; check: LookHint["check"] }[] }).hinsehen[index] : undefined;
    return {
      path, sha256: stored.sha256, at: stored.run.at, index, text: String(item["worauf"] ?? ""),
      line: anchored?.zeile ?? null, quote: String(item["zitat"] ?? ""), check: anchored?.check ?? "not_found",
    };
  }

  async subject(anchor: Extract<FollowUpAnchor, { kind: "kommentar" }>) {
    const { path, part, index } = anchor;
    const entry = this.source.files.find((f) => f.path === path);
    const text = this.source.texts.get(path);
    const stored = await this.read(path);
    const { context } = this.commentMaterial(path, await readOverview(this.dataDir));
    if (!entry || text === undefined || !stored || commentProblem(stored, path, entry.sha256, context) || !isExplanation(text, stored.answer)) {
      throw new Error(S().project.followUp.noComment);
    }
    const subject = commentSubject(path, stored.answer, part, index);
    if (!subject) throw new Error(S().project.followUp.noPart);
    return { subject, files: [{ entry, text }], comment: { sha256: entry.sha256, at: stored.run.at } };
  }

  /** Shared with the report. Source text and sending estimates belong to the file screen alone. */
  view(entry: FileEntry, inScope: boolean, overview: StoredOverview | null, stored: StoredExplanation | null, followUps: FollowUps, material = this.commentMaterial(entry.path, overview)) {
    const path = entry.path;
    const text = this.source.texts.get(path) ?? null;
    const { component, claims, near, context } = material;
    const reason = stored && commentProblem(stored, path, text === null ? undefined : entry.sha256, context);
    const current = stored !== null && reason === null;
    const answer = (stored?.answer ?? {}) as Record<string, unknown>;
    const usable = stored !== null && (!current || isExplanation(text ?? "", answer));
    const anchored = current ? anchorSections(text ?? "", answer["abschnitte"]) : { sections: [], moved: 0, dropped: 0 };
    // Follow-up questions to this file's comments, the current one's and earlier ones' (decision 91).
    return {
      entry: { ...entry, inScope }, ...near, claims,
      component,
      explanation: stored === null || !usable ? null : {
        stale: !current, reason, run: stored.run,
        // The places under "look more closely" checked by their quote, like the explanations between the lines.
        info: current ? anchorLooks(text ?? "", answer["datei"]) : null,
        unseen: current ? answer["nicht_gesehen"] ?? [] : [],
        ...anchored, open: current ? unexplainedRanges(text ?? "", anchored.sections) : [],
      },
      followUps: followUps.items.filter((x) => x.anchor.kind === "kommentar" && x.anchor.path === path), followUpsError: followUps.error,
    };
  }

  /** Include the project and prompt state in a confirmation, independently of long-term staleness. */
  private token(entry: FileEntry, context: string) {
    return sha(JSON.stringify([this.source.root, language(), this.source.state, entry.path, entry.sha256, context]));
  }

  file(entry: FileEntry, inScope: boolean, overview: StoredOverview | null, stored: StoredExplanation | null, followUps: FollowUps) {
    const { path } = entry;
    const material = this.commentMaterial(path, overview);
    const view = this.view(entry, inScope, overview, stored, followUps, material);
    const frame = explainFrame({ state: this.source.state, path, lines: entry.lines, ...material.near, claims: material.claims });
    const estimate = estimateExplain(entry.bytes, entry.lines, Buffer.byteLength(frame, "utf8"));
    return { ...view, text: this.source.texts.get(path) ?? null, estimate, token: this.token(entry, material.context) };
  }

  async prepare(entry: FileEntry, text: string) {
    const { claims, near, context } = this.commentMaterial(entry.path, await readOverview(this.dataDir));
    const prompt = explainPrompt({ state: this.source.state, file: { entry, text }, ...near, claims });
    const estimate = estimateExplain(entry.bytes, entry.lines, Buffer.byteLength(prompt, "utf8") - entry.bytes);
    return { prompt, claims, context, estimate, token: this.token(entry, context) };
  }

  async store(path: string, hash: string, context: string | null, answer: unknown, runInfo: StoredRun): Promise<void> {
    if (!isExplanation(this.source.texts.get(path) ?? "", answer)) throw new Error(S().project.noAnchoredComment);
    const stored: StoredExplanation = { path, sha256: hash, ...(context ? { context } : {}), answer, run: runInfo };
    await publish(join(this.dataDir, this.explanationFile(path)), JSON.stringify(stored));
  }

  async import(path: string, answer: unknown, run: StoredRun) {
    const entry = this.source.files.find((f) => f.path === path);
    if (!entry) throw new Error(S().project.unknownFile(path));
    // A client envelope contains the answer, not the context of its original prompt.
    await this.store(path, entry.sha256, null, answer, run);
  }
}
