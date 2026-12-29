import type { FileView, FindingView, ReviewView } from "./api.js";

/** An entry under "look more closely" of a file comment, and whether it can be taken over as a finding (decision 77). */
export interface HintRow {
  readonly index: number;
  readonly line: number | null;
  readonly text: string;
  readonly check: "ok" | "moved" | "line_only" | "not_found";
  /** Why it cannot be taken over now, or null. */
  readonly why: "unplaced" | "notFixed" | "stale" | null;
  /** Where it already stands as a finding. */
  readonly taken: readonly { readonly n: number; readonly point: string }[];
  /** The points it can still go to, in the order of the check points. */
  readonly points: readonly { readonly id: string; readonly question: string }[];
}

/**
 * The entries of the open file's comment, matched to the findings taken over from it by their
 * source (file hash, comment time, place in the list), never by their wording. Without laid-down
 * check points, or with a stale comment, nothing can be taken over; the service checks the same.
 */
export function hintRows(view: FileView, review: Pick<ReviewView, "points" | "findings"> | null): HintRow[] {
  const e = view.explanation;
  const list = e?.info?.hinsehen ?? [];
  if (!e) return [];
  const mine = (review?.findings ?? []).filter((f): f is FindingView & { from: NonNullable<FindingView["from"]> } =>
    !!f.from && f.from.path === view.entry.path && f.from.sha256 === view.entry.sha256 && f.from.at === e.run.at);
  return list.map((h, index) => {
    const check = h.check ?? "not_found";
    const taken = mine.filter((f) => f.from.index === index).map((f) => ({ n: f.n, point: f.point }));
    const placed = (check === "ok" || check === "moved") && Number.isInteger(h.zeile);
    const why = e.stale ? "stale" : !placed ? "unplaced" : review === null ? "notFixed" : null;
    const points = why === null && review ? review.points.filter((p) => !taken.some((x) => x.point === p.id)).map((p) => ({ id: p.id, question: p.question })) : [];
    return { index, line: h.zeile ?? null, text: h.worauf ?? "", check, why, taken, points };
  });
}
