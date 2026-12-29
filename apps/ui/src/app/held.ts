import { tokens, type Choice, type Estimate, type Job, type SecretHit } from "./api.js";
import { T } from "./i18n/index.js";
import { jobLabel } from "./notices.js";

/** A call the service stopped because of possible secrets, with all it takes to ask for it again. */
export interface Held {
  root: string;
  path: string;
  body: object;
  job: Pick<Job, "kind" | "target"> & { environment?: readonly { id: string; text: string }[] };
  choice: Choice;
  hits: SecretHit[];
  key: string;
  estimate: Estimate;
}

/** Held calls to the same recipient; they are released with one question. */
export interface HeldGroup { choice: Choice; held: Held[] }

export const patternText = (pattern: string) => (T().held.patterns as Readonly<Record<string, string | undefined>>)[pattern] ?? pattern;
export const heldLabel = (held: Held) => jobLabel(held.job as Job);
const same = (a: Held, b: Pick<Held, "root" | "path" | "body">) => a.root === b.root && a.path === b.path && JSON.stringify(a.body) === JSON.stringify(b.body);

/** The same call asked for anew replaces what was held of it, or ends it when it went through. */
export function withoutHeld(all: readonly Held[], call: Pick<Held, "root" | "path" | "body">): Held[] {
  return all.filter((h) => !same(h, call));
}

export function heldGroups(all: readonly Held[]): HeldGroup[] {
  const groups = new Map<string, HeldGroup>();
  for (const held of all) {
    const key = JSON.stringify(held.choice);
    const group = groups.get(key) ?? { choice: held.choice, held: [] };
    group.held.push(held);
    groups.set(key, group);
  }
  return [...groups.values()];
}

/** Every place of a group once; parts share the guidance files. */
export function heldHits(group: HeldGroup): SecretHit[] {
  const hits = group.held.flatMap((h) => h.hits);
  return hits.filter((h, i) => hits.findIndex((x) => x.file === h.file && x.line === h.line && x.pattern === h.pattern) === i);
}

export function heldTitle(group: HeldGroup): string {
  return T().held.title(heldHits(group).length, group.held.map(heldLabel).join(", "));
}

/** The question before a release names every single place; nothing is cut. */
export function releaseLines(group: HeldGroup, to: string): string[] {
  const t = T().held;
  const calls = group.held.length;
  const sum = (key: "inputTokens" | "outputTokens") => group.held.reduce((n, h) => n + h.estimate[key], 0);
  return [
    t.sent(group.held.map(heldLabel).join(", "), calls, to),
    ...heldHits(group).map((h) => t.place(h.file, h.line, patternText(h.pattern))),
    t.patternsOnly,
    t.answerStored,
    t.onlyThis(calls),
    t.estimate(tokens(sum("inputTokens")), tokens(sum("outputTokens"))),
  ];
}
