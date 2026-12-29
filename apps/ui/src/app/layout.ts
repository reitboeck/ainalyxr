import type { FileView, LayerCheck, Overview, Summary } from "./api.js";
import { T } from "./i18n/index.js";

/**
 * The frame of the app: the code stays in the middle, everything else is a tool window on
 * the left, the right or below that opens and closes. Which ones are open and how large
 * they are is the user's and is kept; nothing here decides what is analysed.
 */

export type LeftWin = "files" | "scope" | "outline";
export type RightWin = "about" | "map" | "follow";
export type BottomWin = "jobs" | "msgs" | "breaks";
export interface Layout {
  left: LeftWin | null; right: RightWin | null; bottom: BottomWin | null;
  leftWidth: number; rightWidth: number; bottomHeight: number;
  /** The user closed the right side; opening a file then leaves it closed. */
  rightClosed: boolean;
  /**
   * The column of the reviewer's notes beside a file (decision 51): null follows the
   * file (open when it has notes), true is opened and false closed by the user, and both stay.
   */
  notes: boolean | null;
  notesWidth: number;
}
export const DEFAULT_LAYOUT: Layout = { left: "files", right: null, bottom: null, leftWidth: 280, rightWidth: 340, bottomHeight: 210, rightClosed: false, notes: null, notesWidth: 300 };

const LEFT: readonly unknown[] = ["files", "scope", "outline"];
const RIGHT: readonly unknown[] = ["about", "map", "follow"];
const BOTTOM: readonly unknown[] = ["jobs", "msgs", "breaks"];
const clamp = (n: number, low: number, high: number) => Math.round(Math.min(Math.max(n, low), Math.max(low, high)));
const size = (value: unknown, fallback: number, low: number, high: number) => (typeof value === "number" && Number.isFinite(value) ? clamp(value, low, high) : fallback);

/** What was stored may be old or damaged; anything unknown falls back to the default. */
export function readLayout(text: string | null): Layout {
  let raw: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(text ?? "{}");
    if (typeof parsed === "object" && parsed !== null) raw = parsed as Record<string, unknown>;
  } catch { /* the default */ }
  const one = <T>(value: unknown, allowed: readonly unknown[], fallback: T | null): T | null => (value === null ? null : allowed.includes(value) ? (value as T) : fallback);
  return {
    left: one<LeftWin>(raw["left"], LEFT, DEFAULT_LAYOUT.left), right: one<RightWin>(raw["right"], RIGHT, null), bottom: one<BottomWin>(raw["bottom"], BOTTOM, null),
    leftWidth: size(raw["leftWidth"], DEFAULT_LAYOUT.leftWidth, 180, 900), rightWidth: size(raw["rightWidth"], DEFAULT_LAYOUT.rightWidth, 220, 900),
    bottomHeight: size(raw["bottomHeight"], DEFAULT_LAYOUT.bottomHeight, 100, 900), rightClosed: raw["rightClosed"] === true,
    notes: raw["notes"] === true || raw["notes"] === false ? raw["notes"] : null, notesWidth: size(raw["notesWidth"], DEFAULT_LAYOUT.notesWidth, 220, 900),
  };
}

/** One window per side: its button opens it, closes it, or replaces the one that is open there. */
export function toggled(layout: Layout, side: "left" | "right" | "bottom", win: LeftWin | RightWin | BottomWin): Layout {
  const next = layout[side] === win ? null : win;
  return { ...layout, [side]: next, ...(side === "right" ? { rightClosed: next === null } : {}) };
}

/** Shows a window wherever it was asked for from outside (the View menu); it never closes one. */
export function shown(layout: Layout, side: "left" | "right" | "bottom", win: LeftWin | RightWin | BottomWin): Layout {
  return { ...layout, [side]: win, ...(side === "right" ? { rightClosed: false } : {}) };
}

const WINDOWS = { left: ["files", "scope", "outline"], right: ["about", "map", "follow"], bottom: ["jobs", "msgs", "breaks"] } as const;

/**
 * A window named by the desktop's View menu as "win:<side>:<window>"; null for anything else.
 * The ids are the same as those the desktop's menu sends (apps/desktop/src/contract.ts, MENU_ITEMS).
 */
export function menuWindow(item: string): { side: "left" | "right" | "bottom"; win: LeftWin | RightWin | BottomWin } | null {
  const [head, side, win] = item.split(":");
  if (head !== "win" || (side !== "left" && side !== "right" && side !== "bottom")) return null;
  return (WINDOWS[side] as readonly string[]).includes(win ?? "") ? { side, win: win as LeftWin | RightWin | BottomWin } : null;
}

/** Whether the notes column stands beside the file in front: as the user set it, else when the file has notes. */
export function notesShown(layout: Layout, fileInFront: boolean, fileHasNotes: boolean): boolean {
  return fileInFront && (layout.notes ?? fileHasNotes);
}

/**
 * The middle keeps at least half of the room, whatever is dragged. `notesShown`: whether the notes
 * column stands there now, since it takes room only beside a file.
 */
export function resized(layout: Layout, side: "left" | "right" | "bottom" | "notes", value: number, room: { width: number; height: number }, notesShown = false): Layout {
  if (side === "bottom") return { ...layout, bottomHeight: clamp(value, 100, room.height * 0.7) };
  const widths = { left: layout.left ? layout.leftWidth : 0, right: layout.right ? layout.rightWidth : 0, notes: notesShown ? layout.notesWidth : 0 };
  const other = Object.entries(widths).filter(([key]) => key !== side).reduce((sum, [, width]) => sum + width, 0);
  const width = clamp(value, side === "left" ? 180 : 220, room.width * 0.5 - other / 2);
  return side === "left" ? { ...layout, leftWidth: width } : side === "right" ? { ...layout, rightWidth: width } : { ...layout, notesWidth: width };
}

export interface Step {
  key: "read" | "frame" | "triage" | "overview" | "classify" | "review" | "close"; label: string; state: "done" | "now" | "open" | "stale" | "skipped"; note: string;
  /** What the pill says besides its name, e.g. " (veraltet)". */
  mark: string;
}
/**
 * Where the review stands, from what is stored. Reading single files in depth is not a step:
 * the classification that follows builds on the overview alone, and nothing says how many
 * files would have to be explained.
 */
export function steps(s: Pick<Summary, "totals" | "plan" | "overview" | "classification" | "threat" | "frame" | "review">): Step[] {
  const parts = s.plan?.parts ?? [];
  const current = parts.filter((p) => p.status === "aktuell").length;
  const c = s.classification;
  const reopened = c !== null && !c.fixed && (c.wasFixed !== null || c.reopened.length > 0);
  const framed = s.frame.choice !== null && s.threat !== null;
  // A chosen catalogue that is gone leaves the frame incomplete, though something was set.
  const lost = framed && s.frame.choice?.kind !== "unknown" && s.frame.label === null;
  const t = T().shell.stepList;
  const threat = T().shell.threats[s.threat === "feindliche-quelle" ? "feindliche-quelle" : "ki-fehler"];
  // What the scope keeps out of the plan, and what the overview does not cover (decision 54).
  const warning = s.plan?.validity === "unbelegt" ? T().start.unverifiedPlan : s.plan?.validity === "veraltet" ? T().start.stalePlan : null;
  const narrower = (s.plan?.gaps ?? []).reduce((n, g) => n + g.files, 0);
  const uncovered = s.overview.uncovered ?? 0;
  const list: Step[] = [
    { key: "read", label: t.labels.read, state: "done", mark: "", note: t.read(s.totals.files, s.totals.scoped) },
    { key: "frame", label: t.labels.frame, state: lost ? "stale" : framed ? "done" : "open", mark: lost ? t.incomplete : "",
      note: lost ? t.frameLost : framed ? t.frameSet(s.frame.label, threat)
        : t.frameOpen },
    { key: "triage", label: t.labels.triage, state: s.plan ? (warning || narrower > 0 ? "stale" : "done") : s.overview.present ? "skipped" : "open",
      mark: warning ? (s.plan?.validity === "unbelegt" ? t.unverified : t.stale) : s.plan ? (narrower > 0 ? t.narrower : "") : s.overview.present ? t.skipped : "",
      note: warning ?? (s.plan ? (narrower > 0 ? t.triageNarrower(narrower) : t.triageDone) : s.overview.present ? t.triageSkipped : t.triageOpen) },
    { key: "overview", label: t.labels.overview, state: !s.overview.present ? "open" : s.overview.stale > 0 || uncovered > 0 ? "stale" : "done",
      mark: !s.overview.present ? "" : s.overview.stale > 0 ? t.stale : uncovered > 0 ? t.uncovered : "",
      note: !s.overview.present ? (parts.length > 1 ? t.partsDescribed(current, parts.length) : t.overviewNone)
        : s.overview.stale > 0 ? t.overviewStale(s.overview.stale) : uncovered > 0 ? t.overviewUncovered(uncovered) : t.overviewThere },
    { key: "classify", label: t.labels.classify, state: c?.fixed ? "done" : reopened ? "stale" : "open", mark: reopened ? t.reopened : "",
      note: c === null ? t.classAfter : c.fixed ? t.classFixed : t.classCount(c.confirmed, c.total, reopened) },
    ...reviewSteps(s.review),
  ];
  const now = list.find((step) => step.state === "open" || step.state === "stale");
  if (now && now.state === "open") now.state = "now";
  return list;
}

/**
 * The check points are done when every point carries the user's verdict and none is stale; the
 * closing when a decision stands for today. Before the classification is laid down both are open.
 */
function reviewSteps(r: Summary["review"]): Step[] {
  const v = r?.view ?? null;
  const t = T().shell.stepList;
  if (!v) {
    const why = r?.error ?? t.reviewAfter;
    return [
      { key: "review", label: t.labels.review, state: r?.error ? "stale" : "open", mark: r?.error ? t.unreadable : "", note: why },
      { key: "close", label: t.labels.close, state: "open", mark: "", note: t.closeAfter },
    ];
  }
  const judged = v.points.filter((p) => ["erfuellt", "nicht", "na", "risiko"].includes(p.verdict)).length;
  const stale = v.points.filter((p) => p.stale.length > 0).length;
  const d = v.decision;
  return [
    { key: "review", label: t.labels.review, state: stale > 0 ? "stale" : judged === v.points.length ? "done" : "open", mark: stale > 0 ? t.stale : "",
      note: t.reviewNote(judged, v.points.length, stale, v.rule.holds) },
    { key: "close", label: t.labels.close, state: d ? (d.stale.length ? "stale" : "done") : "open", mark: d && d.stale.length ? t.stale : "",
      note: d ? t.closeNote(d.v === "darf", d.state, d.stale) : t.closeOpen },
  ];
}

export type Break = LayerCheck["breaks"][number];

/**
 * The layer breaks of the overview, without those the user marked irrelevant (decision 85): a
 * marked break drops out of every place that shows it as open.
 */
export function breaksOf(overview: Pick<Overview, "layers"> | null, marked: ReadonlySet<string> = new Set()): Break[] {
  return (overview?.layers?.breaks ?? []).filter((b) => !marked.has(breakKey(b)));
}

/** A layer break's key as the service gives it (`contradictionsOf` in packages/core/src/fixes.ts). */
export const breakKey = (b: Pick<Break, "from" | "line" | "to">): string => `schicht|${b.from}|${b.line}|${b.to}`;

/** Cited locations whose quote does not stand in the line named. Which ones, the service does not say yet. */
export function badLocations(overview: Pick<Overview, "locations"> | null): { bad: number; total: number } {
  const counts = overview?.locations ?? {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return { bad: total - (counts["ok"] ?? 0) - (counts["ok_multiline"] ?? 0), total };
}

export interface OutlineItem { line: number; text: string; level: 1 | 2; kind: "ai" | "look" | "fact" }

/** The file from top to bottom: the model's sections, and the contradictions a tool found at a line. */
export function outlineOf(view: Pick<FileView, "explanation">, breaks: readonly Break[]): OutlineItem[] {
  const shown = view.explanation && !view.explanation.stale ? view.explanation.sections : [];
  return [
    ...shown.map((s): OutlineItem => ({ line: s.first, text: s.title || T().shell.lines(s.first, s.last), level: s.level, kind: s.look ? "look" : "ai" })),
    ...breaks.map((b): OutlineItem => ({ line: b.line, text: T().shell.contradiction(b.fromLayer, b.toLayer), level: 1, kind: "fact" })),
  ].sort((a, b) => a.line - b.line || (a.kind === "fact" ? -1 : 0) - (b.kind === "fact" ? -1 : 0));
}

export type ExplainState = "explained" | "stale" | "binary" | "out" | "too_long" | "can";

/** Why a file can or cannot be explained now; one place, so that two buttons never disagree. */
export function explainState(v: Pick<FileView, "explanation" | "text" | "entry" | "fit">): ExplainState {
  if (v.explanation && !v.explanation.stale) return "explained";
  if (v.text === null) return "binary";
  if (!v.entry.inScope) return "out";
  if (v.fit !== "fits") return "too_long";
  return v.explanation?.stale ? "stale" : "can";
}

/** How a call ended, for the list of calls below. */
export function endText(job: { historyOnly?: true; status: string; error?: string; sent?: boolean; startedAt: string }): string {
  const t = T().shell.ended;
  const at = new Date(job.startedAt).toLocaleTimeString(T().common.locale, { hour: "2-digit", minute: "2-digit" });
  const how = job.historyOnly ? T().status.late : job.status === "done" ? t.done : job.status === "stopped" ? T().runs.ended
    : job.status === "cancelled" ? (job.sent === false ? t.cancelledBeforeSent : t.cancelled) : t.failed(job.error);
  return t.started(how, at);
}
