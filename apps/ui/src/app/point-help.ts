import type { Location, Overview, OverviewAnswer } from "./api.js";
import { locationKey } from "./overview.js";
import { linesOf, placeIsOk } from "./places.js";
import { parse, plain, type Block } from "./markdown.js";

/** The five longer worked examples are bundled from the handbook sources. */
export const WORKSHOP = ["MI3", "SE2", "DS3", "RE1", "UB2"] as const;
export type Workshop = typeof WORKSHOP[number];
export type Topic = keyof typeof import("./i18n/de/help.js").help.topic;
export const TOPICS: readonly Topic[] = [
  "GD0", "GD", "CX1", "CX2", "MA1", "MA2", "MI1", "MI2", "MI3", "NA1", "NA2", "NA3", "LY1", "LY2",
  "DS1", "DS2", "DS3", "DF1", "DF2", "DF3", "RE1", "RE2", "RE3", "RE4", "RE5",
  "SE1", "SE2", "SE3", "SE4", "SC1", "SC2", "SC3", "TE1", "TE2", "TE3", "TE4", "TE5", "TE6",
  "UB1", "UB2", "UB3", "DO1", "DO2", "EN",
];

/** Also available in the handbook before there is a plan. Tested against sourceOf in core. */
export function evidenceHint(topic: Topic): "testEvidence" | "packageScope" | null {
  switch (topic) {
    case "DS2": case "DS3": case "DF2": case "DF3": case "RE1": case "RE3":
    case "RE4": case "RE5": case "SE1": case "TE3": case "TE4": return "testEvidence";
    case "SC1": case "SC2": case "SC3": return "packageScope";
    default: return null;
  }
}

/** GD and EN identify methods only. Never use a method key as a project point id. */
export function topicOf(id: string): Topic | undefined {
  if (/^GD[1-9]\d*$/.test(id)) return "GD";
  if (/^(EN\d{1,3}|SN[1-5])$/.test(id)) return "EN";
  return TOPICS.find(topic => topic !== "GD" && topic !== "EN" && topic === id);
}

export interface Lesson {
  assignment: Block[];
  example: Block[];
  solution: string;
}

/** Read the editorial sections by stable point ID. The navigation and answer
 * table belong to the standalone document. Never show another point's answer. */
export function lessons(source: string): Map<Topic, Lesson> {
  const blocks = parse(source.replace(/^> ?/gm, "").replace(/\[[^\]\n]+\]\(#(?:selbstkontrolle|self-check)\)/g, ""));
  const sections = new Map<string, Block[] | null>();
  let section: Block[] = [];
  for (const b of blocks) {
    if (b.kind === "heading" && b.level === 2) {
      section = [];
      sections.set(b.text, sections.has(b.text) ? null : section);
    } else section.push(b);
  }
  const intro = sections.get("Dein Auftrag") ?? sections.get("Your assignment") ?? [];
  const assignment = intro.filter(b => b.kind !== "table" || b.head.length === 2);
  const check = sections.get("Selbstkontrolle") ?? sections.get("Self-check");
  const answers = check?.find(b => b.kind === "table");
  const result = new Map<Topic, Lesson>();
  for (const id of WORKSHOP) {
    const example = sections.get(id);
    const matches = answers?.rows.filter(row => row[0] && plain(row[0]) === id);
    const answer = matches?.length === 1 && matches[0]?.[1];
    if (assignment.length && example?.length && answer && plain(answer).trim()) result.set(id, { assignment, example, solution: plain(answer) });
  }
  return result;
}

interface Claim {
  section: "L2" | "L5" | "L7" | "L8";
  text: string;
  locations: Location[];
  files?: string[];
  purpose?: string;
  guidance?: string;
  effect?: string;
}

/** Keep the model's grouping and words. No inferred relationships or verdicts. */
export function projectClaims(topic: Topic, answer: OverviewAnswer): Claim[] {
  const claims: Claim[] = [];
  if (["MA1", "MA2", "MI1", "MI2", "MI3", "LY1", "LY2", "UB1"].includes(topic)) {
    for (const c of answer.L5 ?? []) {
      claims.push({ section: "L5", text: c.komponente ?? "", files: c.dateien ?? [], locations: [] });
    }
    for (const r of answer.L7?.beziehungen ?? []) {
      claims.push({ section: "L7", text: [r.von, r.nach].filter(Boolean).join(" → "), purpose: r.wozu ?? "", locations: r.fundstellen ?? [] });
    }
    return claims;
  }
  if (["GD", "DO1", "DO2", "UB2", "UB3"].includes(topic)) {
    for (const f of answer.L2 ?? []) {
      claims.push({ section: "L2", text: f.funktion ?? "", guidance: f.vorgabe ?? "", locations: f.einstieg ? [f.einstieg] : [] });
    }
  }
  if (!["CX1", "CX2", "DS1", "DS2", "DS3", "DF1", "DF2", "DF3", "RE1", "RE4", "SE1",
        "SE2", "SE3", "SE4", "UB2", "UB3", "EN"].includes(topic)) return claims;
  for (const e of answer.L8 ?? []) {
    if (topic === "RE1" && e.art !== "Netz") continue;
    if (topic === "DS3" && e.art !== "Dateien" && e.art !== "System") continue;
    claims.push({ section: "L8", text: [e.komponente, e.gegenstelle].filter(Boolean).join(" → "), effect: e.art ?? "", locations: e.fundstellen ?? [] });
  }
  return claims;
}

/** Keep uncertain citations visible as text. Never substitute line one for missing checks. */
export function checkedLine(overview: Pick<Overview, "checks" | "staleFiles" | "notFromParts">, location: Location): number | null {
  const key = locationKey(location);
  const lines = linesOf(location.zeilen);
  if (!lines || lines[0] < 1 || lines[1] < lines[0] || overview.staleFiles.includes(location.datei)
    || overview.notFromParts?.includes(key) || !placeIsOk(overview.checks?.[key] ?? "")) return null;
  return lines[0];
}
