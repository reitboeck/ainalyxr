import { createHash } from "node:crypto";
import {
  COVERAGE_TARGET, historicalReview, language, readsImports, reviewAssessment, reviewKey,
  type Effect, type FileEntry, type Readings, type Relation, type ReviewEntry, type ReviewInput,
  type ReviewState, type StoredReview,
} from "@ainalyxr/core";
import { evidenceAt } from "./review-store.js";

export interface WorkingReview {
  input: ReviewInput | null;
  basis: string;
  catalogueHash: string | null;
  overviewAt: string | null;
}

/** Facts from one open project. No source text is needed to assemble a state. */
export interface StateFacts {
  files: readonly FileEntry[];
  readable(path: string): boolean;
  scoped: readonly FileEntry[];
  guide: ReadonlySet<string>;
  docs: string[];
  scope: ReviewState["manifest"]["scope"];
  readAt: string;
  git: string | null;
  gaps: ReviewState["manifest"]["gaps"];
  frame: Omit<ReviewState["frame"], "catalogueHash">;
  relations: Relation[];
  effects: Effect[];
  unresolved: number;
  readings: Readings;
}

type StateMeta = Pick<ReviewState, "project" | "id" | "at" | "name" | "revision" | "trigger" | "pending">;

/** Saved states and the transient comparison endpoint use the same evidence and assessment. */
export function reviewSnapshot(
  next: StoredReview, { input, catalogueHash, overviewAt }: WorkingReview, facts: StateFacts,
  entries: readonly ReviewEntry[], meta: StateMeta,
): ReviewState {
  const { guide, scoped } = facts;
  const selected = new Set(scoped);
  return {
    ...meta, rules: 1, lang: language(),
    details: {
      relations: facts.relations, effects: facts.effects, unresolved: facts.unresolved,
      blind: [...new Set(scoped.filter((f) => f.kind === "code" && !readsImports(f.language)).map((f) => f.ext))].sort(),
      packages: [...facts.readings.notReadPackageFiles,
        ...facts.readings.unreadablePackageFiles.map((path) => ({ path, why: "unreadable" }))],
      tests: [...facts.readings.testReading?.scoped ?? []].sort(),
      classification: input?.classification.rows.map((r) => ({ id: r.id, valueHash: createHash("sha256").update(reviewKey(r.value)).digest("hex"), status: r.status })) ?? null,
      fixedAt: input?.classification.fixed?.at ?? null,
      coverage: input ? input.classification.environment?.coverage ?? COVERAGE_TARGET : null,
    },
    manifest: {
      readAt: facts.readAt, git: facts.git, scope: facts.scope, guidance: [...guide].sort(),
      docs: facts.docs.slice().sort(), gaps: facts.gaps,
      files: facts.files.map((f) => ({ path: f.path, sha256: f.sha256, readable: facts.readable(f.path),
        kind: guide.has(f.path) ? "guidance" : f.kind === "guidance" ? "text" : f.kind, selected: selected.has(f) })),
    },
    frame: { ...facts.frame, catalogueHash }, overviewAt,
    assessment: reviewAssessment(next, input), result: historicalReview(next, evidenceAt(entries)),
  };
}
