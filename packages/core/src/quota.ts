/**
 * What a client says about the allowance of the account it is signed in with. These are
 * shares of a time window, not tokens: nothing here converts one into the other.
 *
 * The client `claude` (measured 2026-12-03 against a local placeholder, not documented):
 * 2.1.335 names the share of the five-hour and of the weekly window with every call made
 * with a subscription, also with a refused one. 2.1.216 names only which window counts, and
 * a share only when it warns. With an API key neither says anything.
 */
export interface QuotaWindow {
  readonly id: string;
  /** Used share, 1 is all of it; null when the client does not name it. */
  readonly used: number | null;
  readonly resetsAt: string | null;
}

export interface Quota {
  /** When ainalyxr was told. The value is from the start of that call's answer. */
  readonly at: string;
  /** `silent`: the latest call ended without a word about it, so nothing is known. */
  readonly status: "allowed" | "warning" | "rejected" | "unknown" | "silent";
  readonly windows: readonly QuotaWindow[];
  /** The client says it is using more than the allowance. */
  readonly overage: boolean;
}

type Raw = Record<string, unknown>;
const object = (value: unknown): Raw => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Raw) : {});
const share = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null);
/** Seconds since 1970; anything that is not a plausible date counts as not named. */
const moment = (value: unknown) => (typeof value === "number" && value > 1e9 && value < 1e11 ? new Date(value * 1000).toISOString() : null);
const name = (value: unknown) => (typeof value === "string" && /^[a-z0-9_]{1,40}$/.test(value) ? value : null);

/** Reads the client's `rate_limit_info`. What it does not name stays unknown; null: unreadable. */
export function readQuota(info: unknown, at: string): Quota | null {
  const raw = object(info);
  const said = raw["status"];
  if (typeof said !== "string") return null;
  const status = said === "allowed" ? "allowed" : said === "allowed_warning" ? "warning" : said === "rejected" ? "rejected" : "unknown";
  const windows: QuotaWindow[] = [];
  for (const [key, value] of Object.entries(object(raw["unifiedWindows"]))) {
    const id = name(key);
    if (id) windows.push({ id, used: share(object(value)["utilization"]), resetsAt: moment(object(value)["resetsAt"]) });
  }
  const counting = name(raw["rateLimitType"]);
  if (counting && !windows.some((w) => w.id === counting)) windows.push({ id: counting, used: share(raw["utilization"]), resetsAt: moment(raw["resetsAt"]) });
  return { at, status, windows, overage: raw["isUsingOverage"] === true };
}

/** A call that was answered without a word about the allowance: what was known before no longer holds. */
export function silentQuota(at: string): Quota {
  return { at, status: "silent", windows: [], overage: false };
}

/** Checks one that was stored; a file that is not one counts as none. */
export function storedQuota(value: unknown): Quota | null {
  const raw = object(value);
  if (typeof raw["at"] !== "string" || Number.isNaN(Date.parse(raw["at"]))) return null;
  const status = (["allowed", "warning", "rejected", "unknown", "silent"] as const).find((s) => s === raw["status"]);
  if (!status || !Array.isArray(raw["windows"])) return null;
  const windows = raw["windows"].flatMap((w: unknown) => {
    const { id, used, resetsAt } = object(w);
    const known = name(id);
    return known ? [{ id: known, used: share(used), resetsAt: typeof resetsAt === "string" && !Number.isNaN(Date.parse(resetsAt)) ? resetsAt : null }] : [];
  });
  return { at: raw["at"], status, windows, overage: raw["overage"] === true };
}

/**
 * Reads Codex's answer to `account/rateLimits/read` (app server protocol of Codex 0.173, decision 61
 * ). Its windows carry a length in minutes, not a name: 300 is the five-hour window and
 * 10080 the week, as with Claude; any other length keeps its minutes in its id. Null: unreadable.
 */
export function readCodexQuota(response: unknown, at: string): Quota | null {
  const limits = object(object(response)["rateLimits"]);
  if (Object.keys(limits).length === 0) return null;
  const windows: QuotaWindow[] = [];
  for (const key of ["primary", "secondary"]) {
    const w = object(limits[key]);
    if (Object.keys(w).length === 0) continue;
    const minutes = typeof w["windowDurationMins"] === "number" ? w["windowDurationMins"] : null;
    const id = minutes === 300 ? "five_hour" : minutes === 10080 ? "seven_day" : minutes === null ? key : `window_${Math.round(minutes)}m`;
    const used = share(w["usedPercent"]);
    windows.push({ id, used: used === null ? null : used / 100, resetsAt: moment(w["resetsAt"]) });
  }
  const reached = typeof limits["rateLimitReachedType"] === "string";
  return { at, status: reached ? "rejected" : "allowed", windows, overage: false };
}
