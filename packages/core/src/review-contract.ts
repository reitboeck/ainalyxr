/**
 * Public review data. Derive projections from the core functions that create them.
 * The history endpoint returns a state summary, never the stored state or a journal.
 */
import type { HostContext, JobList, ProjectCalls, ReportCall, RunRequest, UsageTotals } from "./call-contract.js";
import type { compareStates } from "./comparison.js";
import type { CycleAction } from "./cycle-data.js";
import type { CycleReport } from "./cycle-report.js";
import type { cycleLog, cycleView } from "./cycles.js";
import type { ReviewChange } from "./review.js";
import type { findingHistory, stateSummary } from "./review-history.js";
import type { PromptTemplate } from "./templates.js";
import type { SupportSummary, SupportDetails, PublicQuestion } from "./review-support.js";
import type { Estimate } from "./types.js";

export type { ClassificationPoint } from "./classification.js";
export type { ChallengeView } from "./challenge.js";
export type { Proof, CycleAction } from "./cycle-data.js";
export type { CycleReport } from "./cycle-report.js";
export type { Basis, Deviation, FindingPlace, FindingVerdict, FindingView, ReviewChange, Source, UserVerdict, Verdict } from "./review.js";

export interface ReviewBasis { project: string; revision: number; basis: string }
export interface WriteRequest extends ReviewBasis { operation: string }
export type ReviewStateInfo = ReturnType<typeof stateSummary>;
export interface ReviewHistory extends ReviewBasis {
  legacy: boolean;
  error: string | null;
  states: ReviewStateInfo[];
}
export interface FindingHistory {
  effects?: PublicQuestion[];
  project: string;
  revision: number;
  state: ReviewStateInfo | null;
  findings: ReturnType<typeof findingHistory>;
}

export type CycleView = NonNullable<ReturnType<typeof cycleView>>;
export type Observation = CycleView["findings"][number];
export type CycleLog = ReturnType<typeof cycleLog>[number];
export interface ReviewSection {
  support?: SupportSummary;
  /** Basis of the first read, only when this response was rebuilt after a concurrent change. */
  rebuiltFrom?: ReviewBasis;
  history: ReviewHistory;
  cycle: CycleView | null;
  cycles: CycleLog[];
  cycleReport: CycleReport | null;
}
/** Shared fields of the current service. Older versions can omit history in the UI. */
export interface ProjectSection extends ProjectCalls, ReviewSection { state: string }
export interface LiveSection extends ProjectSection, HostContext {}
/** Historical hosts may omit the four fields of ReviewSection. */
type CompatibleProject = ProjectCalls & { state: string } & Partial<ReviewSection>;
export interface ReportCheck extends ReviewBasis { token: string; files: string[]; cycle: string | null }
export interface QuestionOutput { error?: string; current: PublicQuestion[]; cycle: PublicQuestion[] }
export interface ReportSection<Project extends CompatibleProject = ProjectSection> {
  made: string;
  /** A concurrent rebuild (103) is readable but requires a fresh output request (109). */
  printCheck: ReportCheck | null;
  questions: QuestionOutput;
  summary: Project;
  formerParts: number;
  prompts: PromptTemplate[];
  calls: ReportCall[];
  left: string[];
  usage: UsageTotals;
}

export interface CycleReply<Live = LiveSection> extends ReviewBasis { report: CycleReport | null; refreshed?: Live }

export type Comparison = NonNullable<ReturnType<typeof compareStates>> & {
  project: string; revision: number; token: string;
};
export type ComparedFile = Comparison["files"][number];
export type ComparedPoint = Comparison["points"][number];
type Problem = "missing" | "noGit" | "mismatch" | "unreadable" | "large" | "excluded" | "absent";
type PageSource = "git" | "folder" | "working";
export interface ComparisonPage { source: PageSource; problem: Problem | null; text: string | null; encoding: string; endings: string }

export interface TextComparison {
  left: ComparisonPage; right: ComparisonPage; path: string; language: string; formatOnly: boolean;
}

export interface ChallengeAsk {
  environment?: { id: string; text: string };
  project: string; revision: number; finding: string; n: number; point: string; token: string;
  estimate: Estimate; files: string[]; cut: readonly string[]; omitted: string[];
}

/** The renderer chooses the route. Both the request and response types follow from it. */
export interface ReviewReads<
  Live extends CompatibleProject & HostContext = LiveSection,
  Report extends ReportSection<CompatibleProject> = ReportSection,
> {
  "/api/project": Live | null;
  "/api/report": Report;
  "/api/history": FindingHistory;
  "/api/states": ReviewHistory;
  "/api/cycles": CycleReply<Live>;
  "/api/jobs": JobList | null;
}
export interface ReviewQueries<Live extends CompatibleProject & HostContext = LiveSection> {
  "/api/run/dismiss": { body: { id: string }; result: Live };
  "/api/run": { body: RunRequest; result: { id: string } };
  "/api/support/details": { body: ReviewBasis; result: SupportDetails };
  "/api/support/output": { body: ReviewBasis & { cycle: string | null }; result: QuestionOutput };
  "/api/report/check": { body: ReportCheck; result: { root: string } };
  "/api/compare": { body: ReviewBasis & { left: string; right: string | null }; result: Comparison };
  "/api/compare/file": { body: { token: string; file: number; folders?: [string, string] }; result: TextComparison };
  "/api/challenge/ask": { body: { finding: string }; result: ChallengeAsk };
}
export interface ReviewWrites {
  "/api/support": { change: import("./review-support.js").SupportCommand };
  "/api/states": { name: string };
  "/api/review": { change: ReviewChange };
  "/api/cycles": { action: CycleAction };
}
