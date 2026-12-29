import type { Basis, StoredFinding, StoredVerdict } from "./review.js";

export interface Cycle { id: string; reference: string; at: string; revision: number; firstNumber: number }
export interface Association { observation: string; target: string | null; revision: number }
export type Proof = { kind: "place"; path: string; line: number }
  | { kind: "removed"; path: string; callers: string }
  | { kind: "test"; id: string; version: number }
  | { kind: "external"; version: number };
export interface Repair {
  firstNumber: number;
  revision: number;
  at: string;
  reason: string;
  proof: Proof;
  observations: string[];
  links: number[];
  basis: Pick<StoredVerdict, "files" | "criterion" | "evidence" | "importScope">;
  missing: string[];
  callers?: string[];
  invalid?: true;
}
export interface Tracking {
  active?: Cycle;
  links: Association[];
  repairs: Repair[];
}

export type CycleAction =
  | { kind: "start"; reference: string }
  | { kind: "end"; reason: string }
  | { kind: "link"; observation: string; target: string | null }
  | { kind: "unlink"; observation: string; reason: string }
  | { kind: "check"; finding: string; area: string; limits: string }
  | { kind: "repair"; finding: string; reason: string; proof: Proof };

export interface CycleEvent {
  cycle: Cycle;
  action: CycleAction | { kind: "darf" | "darfnicht" };
  /** Frozen dependencies for a manual check or confirmation. */
  files?: Basis;
  criterion?: string;
  repair?: Repair;
  outstanding?: string[];
  result?: import("./cycle-report.js").CycleResult;
}

type Raw = Record<string, unknown>;
const object = (v: unknown): v is Raw => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === "string" && !!v.trim() && v.length <= 1000;
const positive = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) > 0;
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(text);
function readProof(p: unknown): Proof | null {
  if (!object(p)) return null;
  if (p["kind"] === "test" && text(p["id"]) && positive(p["version"])) return { kind: "test", id: p["id"], version: p["version"] };
  if (p["kind"] === "external" && positive(p["version"])) return { kind: "external", version: p["version"] };
  const path = p["path"];
  if (!text(path)) return null;
  if (p["kind"] === "place" && positive(p["line"])) return { kind: "place", path, line: p["line"] };
  if (p["kind"] === "removed" && text(p["callers"])) return { kind: "removed", path, callers: p["callers"].trim() };
  return null;
}

/** Only typed fields can enter history. In particular never accept external evidence text here. */
export function readCycleAction(a: unknown): CycleAction | null {
  if (!object(a)) return null;
  const { kind, reference, reason, observation, target, finding, area, limits } = a;
  if (kind === "start" && text(reference)) return { kind, reference };
  if (kind === "end" && text(reason)) return { kind, reason: reason.trim() };
  if (kind === "link" && text(observation) && (target === null || text(target))) return { kind, observation, target };
  if (kind === "unlink" && text(observation) && text(reason)) return { kind, observation, reason: reason.trim() };
  if (kind === "check" && text(finding) && text(area) && text(limits)) return { kind, finding, area: area.trim(), limits: limits.trim() };
  const proof = readProof(a["proof"]);
  if (kind === "repair" && text(finding) && text(reason) && proof) return { kind, finding, reason: reason.trim(), proof };
  return null;
}

export function validTracking(v: unknown, findings: StoredFinding[]): v is Tracking {
  if (!object(v) || !Array.isArray(v["links"]) || !Array.isArray(v["repairs"])) return false;
  const active = v["active"];
  if (active !== undefined && (!object(active) || !text(active["id"]) || !text(active["at"]) ||
    !text(active["reference"]) || !positive(active["revision"]) || !positive(active["firstNumber"]))) return false;
  const links = v["links"];
  const ids = new Set<string>();
  for (const l of v["links"]) {
    if (!object(l) || !positive(l["revision"]) || !text(l["observation"]) || ids.has(l["observation"]) ||
        !(l["target"] === null || text(l["target"])) || l["target"] === l["observation"]) return false;
    ids.add(l["observation"]);
  }
  for (const r of v["repairs"]) {
    if (!object(r) || !positive(r["firstNumber"]) || !positive(r["revision"]) || !text(r["at"]) || !text(r["reason"]) ||
        !strings(r["observations"]) || !r["observations"].length || !strings(r["missing"]) ||
        !Array.isArray(r["links"]) || !r["links"].every(positive) || (r["invalid"] !== undefined && r["invalid"] !== true)) return false;
    const basis = r["basis"], proof = readProof(r["proof"]);
    if (!object(basis) || !object(basis["files"]) || !Object.values(basis["files"]).every(text) || !strings(basis["evidence"]) ||
        (basis["criterion"] !== undefined && !text(basis["criterion"])) ||
        (basis["importScope"] !== undefined && !strings(basis["importScope"])) || !proof ||
        (proof.kind === "place" && !Object.hasOwn(basis["files"], proof.path)) ||
        (proof.kind === "removed" && (!r["missing"].includes(proof.path) || !strings(r["callers"])))) return false;
    if (!r["invalid"]) {
      const covered = r["observations"].map((id) => findings.find((f) => f.id === id));
      if (covered.some((f) => !f || f.v !== "stimmt" || f.point !== covered[0]?.point) ||
          r["links"].some((revision) => !links.some((l: Association) => l.revision === revision))) return false;
    }
  }
  return true;
}
