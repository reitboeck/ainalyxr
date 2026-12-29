import type { HeldRunView } from "./api.js";
import { T } from "./i18n/index.js";

/** The largest limit the service takes; mirrors RUN_LIMIT_MAX in packages/core/src/runs.ts. */
export const RUN_LIMIT_MAX = 1_000_000_000;

/**
 * Reads the limit as typed: empty is null (no limit); digits, with spaces, dots, commas or
 * apostrophes between them as thousands separators, are a number from 1 to RUN_LIMIT_MAX;
 * anything else is undefined and "Senden" is refused.
 */
export function parseLimit(text: string): number | null | undefined {
  const plain = text.trim();
  if (plain === "") return null;
  if (!/^\d{1,3}(?:[ .,'’]?\d{3})*$|^\d+$/.test(plain)) return undefined;
  const value = Number(plain.replace(/[ .,'’]/g, ""));
  return Number.isInteger(value) && value >= 1 && value <= RUN_LIMIT_MAX ? value : undefined;
}

/** A limit written for the field: plain digits, or empty for none. */
export function limitText(limit: number | null): string {
  return limit === null ? "" : String(limit);
}

/**
 * How many calls of a run leave by the estimate, in their order: the same sum the service
 * makes before each call, with every earlier call taken at its estimate. Once one would
 * exceed the limit, none after it leaves.
 */
export function callsWithin(limit: number | null, perCall: readonly number[]): number {
  if (limit === null) return perCall.length;
  let sum = 0;
  for (let i = 0; i < perCall.length; i++) {
    sum += perCall[i] ?? 0;
    if (sum > limit) return i;
  }
  return perCall.length;
}

/** What the question says about the limit; `bad` refuses "Senden". */
export function limitLines(text: string, perCall: readonly number[]): { lines: string[]; bad: string | null } {
  const t = T().runs;
  const limit = parseLimit(text);
  if (limit === undefined) return { lines: [], bad: t.limitBad };
  if (limit === null) return { lines: [t.limitNone(perCall.length)], bad: null };
  const first = perCall[0] ?? 0;
  if (limit < first) return { lines: [], bad: t.limitTooSmall(first) };
  return { lines: [t.limitReach(callsWithin(limit, perCall), perCall.length)], bad: null };
}

/** The lines the start page shows for a stopped run. */
export function heldRunLines(run: HeldRunView, model: string, label: (name: string) => string): string[] {
  const t = T().runs;
  const at = new Date(run.at).toLocaleString(T().common.locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const lines = [
    t.heldLine(run.kind === "part" ? t.heldPart : run.kind === "check" ? t.heldCheck((run.points ?? []).join(", ")) : t.heldSynthesis, at, run.limit, run.done.length, run.targets),
    t.spent(run.spent.reported, run.spent.estimated),
    t.model(model),
  ];
  if (run.stopped.length > 0) lines.push(t.stopped(run.stopped.map(label).join(", ")));
  if (run.kind === "synthesis") lines.push(t.synthesisAnew);
  else if (run.changes.includes("unbelegt")) lines.push(t.unverified);
  else if (run.changes.length > 0) lines.push(t.changed(run.changes.map((c) => t.changes[c]).join(", ")));
  else if (run.kind === "check") lines.push(run.rest.length > 0 ? t.restGroups(run.rest.join(", ")) : t.noRestGroups);
  else lines.push(run.rest.length > 0 ? t.rest(run.rest.map(label).join(", ")) : t.noRest);
  return lines;
}
