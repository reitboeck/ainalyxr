import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  anchorKey, emptyFollowUps, estimateFollowUp, findingSubject, followUpPrompt, followUpView, historyAt,
  readAnchor, readFollowUpAnswer, readFollowUps, readQuestion, reviewOf, withFollowUp, parseAnswer,
  type FileEntry, type FollowUpAnchor, type ReviewInput,
  type StoredFollowUps, type StoredReview,
} from "@ainalyxr/core";
import type { FollowUps, StoredExplanation, StoredRun } from "./model-results.js";
import type { ProjectComments } from "./project-comments.js";
import { publish, withProjectLock } from "./project-storage.js";
import { S } from "./texts/index.js";

export function questionAt(anchorIn: unknown, questionIn: unknown) {
  const anchor = readAnchor(anchorIn);
  if (!anchor) throw new Error(S().project.followUp.anchor);
  return { anchor, question: readQuestion(questionIn), key: anchorKey(anchor) };
}

interface Sources {
  files: readonly FileEntry[];
  texts: ReadonlyMap<string, string>;
  root: string;
  state: string;
  comments: ProjectComments;
  currentReview(): Promise<{ current: StoredReview; input: ReviewInput | null }>;
}

/** Questions at comments and findings share history, but have different sources (decision 91). */
export class ProjectFollowUps {
  constructor(private readonly dataDir: string, private readonly source: Sources) {}

  private get followUpFile(): string {
    return join(this.dataDir, "rueckfragen.json");
  }

  /** None when there is no file yet. A file that is there and not readable is refused, never taken as empty or overwritten. */
  private async read(): Promise<StoredFollowUps> {
    let text: string;
    try {
      text = await readFile(this.followUpFile, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyFollowUps();
      throw new Error(S().project.followUp.unreadable);
    }
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new Error(S().project.followUp.malformed);
    }
    return readFollowUps(raw);
  }

  /** Follow-ups for a file or the whole project, with the reason when the file cannot be read. */
  async views(explanations: readonly Pick<StoredExplanation, "path" | "sha256" | "run">[], file?: string): Promise<FollowUps> {
    try {
      const stored = await this.read();
      const now = new Map(this.source.files.map((f) => [f.path, f.sha256]));
      const comments = new Map(explanations.map((e) => [e.path, { sha256: e.sha256, at: e.run.at }]));
      const items = file === undefined ? stored.items : stored.items.filter((x) => x.anchor.kind === "kommentar" && x.anchor.path === file);
      return { items: items.map((x) => followUpView(x, now, (path) => comments.get(path) ?? null)), error: null };
    } catch (error) {
      return { items: [], error: (error as Error).message };
    }
  }

  /**
   * What a follow-up question at a place sends: the statement asked about, the earlier questions
   * there with their answers, the question, and the files. For a comment, the file it comments, as
   * long as the comment is the current one; for a finding, the files of its cited places, as long
   * as none has changed since its answer. Refused with the reason otherwise; nothing is sent.
   */
  async prepare({ anchor, question, key }: ReturnType<typeof questionAt>) {
    const material = anchor.kind === "kommentar"
      ? await this.source.comments.subject(anchor) : await this.finding(anchor);
    const { subject, files, comment } = material;
    const history = historyAt(await this.read(), anchor, comment);
    const prompt = followUpPrompt({ state: this.source.state, subject, history, question, files });
    const bytes = files.reduce((n, f) => n + f.entry.bytes, 0);
    const lines = files.reduce((n, f) => n + f.entry.lines, 0);
    const estimate = estimateFollowUp(bytes, lines, Buffer.byteLength(prompt, "utf8") - bytes);
    const token = createHash("sha256").update(JSON.stringify([this.source.root, key, comment])).update(prompt).digest("hex");
    const preview = {
      ...("environment" in material ? { environment: material.environment } : {}),
      key, token, subject, files: files.map((f) => ({ path: f.entry.path, lines: f.entry.lines })),
      history: history.sent.length, omitted: history.omitted, estimate,
    };
    const asked = [question, ...history.sent.flatMap((x) => [x.question, x.answer.text])].join("\n");
    const checked = [
      ...files.map(({ entry, text }) => ({ path: entry.path, text })),
      { path: S().project.followUp.questionSource, text: asked },
      { path: S().project.followUp.subjectSource, text: subject.join("\n") },
    ];
    return { prompt, files, comment, preview, checked, anchor, question };
  }

  private async finding(anchor: Extract<FollowUpAnchor, { kind: "befund" }>) {
    const say = S().project.followUp;
    const { current, input } = await this.source.currentReview();
    if (!input || input.classification.fixed === null) throw new Error(say.notFixed);
    const view = reviewOf(current, input);
    const finding = view.findings.find((f) => f.id === anchor.finding);
    if (!finding) throw new Error(say.noFinding);
    const point = view.points.find((p) => p.id === finding.point);
    if (!point) throw new Error(say.noPoint(finding.point));
    if (finding.stale) throw new Error(say.stale);
    const subject = findingSubject(point, finding);
    const paths = [...new Set(finding.places.map((p) => p.path))];
    const files = this.source.files.filter((f) => paths.includes(f.path) && this.source.texts.has(f.path)).map((entry) => ({ entry, text: this.source.texts.get(entry.path) ?? "" }));
    return { subject, files, comment: undefined, ...(point.group === "EN" ? { environment: { id: point.id, text: point.question } } : {}) };
  }

  /** Only the read-modify-write is serialized across anchors, windows and hosts. */
  async store(m: Awaited<ReturnType<ProjectFollowUps["prepare"]>>, text: string, run: StoredRun) {
    const answer = readFollowUpAnswer(parseAnswer(text), new Map(m.files.map((f) => [f.entry.path, f.text])));
    const item = {
      anchor: m.anchor, question: m.question, answer, at: new Date().toISOString(),
      files: Object.fromEntries(m.files.map((f) => [f.entry.path, f.entry.sha256])),
      ...(m.comment ? { comment: m.comment } : {}), run,
    };
    await withProjectLock(this.dataDir, async () => {
      const next = readFollowUps(withFollowUp(await this.read(), item));
      await publish(this.followUpFile, JSON.stringify(next));
    });
  }
}
