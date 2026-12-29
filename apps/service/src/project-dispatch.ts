import { createHash } from "node:crypto";
import {
  fits, forProvider, language, limitsOf, readChoice, secretsIn,
  type Choice, type Estimate, type InputMaterial, type Part, type ReviewInput, type SecretHit,
} from "@ainalyxr/core";
import type { CheckQuestion } from "./review-questions.js";
import type { Connectors } from "./connectors.js";
import type { OverviewFiles } from "./project-overview.js";
import type { ProjectScope } from "./project-scope.js";
import { S } from "./texts/index.js";

/** A call was stopped before anything left the machine, and the user may release it. */
export class Held extends Error {
  constructor(readonly hits: readonly SecretHit[], readonly key: string, readonly estimate: Estimate) {
    super(S().project.held(hits.slice(0, 5).map((h) => `${h.file}:${h.line} (${h.pattern})`), Math.max(0, hits.length - 5)));
  }
}

/** Bind a confirmation to its project and inputs. Only the digest leaves the service. */
export function dispatchKey(...values: unknown[]): string {
  return createHash("sha256").update(JSON.stringify(values)).digest("hex");
}

/** Changes to another group's answer must not invalidate an independent waiting question. */
export function checkKey(question: CheckQuestion) {
  return dispatchKey(question.prompt, question.origin.cycleId, question.group?.name,
    question.sent.map(({ entry }) => [entry.path, entry.sha256]),
    question.asked.map((point) => [point, question.criteria?.[point]]));
}

export function confirmDispatch(expected: string | undefined, current: string) {
  if (expected !== undefined && expected !== current) throw new Error(S().project.dispatchChanged);
}

export class ProjectDispatch {
  constructor(
    private readonly root: string,
    private readonly connectors: Connectors,
    private readonly frame: () => { threat: boolean; environment: boolean },
  ) {}

  limits(choice: Choice) {
    return limitsOf(choice, this.connectors.models());
  }

  /** A provider search may replace the model list while a job waits. */
  recipient(choice: Choice) {
    const models = this.connectors.models();
    if (!readChoice(choice, models)) throw new Error(S().project.modelUnavailable(choice.model));
    return dispatchKey(choice.provider, choice.model, choice.effort, limitsOf(choice, models));
  }

  overview(selection: ProjectScope, state: string, note: string) {
    return dispatchKey(this.root, language(), state, selection.files, selection.scope,
      selection.code.map((f) => f.path), [...selection.guide], note);
  }

  parts(base: string, parts: readonly Part[]) {
    return dispatchKey("parts", base, parts.map((p) => [p.name, p.content, p.files.map((f) => f.path)]));
  }

  synthesis(base: string, results: Awaited<ReturnType<OverviewFiles["partResults"]>>) {
    return dispatchKey("synthesis", base, results.map((r) => [r.part.name, r.status, r.stored?.answer]));
  }

  checks(basis: string, input: ReviewInput | null, cycle?: string) {
    return dispatchKey("check", this.root, language(), basis, cycle, input?.criteria, input?.division, input?.docs?.files);
  }

  /**
   * Blocks a call before anything leaves the machine. Only the hits can be released, and only
   * the ones the user has seen: the key covers them, the texts they stand in, the call and the recipient.
   * What cannot be released is refused first, so that no release is asked for in vain.
   * Returns the released hits.
   */
  guard(what: readonly [string, unknown, ...unknown[]], files: { path: string; text: string }[], unscaled: Estimate, choice: Choice, release: string | null, material: InputMaterial = "code"): readonly SecretHit[] {
    // Held against the model as the chosen provider counts (decision 64).
    const estimate = forProvider(unscaled, choice.provider, material);
    if (!this.frame().threat) throw new Error(S().project.threatFirst);
    // What the review is held for is set before anything is asked; "not known yet" is an answer, no answer is none.
    if (!this.frame().environment) throw new Error(S().project.environmentFirst);
    if (!readChoice(choice, this.connectors.models())) throw new Error(S().project.modelUnavailable(choice.model));
    const fit = fits(estimate, this.limits(choice));
    if (fit === "input_too_large") throw new Error(S().project.inputTooLarge);
    if (fit === "output_too_large") throw new Error(S().project.outputTooLarge);
    const found = files.map((f) => ({ text: f.text, hits: secretsIn(f.path, f.text) })).filter((f) => f.hits.length > 0);
    if (found.length === 0) return [];
    const hits = found.flatMap((f) => f.hits);
    const key = dispatchKey(this.root, language(), what, choice.provider, choice.model, choice.effort, hits, found.map((f) => dispatchKey(f.text)));
    if (release !== key) throw new Held(hits, key, estimate);
    return hits;
  }
}
