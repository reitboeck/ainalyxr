import type { StoredProject } from "./api.js";
import { T } from "./i18n/index.js";

/**
 * How a stored project is described in the list. Only what ainalyxr keeps is said; whether a
 * result is still current is known only when the project is opened, and is not claimed here.
 */

const date = (iso: string) => new Date(iso).toLocaleString(T().common.locale, { day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function whenLine(p: StoredProject): string {
  const t = T().projects;
  if (p.openedAt) return t.opened(date(p.openedAt));
  if (p.changedAt) return t.changed(date(p.changedAt));
  return t.nothingStored;
}

export function stateLine(p: StoredProject): string {
  const t = T().projects;
  const frame = p.frame.threat && p.frame.environment ? t.frameSet : p.frame.threat || p.frame.environment ? t.framePartly : t.frameOpen;
  const parts = [
    frame,
    ...(p.triage ? [t.triage] : []),
    ...(p.parts > 0 ? [t.parts(p.parts)] : []),
    ...(p.overview ? [t.overview] : []),
    ...(p.classification === "festgelegt" ? [t.classificationSet] : p.classification === "begonnen" ? [t.classificationBegun] : []),
    ...(p.review === null ? [t.reviewUnreadable] : p.review.verdicts > 0 ? [t.verdicts(p.review.verdicts)] : []),
    ...(p.review?.decision ? [p.review.decision === "darf" ? t.decidedMay : t.decidedMayNot] : []),
    ...(p.archive?.states ? [t.states(p.archive.states)] : []),
    ...(p.archive?.cycles ? [t.cycles(p.archive.cycles)] : []),
    ...(p.archive?.active ? [t.active] : []),
    ...(p.comments > 0 ? [t.comments(p.comments)] : []),
    // Deleting takes the notes with it, so the line that asks before deleting names them.
    ...(p.notes === null ? [t.notesUnreadable] : p.notes > 0 ? [t.notes(p.notes)] : []),
  ];
  return parts.join(" · ");
}

export const sizeLabel = (bytes: number) =>
  bytes < 1024 ? T().projects.bytes(bytes) : T().projects.kilobytes(Math.round(bytes / 1024).toLocaleString(T().common.locale));

export function exportText(p: StoredProject): string {
  const t = T().projects;
  return p.archive ? t.archive(t.files(p.archive.files), sizeLabel(p.archive.bytes)) : t.noArchive;
}

/** What deleting takes away, said before the click that does it. */
export function deleteText(p: StoredProject): string {
  return T().projects.deleteText(T().projects.files(p.files), sizeLabel(p.bytes), stateLine(p));
}

/** The name of a project in the list: its path, or the key when ainalyxr has no path for it. */
export const projectName = (p: StoredProject) => p.root ?? T().projects.noRoot(p.id);
