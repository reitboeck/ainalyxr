/**
 * Compile against the current sources, even in a clean checkout. This file is never executed.
 * A service result must supply every required field the UI reads. Extra fields are allowed.
 * readonly does not survive transport through either JSON or the desktop bridge.
 */
import type { Project } from "../../service/src/project.js";
import type * as UI from "../src/app/api.js";
import type { ReviewReads, ReviewQueries } from "@ainalyxr/core";

type Accept<Expected, Actual extends Expected> = true;
type Result<K extends keyof Project> = Project[K] extends (...args: never[]) => infer R ? Awaited<R> : unknown;
type Wire<T> = T extends object ? { -readonly [K in keyof T]: Wire<T[K]> } : T;

// The core deliberately leaves legacy run metadata and some model payloads opaque.
// Require the fields but make no claim about their contents. All other fields are checked.
type Opaque<T, K> =
  K extends "run" ? T extends UI.PointAnswerView | UI.FollowUpView | UI.SplitRun ? true : false :
  K extends "answer" ? T extends UI.Overview ? true : false :
  K extends "info" | "unseen" ? T extends NonNullable<UI.FileView["explanation"]> ? true : false :
  false;
type Display<T> = T extends object ? { -readonly [K in keyof T]: Opaque<T, K> extends true ? unknown : Display<T[K]> } : T;

type Summary = Accept<Display<UI.ProjectSummary>, Wire<Result<"summary">>>;
type FollowUp = Accept<UI.FollowUpAsk, Wire<Result<"followUpAsk">>>;
type FileView = Accept<Display<UI.FileView>, Wire<Result<"file">>>;
type Report = Accept<Display<UI.ReportData>, Wire<Result<"report">>>;
type Overview = Accept<Display<UI.Overview> | null, Wire<Result<"overview">>>;
type Fixes = Accept<Display<UI.Fixes>, Wire<Result<"fixes">>>;

type History = ReviewReads["/api/history"];
type Read<P extends keyof ReviewReads> = Awaited<ReturnType<typeof UI.readReview<P>>>;
type Query<P extends keyof ReviewQueries> = Awaited<ReturnType<typeof UI.queryReview<P>>>;
type Timeline = Accept<History, Read<"/api/history">>;
type Dismiss = Accept<UI.Summary, Query<"/api/run/dismiss">>;
type Comparison = Accept<Query<"/api/compare">, Result<"compare">>;
type TextComparison = Accept<Query<"/api/compare/file">, Result<"compareFile">>;
type Countercheck = Accept<Query<"/api/challenge/ask">, Result<"challengeAsk">>;

// Adding raw state, source text or jobs from another project must break the build.
type PresentKeys<T, K extends PropertyKey> = Extract<K, keyof T>;
type None<K extends never> = K;
type HistoryPrivacy = None<PresentKeys<NonNullable<History["state"]>, "manifest" | "result" | "assessment">>;
type NoSource = None<PresentKeys<Result<"report">["comments"][number], "token" | "text" | "estimate" | "fit">>;
type NoOtherProjects = None<PresentKeys<Result<"report">["summary"], "elsewhere" | "lang">>;

type LocalHistory = Accept<Query<"/api/support/details">, Result<"supportDetails">>;
type Sheet = Accept<Query<"/api/support/output">, Result<"questionOutput">>;
type SupportCounts = Omit<NonNullable<Result<"summary">["support"]>, "attention" | "sharing">;
type NoSummaryText = None<Exclude<SupportCounts[keyof SupportCounts], number>>;
type NoPrivateLink = None<Exclude<keyof NonNullable<UI.SupportSummary["attention"]>[number], "kind" | "id" | "decisive" | "status">>;
type ReportQuestion = Result<"report">["questions"]["current"][number];
type NoPrivateQuestion = None<Exclude<keyof ReportQuestion, "targets" | "wording">>;
type NoPrivateTarget = None<Exclude<keyof ReportQuestion["targets"][number], "kind" | "id" | "decisive" | "status">>;

// @ts-expect-error Without a cycle, the host returns a null report.
type RequiredCycle = Accept<{ report: NonNullable<UI.CycleReply["report"]> }, Read<"/api/cycles">>;
// @ts-expect-error A file request is scoped to a comparison token, never a free path.
type FreePath = Accept<Parameters<typeof UI.queryReview<"/api/compare/file">>[1], { path: string }>;
// @ts-expect-error Project data without the host's language and other jobs cannot replace the live page.
type MissingHost = Accept<UI.Summary, UI.ProjectSummary>;
