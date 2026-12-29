import { PROVIDERS, type Provider } from "./models.js";

/** Internal, versioned data (106–108). No drafts, model prompts or credentials.
 * A target's key identifies the actual criterion, not its displayed label.
 * Evidence text stays in the working review. Only version references enter history. */
export interface QuestionTarget {
  kind: "point" | "classification" | "frame";
  id: string;
  key: string;
  decisive: boolean;
}
export interface SupportVersion { id: string; version: number }
type Version = SupportVersion;
export type SupportChange =
  | (Version & { kind: "statement"; text: string; origin: string; certainty: "known" | "assumed"; subject: string })
  | (Version & { kind: "question"; text: string; occasion: string; expertise: string; expected: string; targets: QuestionTarget[] })
  | { kind: "clarification"; question: Version; target: string; status: "partial" | "resolved" | "downgraded" | "stale" | "unchecked";
      scope?: ClarificationScope | null; reason: string; source: string | null; basis: string | null; proof: Version | null }
  | { kind: "confirmation"; question: Version; target: string; basis: string }
  | { kind: "release"; question: Version; wording: string | null }
  | (Version & { kind: "restriction"; materialVersion?: 2; recipient: { provider: Provider; access: string } | null; materials: string[] | null;
      state: "unknown" | "denied" | "lifted"; reason: string })
  | (Version & { kind: "test"; basis: string })
  | (Version & { kind: "result"; test: Version; target: string; basis: string;
      outcome: "passed" | "failed" | "gap" | "contradiction" | "withdrawn"; sufficient: boolean });

export interface SupportRecord { at: string; revision: number; change: SupportChange }
export interface SupportDetails { extendedGuidance?: string[]; tests?: import("./test-evidence.js").TestBook; detached?: string[]; effects?: QuestionEffect[]; project: string; revision: number; records: SupportRecord[] }
export type OpenEffect = "confirm" | "open" | "partial" | "stale" | "unchecked";
export interface PublicQuestion {
  wording: string | null;
  targets: OpenTarget[];
}
export interface SupportSummary {
  statements: number;
  questions: number;
  open: number;
  targets: number;
  decisive: number;
  restrictions: number;
  tests: number;
  results: number;
  attention?: OpenTarget[];
  sharing?: Partial<Record<Provider, MaterialKind[]>>;
}

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const keys = (v: object, ...fields: string[]) => Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
const text = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const id = (v: unknown): v is string => typeof v === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(v);
const revision = (v: unknown) => Number.isSafeInteger(v) && Number(v) > 0;
const ref = (v: unknown): v is Version => object(v) && keys(v, "id", "version") && id(v["id"]) && revision(v["version"]);
const oneOf = (v: unknown, choices: readonly string[]) => typeof v === "string" && choices.includes(v);
const validTarget = (v: unknown): v is QuestionTarget => object(v) && keys(v, "kind", "id", "key", "decisive")
  && oneOf(v["kind"], ["point", "classification", "frame"]) && id(v["key"]) && id(v["id"]) && typeof v["decisive"] === "boolean";

/** Reject an entire object, including unrecognised fields, before projecting any part. */
export function validSupportChange(value: unknown): value is SupportChange {
  if (!object(value)) return false;
  const v = value as unknown as SupportChange;
  const versioned = (...fields: string[]) => keys(value, "kind", "id", "version", ...fields)
    && id(value["id"]) && revision(value["version"]);
  switch (v.kind) {
    case "statement": return versioned("text", "origin", "certainty", "subject") && text(v.text)
      && text(v.origin) && text(v.subject) && oneOf(v.certainty, ["known", "assumed"]);
    case "question": return versioned("text", "occasion", "expertise", "expected", "targets")
      && text(v.text) && text(v.occasion) && text(v.expertise) && text(v.expected) && Array.isArray(v.targets)
      && v.targets.length > 0 && v.targets.every(validTarget) && new Set(v.targets.map(t => t.key)).size === v.targets.length;
    case "release": return keys(v, "kind", "question", "wording") && ref(v.question) && (v.wording === null || text(v.wording));
    case "confirmation": return keys(v, "kind", "question", "target", "basis") && ref(v.question) && id(v.target) && text(v.basis);
    case "clarification": return keys(v, "kind", "question", "target", "status", "reason", "source", "basis", "proof", ...("scope" in v ? ["scope"] : []))
      && (v.scope == null || (validScopeSelection(v.scope) && (v.scope.mode !== "external" || text(v.source))))
      && ref(v.question) && id(v.target) && oneOf(v.status, ["partial", "resolved", "downgraded", "stale", "unchecked"])
      && text(v.reason) && (v.source === null || text(v.source)) && (v.proof === null || ref(v.proof))
      && (v.basis === null ? v.status !== "resolved" && v.status !== "downgraded" : text(v.basis));
    case "restriction": return versioned("recipient", "materials", "state", "reason", ...("materialVersion" in v ? ["materialVersion"] : []))
      && (!("materialVersion" in v) || v.materialVersion === 2)
      && (v.recipient === null || (object(v.recipient) && keys(v.recipient, "provider", "access")
        && oneOf(v.recipient.provider, PROVIDERS) && id(v.recipient.access)))
      && (v.materials === null || (Array.isArray(v.materials) && v.materials.length > 0 && v.materials.every(id)))
      && oneOf(v.state, ["unknown", "denied", "lifted"]) && text(v.reason);
    case "test": return versioned("basis") && text(v.basis);
    case "result": return versioned("test", "target", "basis", "outcome", "sufficient") && ref(v.test) && id(v.target)
      && text(v.basis) && oneOf(v.outcome, ["passed", "failed", "gap", "contradiction", "withdrawn"])
      && typeof v.sufficient === "boolean" && (!v.sufficient || v.outcome === "passed");
    default: return false;
  }
}

type Status = Extract<SupportChange, { kind: "clarification" }>["status"] | "open";
type IndexedTarget = QuestionTarget & { proof?: Version | null; status: Status; basis?: string | null; scope?: ClarificationScope | null; confirmed?: string };
type Question = Version & { targets: IndexedTarget[] };
type IndexedEvent = { revision: number; question: Question };

/** Replay only compact references and effects. Each output combines the chosen
 * historical revision with the most recent approval for that exact version. */
export class SupportIndex {
  readonly #versions = new Map<string, { kind: SupportChange["kind"]; version: number }>();
  readonly #testBases = new Map<string, string>();
  matchesBook(book: import("./test-evidence.js").TestBook | undefined, digest: (value: unknown) => string) {
    const rows = book ? [...book.reports, ...book.results, ...book.retired] : [];
    return rows.length === this.#testBases.size && rows.every(r => this.#testBases.get(r.id) === "test-" + digest(r));
  }
  readonly #proofs = new Map<string, { target: string; test: Version }>();
  readonly #questions = new Map<string, Question>();
  readonly #events: IndexedEvent[] = [];
  readonly #wording = new Map<string, string>();
  readonly #restrictions = new Map<string, Pick<Of<"restriction">, "recipient" | "materials" | "version"> & { extended: boolean }>();
  #context?: SupportBasis;
  bind(context: SupportBasis) { this.#context = context; }
  version(id: string, kind: SupportChange["kind"]) {
    const v = this.#versions.get(id);
    return v?.kind === kind ? v.version : undefined;
  }
  dependingOn(id: string) {
    return [...this.#questions.values()].flatMap(q => q.targets.filter(t => t.scope?.statements.includes(id)));
  }
  detached() {
    return [...new Set([...this.#questions.values()].flatMap(q =>
      q.targets.filter(t => this.#context && !this.#context.matchesTarget(t)).map(t => t.key)))];
  }
  currentTargets(id: string) { return this.#questions.get(id)?.targets ?? []; }
  restriction(id: string) { return this.#restrictions.get(id); }
  extendedGuidance() {
    return [...this.#restrictions].filter(([, rule]) => rule.extended).map(([id]) => id);
  }
  link(ref: Version, key: string) {
    return this.matches(ref, "question") ? this.#questions.get(ref.id)?.targets.find(t => t.key === key) : undefined;
  }
  effects(): QuestionEffect[] {
    const result: QuestionEffect[] = [];
    for (const { id, version, targets } of this.#questions.values()) for (const t of targets) {
      let status = t.status;
      if (status === "resolved" || status === "downgraded") {
        if (!this.#context) continue;
        const now = t.scope && this.#context.compare(t, t.scope);
        if (!now) status = "unchecked";
        else if (now !== t.basis || (t.proof && !this.#context.carries(t, t.proof))) status = "stale";
        else if (t.decisive && t.kind !== "point" && t.confirmed !== this.#context.confirmation(t)) {
          result.push({ question: { id, version }, target: t.key, kind: t.kind, id: t.id, decisive: true, status: "confirm" });
          continue;
        } else continue;
      }
      result.push({ question: { id, version }, target: t.key, kind: t.kind, id: t.id, decisive: t.decisive, status });
    }
    return result;
  }
  #last = 0;
  get revision() { return this.#last; }

  private matches(reference: Version, kind: SupportChange["kind"], historical = false): boolean {
    const current = this.#versions.get(reference.id);
    return current?.kind === kind && (historical ? reference.version <= current.version : reference.version === current.version);
  }

  /** A false return invalidates the whole publication. */
  append(revision: number, change: unknown): boolean {
    if (!Number.isSafeInteger(revision) || revision <= this.#last || !validSupportChange(change)) return false;
    if ("version" in change) {
      const prev = this.#versions.get(change.id);
      if ((prev && prev.kind !== change.kind) || change.version !== (prev?.version ?? 0) + 1) return false;
      if (change.kind === "result") {
        if (!this.matches(change.test, "test", change.outcome === "withdrawn")) return false;
        if (change.outcome === "withdrawn") this.#proofs.delete(change.id);
        else this.#proofs.set(change.id, { target: change.target, test: { ...change.test } });
      }
      if (change.kind === "restriction") {
        if (change.state === "lifted") {
          if (!this.#restrictions.delete(change.id)) return false;
        } else {
          // Before decision 118 the reviewer could not distinguish the two kinds
          // of guidance. Extend the active view only, never the journal record.
          let materials = change.materials;
          const extended = change.materialVersion === undefined && !!materials?.includes("guidance") && !materials.includes("environment");
          if (extended && materials) materials = [...materials, "environment"];
          this.#restrictions.set(change.id, { recipient: change.recipient, materials, version: change.version, extended });
        }
      }
      if ((change.kind === "test" || change.kind === "result") && change.basis.startsWith("test-")) {
        this.#testBases.set(change.id, change.basis);
      }
      this.#versions.set(change.id, { kind: change.kind, version: change.version });
      if (change.kind === "question") {
        const question: Question = { id: change.id, version: change.version, targets: change.targets.map(t => ({ ...t, status: "open" })) };
        this.#questions.set(change.id, question);
        this.#events.push({ revision, question });
      }
    } else if (change.kind === "release") {
      if (!this.matches(change.question, "question", true)) return false;
      const key = change.question.id + ":" + change.question.version;
      if (change.wording === null) this.#wording.delete(key);
      else this.#wording.set(key, change.wording);
    } else {
      if (!this.matches(change.question, "question")) return false;
      if (change.kind === "clarification" && change.proof) {
        const proof = this.#proofs.get(change.proof.id);
        if (!proof || (proof.target !== change.target && "point-" + proof.target !== change.target) || !this.matches(change.proof, "result") || !this.matches(proof.test, "test")) return false;
      }
      const before = this.#questions.get(change.question.id)!;
      const link = this.link(change.question, change.target);
      if (!link) return false;
      let next: IndexedTarget;
      if (change.kind === "confirmation") {
        if (!link.decisive || link.kind === "point" || (link.status !== "resolved" && link.status !== "downgraded")) return false;
        next = { ...link, confirmed: change.basis };
      } else {
        const { confirmed, scope, ...rest } = link;
        next = { ...rest, status: change.status, proof: change.proof, basis: change.basis, scope: change.scope ?? null };
      }
      const question = { ...before, targets: before.targets.map(t => t.key !== change.target ? t : next) };
      this.#questions.set(question.id, question);
      this.#events.push({ revision, question });
    }
    this.#last = revision;
    return true;
  }

  held(provider: Provider, access?: string, materials?: readonly MaterialKind[]): boolean {
    return [...this.#restrictions.values()].some(rule => {
      if (rule.recipient && rule.recipient.provider !== provider) return false;
      // Only a positively identified separate local endpoint excludes a match.
      if (access?.startsWith("endpoint-") && rule.recipient?.access.startsWith("endpoint-") && access !== rule.recipient.access) return false;
      return !rule.materials || !materials || rule.materials.some(m =>
        !MATERIALS.includes(m as MaterialKind) || materials.includes(m as MaterialKind));
    });
  }

  summary(): SupportSummary {
    const count = (kind: SupportChange["kind"]) => [...this.#versions.values()].filter(v => v.kind === kind).length;
    const effects = this.effects();
    const targets = new Set(effects.map(t => t.target));
    const decisive = new Set(effects.filter(t => t.decisive).map(t => t.target));
    const open = new Set(effects.map(t => t.question.id)).size;
    const attention = effects.map(({ kind, id, decisive, status }) => ({ kind, id, decisive, status }));
    return { ...(attention.length ? { attention } : {}), questions: this.#questions.size, statements: count("statement"), open, targets: targets.size,
      decisive: decisive.size, restrictions: this.#restrictions.size, tests: count("test"), results: this.#proofs.size };
  }

  /** Validate against the question versions available at the snapshot revision.
   * Today's files cannot establish which of those links were stale then. */
  validEffects(effects: unknown): effects is QuestionEffect[] {
    const seen = new Set<string>();
    return Array.isArray(effects) && effects.every(e => {
      if (!object(e) || !keys(e, "question", "target", "kind", "id", "decisive", "status") ||
          !ref(e["question"]) || !id(e["target"]) ||
          !oneOf(e["status"], ["open", "confirm", "partial", "stale", "unchecked"])) return false;
      const link = this.link(e["question"], e["target"]);
      const key = e["question"].id + ":" + e["target"];
      if (!link || seen.has(key) || e["kind"] !== link.kind || e["id"] !== link.id || e["decisive"] !== link.decisive) return false;
      seen.add(key);
      return true;
    });
  }

  project(effects: QuestionEffect[]): PublicQuestion[] {
    const groups = new Map<string, PublicQuestion>();
    for (const { question, kind, id, decisive, status } of effects) {
      const key = question.id + ":" + question.version;
      const group = groups.get(key) ?? { wording: this.#wording.get(key) ?? null, targets: [] as OpenTarget[] };
      group.targets.push({ kind, id, decisive, status });
      groups.set(key, group);
    }
    return [...groups.values()];
  }

  output(at: number): PublicQuestion[] {
    const questions = new Map<string, Question>();
    for (const event of this.#events) {
      if (event.revision > at) break;
      questions.set(event.question.id, event.question);
    }
    const result: PublicQuestion[] = [];
    for (const q of questions.values()) {
      const targets: PublicQuestion["targets"] = [];
      for (const { kind, id, decisive, status } of q.targets) {
        if (status !== "resolved" && status !== "downgraded") targets.push({ kind, id, decisive, status });
      }
      if (targets.length) result.push({ wording: this.#wording.get(q.id + ":" + q.version) ?? null, targets });
    }
    return result;
  }
}

export const MATERIALS = ["structure", "guidance", "build", "source", "docs", "claims", "environment"] as const;
export type MaterialKind = typeof MATERIALS[number];
export interface ClarificationScope {
  mode: "files" | "all" | "external";
  files: string[];
  statements: string[];
}

type Of<K extends SupportChange["kind"]> = Extract<SupportChange, { kind: K }>;
export type SupportCommand = import("./test-evidence.js").TestCommand | Of<"statement" | "release">
  | (Omit<Of<"question">, "targets"> & { targets: (Omit<QuestionTarget, "key"> & { replaces?: string })[] })
  | (Omit<Of<"clarification">, "scope" | "proof" | "basis" | "status"> & {
      proof?: Version; status: "resolved" | "downgraded" | "partial"; scope: ClarificationScope | null })
  | Omit<Of<"confirmation">, "basis">
  | (Omit<Of<"restriction">, "recipient" | "materials" | "materialVersion"> & { provider: Provider | null; materials: MaterialKind[] | null });

export interface OpenTarget {
  kind: QuestionTarget["kind"];
  id: string;
  decisive: boolean;
  status: OpenEffect;
}
export interface QuestionEffect extends OpenTarget {
  question: Version;
  target: string;
}
export interface SupportBasis {
  carries(target: QuestionTarget, proof: Version): boolean;
  matchesTarget(target: QuestionTarget): boolean;
  compare(target: QuestionTarget, scope: ClarificationScope): string | null;
  confirmation(target: QuestionTarget): string | null;
}
export function validScopeSelection(v: unknown): v is ClarificationScope {
  return object(v) && keys(v, "mode", "files", "statements") && oneOf(v["mode"], ["all", "files", "external"])
    && Array.isArray(v["files"]) && v["files"].every(text) && (v["mode"] === "files") === !!v["files"].length
    && Array.isArray(v["statements"]) && v["statements"].every(id);
}
