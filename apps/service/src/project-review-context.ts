import { createHash } from "node:crypto";
import {
  guidancePoints, guidanceShift, readsImports, requirementLines, reviewBasis, reviewKey,
  type Choice, type EnvChoice, type EnvSnapshot, type Limits, type Part, type ReviewInput, type StoredReview,
} from "@ainalyxr/core";
import type { StoredOverview } from "./model-results.js";
import type { Threat } from "./project.js";
import type { ProjectClassification } from "./project-classification.js";
import type { projectFacts } from "./project-facts.js";
import { absent, type Missing } from "./project-files.js";
import type { ProjectGuidance } from "./project-guidance.js";
import { readOverview } from "./project-overview.js";
import type { ProjectOverviewCalls } from "./project-overview-calls.js";
import type { ProjectScope } from "./project-scope.js";
import type { StateFacts, WorkingReview } from "./project-state.js";
import { checkDivision, type CheckMaterial } from "./review-questions.js";

const sha = (text: string) => createHash("sha256").update(text).digest("hex");

interface Sources {
  root: string;
  dataDir: string;
  state: string;
  git: string | null;
  readAt: string;
  selection: ProjectScope;
  gaps: Missing[];
  facts: ReturnType<typeof projectFacts>;
  threat: Threat | null;
  envChoice: EnvChoice | null;
  choice: Choice;
  limits: Limits;
  standard: ProjectGuidance;
  classification: ProjectClassification;
  overviews: ProjectOverviewCalls;
}

/** One calculation for display, questions, review writes and historical states.
 * A summary supplies its own overview and division instead of reading either twice. */
export class ProjectReviewContext {
  constructor(readonly source: Sources) {}

  async read(stored: StoredReview | null, overview: StoredOverview | null, parts?: readonly Part[]) {
    const context = this.classificationContext(overview);
    const { env, classification } = await this.source.classification.read(overview, context);
    const input = overview && classification ? await this.reviewInputOf(overview, classification, env.snapshot, stored, parts) : null;
    const working: WorkingReview = {
      input, overviewAt: overview?.run.at ?? null, catalogueHash: env.snapshot?.hash ?? null,
      basis: this.reviewToken(overview, classification, env.snapshot, input),
    };
    return { context, env, classification, working };
  }

  async working(stored: StoredReview): Promise<WorkingReview> {
    return (await this.read(stored, await readOverview(this.source.dataDir))).working;
  }

  classificationContext(overview: StoredOverview | null, files = this.source.overviews.overviewFiles()) {
    const { selection, state, facts, threat, envChoice } = this.source;
    return {
      coverage: files.counts(overview), guidanceFiles: [...files.guidance],
      code: selection.sources,
      state, readings: facts.readings, threat, envChoice,
    };
  }

  private async reviewInputOf(overview: StoredOverview, classification: ReviewInput["classification"], environment: EnvSnapshot | null, stored: StoredReview | null, parts?: readonly Part[]): Promise<ReviewInput> {
    const { selection, facts, standard, choice, overviews, limits } = this.source;
    const sources = selection.sources;
    const guidance = [...selection.guide];
    const codeFiles = selection.code;
    const code = codeFiles.map((f) => f.path);
    // The statements of the accepted guidance are points too (stage 2); a split that cannot be read adds none, and says so at GD0.
    const split = standard.view(classification.need === "hoch" ? "hoch" : "normal");
    const docsOut = stored?.docsOut ?? {};
    const now = new Map(selection.files.map((f) => [f.path, f.sha256]));
    const gaps = new Set(this.source.gaps.filter((g) => g.reason !== "missing").map((g) => g.path));
    if (stored?.tracking) {
      const paths = new Set(stored.findings.flatMap((f) => f.from ? [f.from.path] : Object.keys(f.cited ?? {})));
      for (const path of paths) {
        if (!now.has(path) && !gaps.has(path) && !await absent(this.source.root, path)) gaps.add(path);
      }
    }
    const statements = split ? guidancePoints(split) : [];
    const guidanceAcceptedAt = split?.current ? split.accepted?.at ?? null : null;
    // The requirements go along with some rounds; the groups are cut so that they fit with them (decision 90).
    const extra = guidanceAcceptedAt && statements.length > 0 ? Buffer.byteLength(requirementLines(statements), "utf8") : 0;
    return {
      classification, readings: facts.readings, relations: facts.relations,
      importsRead: sources.length > 0 && sources.every((f) => readsImports(f.language)),
      unresolvedImports: facts.unresolvedImports,
      gaps: [...gaps],
      guidanceCut: standard.files().filter((g) => g.text !== selection.texts.get(g.entry.path)).map((g) => g.entry.path),
      overview: overview.answer, now,
      // What goes along now: code in scope and the guidance of decision 86.
      scoped: [...code, ...guidance], guidance, state: this.source.state,
      statements, guidanceAcceptedAt,
      ...reviewBasis(classification, environment, facts.readings, statements, !!guidanceAcceptedAt, sha),
      overviewShift: guidanceShift(overview.files, guidance, new Set(code)),
      docs: selection.documentation(docsOut),
      division: await checkDivision(codeFiles, overviews.sharedBytes(), extra, choice.provider, limits,
        async () => parts ?? (await overviews.plannedParts()).parts),
    };
  }

  checkMaterial(input: ReviewInput | null): CheckMaterial {
    const { selection, standard, overviews } = this.source;
    const selected = new Set(input?.docs?.files);
    const docs = selection.files.filter((f) => selected.has(f.path)).map((entry) => ({ entry, text: selection.texts.get(entry.path) ?? "" }));
    return { code: overviews.code(), guidance: standard.files(), guidanceNote: standard.note(), docs };
  }

  /** Bind a verdict to the effective selection and accepted points. The editable GD0
   * draft has its own write protection and is not part of this key (decision 103). */
  private reviewToken(overview: StoredOverview | null, c: ReviewInput["classification"] | null,
    env: EnvSnapshot | null, input: ReviewInput | null): string {
    const { root, selection, gaps, threat, envChoice } = this.source;
    return sha(reviewKey([root, selection.files.map((f) => [f.path, f.sha256]), gaps, selection.scope,
      threat, envChoice, env?.hash, selection.basis, overview?.run.at, overview?.files, overview?.answer, c?.answersHash, c?.fixed,
      input?.guidanceAcceptedAt, input?.statements, input?.criteria, input?.docs?.files,
      input?.division?.map((group) => [group.name, group.files])]));
  }

  stateFacts(stored: StoredReview): StateFacts {
    const { selection, facts, readAt, git, gaps, envChoice, threat } = this.source;
    return {
      guide: selection.guide, scoped: selection.scoped, files: selection.files, readable: (path) => selection.texts.has(path),
      docs: selection.documentation(stored.docsOut ?? {}).files, scope: selection.scope,
      readAt, git, gaps,
      frame: { environment: envChoice, threat },
      readings: facts.readings, relations: facts.relations, effects: facts.effects, unresolved: facts.unresolvedImports.length,
    };
  }
}
