import type { Job } from "./api.js";
import { T } from "./i18n/index.js";

/**
 * Wording for a call that is running. Only what the app or the provider really said: no
 * percentage, because the length of an answer is not known, and no file the model is
 * "reading", because nothing says that.
 */

const sections = (): Readonly<Record<string, string | undefined>> => T().progress.sections;

/** How many calls the service hands to a model at the same time; the same as apps/service/src/gate.ts (section 56). */
export const MODEL_CALLS_AT_ONCE = 2;

/** Silence this long is named; before, it says nothing. */
export const SILENCE_SECONDS = 20;

export function duration(fromIso: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - Date.parse(fromIso)) / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  return `${hours > 0 ? `${hours}:${two(Math.floor(seconds / 60) % 60)}` : Math.floor(seconds / 60)}:${two(seconds % 60)}`;
}

export function stepText(job: Job): string {
  const p = job.progress;
  const t = T().progress;
  if (job.cancelling) return p?.phase === "vorbereiten" ? t.cancellingPrepare : t.cancelling;
  if (!p) return t.running;
  switch (p.phase) {
    case "vorbereiten": return t.phases.vorbereiten;
    case "wartet": return t.phases.wartet(p.queue ?? 0);
    case "uebergeben": return p.live ? t.phases.uebergebenLive : t.phases.uebergeben;
    case "begonnen": return t.phases.begonnen;
    case "antwort": return t.phases.antwort(p.key === null ? null : sections()[p.key] ?? p.key);
    case "pruefen": return t.phases.pruefen;
  }
}

/** What the answer so far shows; empty when that is nothing. */
export function detailText(job: Job): string {
  const p = job.progress;
  if (!p || p.phase !== "antwort" || job.cancelling) return "";
  const t = T().progress;
  const locale = T().common.locale;
  const out: string[] = [];
  if (p.line !== null && p.lines !== null) out.push(t.atLine(p.line.toLocaleString(locale), p.lines.toLocaleString(locale)));
  if (job.kind !== "explain" && p.files > 0) out.push(t.filesNamed(p.files, p.files.toLocaleString(locale), p.lastFile));
  out.push(t.chars(p.chars.toLocaleString(locale)));
  return out.join(" · ");
}

/** The moving bar alone would look alive even if nothing came any more. */
export function silenceText(job: Job, now: number): string {
  const p = job.progress;
  if (!p?.live || job.cancelling || p.phase === "vorbereiten" || p.phase === "wartet" || p.phase === "pruefen") return "";
  const seconds = Math.floor((now - Date.parse(p.since)) / 1000);
  return seconds < SILENCE_SECONDS ? "" : T().progress.silence(duration(p.since, now));
}
