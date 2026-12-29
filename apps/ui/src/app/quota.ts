import type { Provider, Quota } from "./api.js";
import { T } from "./i18n/index.js";

/**
 * What is left of the account's allowance, as the client last said it. Shares of a window
 * and never tokens; a value whose window has ended since is not a value any more.
 */

/** From here on a window counts as low. ainalyxr's own choice, next to the client's warning. */
export const LOW = 20;
const names = (): Readonly<Record<string, string | undefined>> => T().quota.windows;

export interface WindowState {
  id: string;
  label: string;
  /** Whole percent that are left, rounded down; null when the client did not name it. */
  left: number | null;
  /** The window ended after the client spoke: how full the new one is, nobody has said. */
  over: boolean;
  resets: string | null;
}

export function windowStates(quota: Quota, now: number): WindowState[] {
  return quota.windows.map((w) => ({
    id: w.id, label: names()[w.id] ?? w.id,
    over: w.resetsAt !== null && Date.parse(w.resetsAt) <= now,
    left: w.used === null ? null : Math.max(0, Math.floor(100 - w.used * 100 + 1e-6)),
    resets: w.resetsAt,
  }));
}

/** Time of day for today, otherwise the date with it. */
export function moment(iso: string, now: number): string {
  const [date, today] = [new Date(iso), new Date(now)];
  const locale = T().common.locale;
  const time = date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  return date.toDateString() === today.toDateString() ? T().quota.today(time) : T().quota.otherDay(date.toLocaleDateString(locale, { weekday: "short", day: "2-digit", month: "2-digit" }), time);
}

export function windowText(w: WindowState): string {
  const t = T().quota;
  return w.over ? t.windowOver(w.label) : w.left === null ? t.windowNotNamed(w.label) : t.windowLeft(w.label, w.left);
}

/** The short form for the status bar, without the time: that stands in its title (decision 79). */
export function quotaText(quota: Quota | null, now: number): string {
  if (quota === null || quota.status === "silent" || quota.windows.length === 0) return T().quota.shortUnknown;
  return T().quota.short(windowStates(quota, now).map(windowText).join(" · "));
}

/** The same with the time the client said it, for the cell's title. */
export function quotaTitle(quota: Quota | null, now: number): string {
  if (quota === null || quota.status === "silent" || quota.windows.length === 0) return T().quota.shortUnknown;
  return T().quota.shortTitle(windowStates(quota, now).map(windowText).join(" · "), moment(quota.at, now));
}

/** Why the user should look twice before sending; null when nothing speaks for that. Nothing is blocked. */
export function quotaWarning(quota: Quota | null, now: number): string | null {
  if (quota === null) return null;
  const open = windowStates(quota, now).filter((w) => !w.over);
  // The client does not say which window its word is about: it holds until all have ended.
  const lasts = open.length > 0 || quota.windows.length === 0;
  const t = T().quota;
  const found: string[] = [];
  if (quota.status === "rejected" && lasts) found.push(t.rejected);
  else if (quota.status === "warning" && lasts) found.push(t.warning);
  if (quota.overage && lasts) found.push(t.overage);
  for (const w of open) if (w.left !== null && w.left <= LOW) found.push(t.low(w.label, w.left, w.resets ? moment(w.resets, now) : null));
  return found.length > 0 ? found.join(" ") : null;
}

/** The line in the question before a call; null where there is no allowance. */
export function quotaLine(provider: Provider, quota: Quota | null, now: number): string | null {
  const t = T().quota;
  if (provider === "lmstudio") return null;
  if (quota === null) return provider === "codex" ? t.lineNotYetCodex : t.lineNotYet;
  if (quota.status === "silent") return t.lineSilent(moment(quota.at, now));
  if (quota.windows.length === 0) return t.lineNoWindow(moment(quota.at, now));
  const parts = windowStates(quota, now).map((w) => windowText(w) + (w.over || w.resets === null ? "" : t.lineResets(moment(w.resets, now))));
  return t.line(moment(quota.at, now), parts.join("; "));
}
