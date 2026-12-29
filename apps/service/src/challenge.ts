import { createHash } from "node:crypto";
import { challengePrompt, challengeScope, estimateFollowUp, reviewKey, reviewOf, type FileEntry, type PromptFile } from "@ainalyxr/core";
import { originOf, type QuestionContext } from "./review-questions.js";
import { projectId } from "./store.js";
import { S } from "./texts/index.js";

const digest = (text: string) => createHash("sha256").update(text).digest("hex");

/** Prepare from the same material for the preview and the confirmed call. Never accept
 * prompt text, citations, files or a model's alleged conclusion from the renderer. */
export function prepareChallenge(finding: string, ctx: QuestionContext, root: string,
  sources: readonly FileEntry[], texts: ReadonlyMap<string, string>, guidance: readonly PromptFile[]) {
  const { current, entries, input, basis } = ctx;
  const say = S().project.followUp;
  if (!input?.classification.fixed) throw new Error(say.notFixed);
  const review = reviewOf(current, input);
  const f = review.findings.find((x) => x.id === finding);
  if (!f) throw new Error(say.noFinding);
  const point = review.points.find((p) => p.id === f.point);
  if (!point) throw new Error(say.noPoint(f.point));
  const scope = challengeScope(f, point, input, entries);
  const { paths, subject, context, cut, omitted } = scope;
  const guides = new Set(input.guidance);
  const byPath = new Map(sources.map((entry) => [entry.path, entry]));
  const byGuide = new Map(guidance.map((file) => [file.entry.path, file]));
  const sent = paths.map((path) => {
    const entry = byPath.get(path);
    const text = scope.guidance && guides.has(path) ? byGuide.get(path)?.text : texts.get(path);
    if (!entry || text === undefined || input.now.get(path) !== entry.sha256) throw new Error(say.stale);
    return { entry, text };
  });
  const files = Object.fromEntries(sent.map(({ entry }) => [entry.path, entry.sha256]));
  const prompt = challengePrompt(subject, sent);
  const bytes = sent.reduce((sum, f) => sum + Buffer.byteLength(f.text), 0);
  const lines = sent.reduce((sum, f) => sum + f.text.split("\n").length, 0);
  const estimate = estimateFollowUp(bytes, lines, Buffer.byteLength(prompt) - bytes);
  const target = { finding, n: f.n, point: f.point };
  const origin = originOf(ctx);
  // A confirmation binds the exact revision. An answer can remain applicable across unrelated writes.
  const key = digest(JSON.stringify([target, context, files, prompt]));
  const token = digest(reviewKey([root, basis, origin.revision, origin.cycleId, key]));
  return { kind: "challenge" as const, ...(point.group === "EN" ? { environment: { id: point.id, text: point.question } } : {}), origin, sent, files, context, target, key, token, prompt, subject, estimate, cut, omitted };
}

export type ChallengeQuestion = ReturnType<typeof prepareChallenge>;

/** Only the fields shown for confirmation may cross the host boundary. */
export function challengePreview(root: string, question: ChallengeQuestion) {
  const { target, token, estimate, files, cut, omitted, origin } = question;
  return { ...target, ...(question.environment !== undefined ? { environment: question.environment } : {}), token, estimate, files: Object.keys(files), cut, omitted,
    revision: origin.revision, project: projectId(root) };
}
