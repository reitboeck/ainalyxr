import type { FileView, FollowUpAnchor, FollowUpAsk, FollowUpView } from "./api.js";
import { T } from "./i18n/index.js";

/**
 * Follow-up questions to a comment or a finding (decision 91), as the app arranges them. The
 * service builds what is sent and checks the answer; here is only where one can ask, how the
 * places are named, and what the question before the call says.
 */

/** Must give the same key as `anchorKey` of the core (packages/core/src/followups.ts); a test holds both to one example. */
export const anchorKeyOf = (a: FollowUpAnchor): string =>
  a.kind === "befund" ? `befund|${a.finding}` : `kommentar|${a.path}|${a.part}|${a.index ?? ""}`;

export interface AnchorOption { anchor: FollowUpAnchor; key: string; label: string }

const option = (anchor: FollowUpAnchor, label: string): AnchorOption => ({ anchor, key: anchorKeyOf(anchor), label });

/** Where one can ask at the open file's comment: as a whole, at each section in file order, at each hint. None at a stale comment. */
export function commentAnchors(view: FileView): AnchorOption[] {
  const e = view.explanation;
  if (!e || e.stale) return [];
  const t = T().followups;
  const path = view.entry.path;
  return [
    option({ kind: "kommentar", path, part: "ganz", index: null }, t.whole),
    ...[...e.sections].sort((a, b) => a.first - b.first || a.level - b.level).map((s) => option({ kind: "kommentar", path, part: "abschnitt", index: s.index }, t.section(s.first, s.last, s.title))),
    ...(e.info?.hinsehen ?? []).map((h, i) => option({ kind: "kommentar", path, part: "hinweis", index: i }, t.hint(Number.isInteger(h.zeile) ? h.zeile! : null, i + 1))),
  ];
}

/** The follow-ups at one place, oldest first, as they were asked. */
export function itemsAt(items: readonly FollowUpView[], key: string): FollowUpView[] {
  return items.filter((x) => x.key === key).sort((a, b) => a.at.localeCompare(b.at));
}

/**
 * The follow-ups of a file's comments by the place they were asked at, in the order of the places
 * offered now; those at an earlier comment, or at a place the comment no longer has, come last.
 */
export function commentThreads(items: readonly FollowUpView[], options: readonly AnchorOption[]): { label: string; key: string; items: FollowUpView[] }[] {
  const current = options.map((o) => ({ label: o.label, key: o.key, items: itemsAt(items.filter((x) => !x.earlier), o.key) })).filter((g) => g.items.length > 0);
  const known = new Set(current.flatMap((g) => g.items.map((x) => x.id)));
  const rest = items.filter((x) => !known.has(x.id)).sort((a, b) => a.at.localeCompare(b.at));
  return [...current, ...(rest.length ? [{ label: T().followups.earlier, key: "", items: rest }] : [])];
}

/** What the question before the call says, besides the frame, the model and the consumption every question shows. */
export function askLines(ask: FollowUpAsk, question: string, to: string): string[] {
  const t = T().followups;
  const files = ask.files.map((f) => `${f.path} (${f.lines})`).join(", ");
  return [
    t.askAbout,
    ...ask.subject.map((s) => `  ${s}`),
    t.askQuestion(question),
    ask.files.length ? t.askFiles(files, to) : t.askNoFiles(to),
    t.askHistory(ask.history, ask.omitted),
    t.askNotes,
  ];
}
