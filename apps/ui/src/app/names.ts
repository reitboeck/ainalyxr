import { T } from "./i18n/index.js";

function lookup(map: Readonly<Record<string, string>>, id: string): string | undefined {
  return Object.hasOwn(map, id) ? map[id] : undefined;
}

/** Only stable catalogue entries have a name independent of the current review.
 * Custom entries keep their own reference. Never resolve a historical id against
 * today's plan or let private project text escape into a report. */
export function pointName(id: string): string {
  const n = T().names;
  const fixed = lookup(n.points, id);
  if (fixed) return fixed;
  const kind = /^GD[1-9]\d*$/.test(id) ? n.guidance : /^EN\d+$/.test(id) ? n.environment : n.unknown;
  return kind + " (" + id + ")";
}

export function pointRef(id: string): string {
  const name = pointName(id);
  return Object.hasOwn(T().names.points, id) ? name + " (" + id + ")" : name;
}

export function planQuestion(id: string, fallback: string): string {
  return lookup(T().names.questions, id) ?? fallback;
}

export function planName(id: string): string {
  const row = /^S[1-9]\d*$/.test(id) ? T().interview.rows[Number(id.slice(1)) - 1] : undefined;
  return row ?? planQuestion(id, id);
}

export function planEffect(id: string, fallback: string): string {
  return lookup(T().names.effects, id) ?? fallback;
}

export function groupName(id: string): string {
  return lookup(T().names.groups, id) ?? id;
}

export function overviewName(id: string): string {
  return lookup(T().names.overview, id) ?? id;
}

export function overviewRef(id: string): string {
  const name = overviewName(id);
  return name === id ? id : name + " (" + id + ")";
}

export function topicName(id: string): string {
  return id === "GD" ? T().help.topic.GD.name : id === "EN" ? T().help.topic.EN.name : pointName(id);
}
