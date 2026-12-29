import { testDigest } from "./review-store.js";
import {
  carries, changeTestEvidence, testStatus, type SupportVersion, MATERIALS, QUESTIONS, planOf, reviewKey, validScopeSelection, validSupportChange,
  type ClarificationScope, type Provider, type QuestionTarget, type StoredReview, type SupportBasis,
  type SupportChange, type SupportCommand, type SupportIndex,
} from "@ainalyxr/core";
import type { StateFacts, WorkingReview } from "./project-state.js";
import { dispatchKey } from "./project-dispatch.js";
import type { Connectors } from "./connectors.js";
import { S } from "./texts/index.js";

const refuse = (): never => { throw new Error(S().project.invalidSupport); };
const hash = (v: unknown) => dispatchKey(reviewKey(v));

/** Do not fingerprint credentials, client arguments or account identifiers. The
 * local CLI cannot attest to its account. Only different origins are distinguishable. */
export function accessFor(connectors: Connectors, provider: Provider) {
  if (provider === "lmstudio" && connectors.targets.lmstudio) {
    try {
      const url = new URL(connectors.targets.lmstudio.base);
      if (url.protocol === "http:" || url.protocol === "https:") return "endpoint-" + hash(url.origin);
    } catch { /* An unknown endpoint cannot disprove a match. */ }
  }
  return "unknown";
}

export class ProjectSupport implements SupportBasis {
  private readonly points;
  private readonly files;

  constructor(readonly index: SupportIndex, readonly working: WorkingReview, private readonly facts: StateFacts, private readonly current: StoredReview) {
    const { input } = working;
    this.points = new Set(input ? planOf(input.classification, input.statements).map(p => p.id) : []);
    this.files = new Map(facts.scoped.map(f => [f.path, f.sha256]));
    index.bind(this);
    if (input) {
      const effects = index.effects().filter(t => t.decisive);
      input.questions = {
        points: [...new Set(effects.filter(t => t.kind === "point" && t.target === this.key(t)).map(t => t.id))],
        settings: [...new Set(effects.filter(t => t.kind !== "point").map(t => t.id))],
      };
    }
  }

  private key({ kind, id }: Pick<QuestionTarget, "id" | "kind">): string | null {
    if (kind === "frame") return id === "threat" || id === "environment" ? "frame-" + id : null;
    if (kind === "classification") return QUESTIONS.some(q => q.id === id) ? "row-" + id : null;
    if (kind !== "point" || !this.points.has(id)) return null;
    // A replacement GD or EN point may reuse the same number.
    return /^(GD[1-9]|EN)/.test(id) ? hash([id, this.working.input?.criteria?.[id]]) : "point-" + id;
  }

  matchesTarget(t: QuestionTarget) { return this.key(t) === t.key; }

  compare(t: QuestionTarget, scope: ClarificationScope) {
    if (this.key(t) !== t.key) return null;
    const { input } = this.working;
    const paths = scope.mode === "all" ? [...this.files.keys()] : [...scope.files];
    if (paths.some(path => !this.files.has(path) || !this.facts.readable(path))) return null;
    const statements = scope.statements.map(id => [id, this.index.version(id, "statement")]);
    if (statements.some(([, version]) => !version)) return null;
    const standard = t.kind === "point" ? [input?.criteria?.[t.id], t.id === "GD0" ? input?.guidanceAcceptedAt : null] :
      t.id === "S13" || t.id === "environment" ? this.working.catalogueHash : null;
    return hash([t.key, standard, scope.mode, statements, paths.sort().map(p => [p, this.files.get(p)]),
      scope.mode === "all" ? this.facts.gaps : []]);
  }

  confirmation(t: QuestionTarget) {
    if (this.key(t) !== t.key) return null;
    if (t.kind === "frame") {
      const value = t.id === "threat" ? this.facts.frame.threat : this.facts.frame.environment;
      return value ? hash([t.key, value]) : null;
    }
    const row = this.working.input?.classification.rows.find(row => row.id === t.id);
    return row?.status === "confirmed" ? hash([t.key, row.value, row.reason]) : null;
  }

  /** Recheck both the direct setting and its corresponding classification row. */
  guard(ids: readonly string[], fix = false) {
    const blocked = this.index.effects().find(e => e.decisive && e.kind !== "point" && e.status !== "confirm" &&
      (fix || ids.includes(e.id)));
    if (blocked) throw new Error(S().project.questionBlocked(blocked.id));
  }

  carries(target: QuestionTarget, proof: SupportVersion) {
    return target.kind === "point" && !!this.working.input && carries(testStatus(this.current, this.working.input, target.id), proof);
  }

  update(command: SupportCommand, access: (provider: Provider) => string) {
    if (command?.kind === "test" || command?.kind === "result" || command?.kind === "retire") {
      const input = this.working.input;
      if (!input) return refuse();
      return changeTestEvidence(this.current, input, command, value => "test-" + testDigest(value)) ?? refuse();
    }
    const change = this.prepare(command, access);
    return { change, current: this.apply(this.current, change) };
  }

  private prepare(command: SupportCommand, access: (provider: Provider) => string): SupportChange {
    if (!command || typeof command !== "object") return refuse();
    const c = command;
    let change: SupportChange;
    switch (c.kind) {
      case "question": {
        if (!Array.isArray(c.targets)) return refuse();
        const remaining = new Map(this.index.currentTargets(c.id).map(t => [t.key, t]));
        const targets = c.targets.map(t => {
          const key = t && this.key(t);
          if (!key || Object.keys(t).some(k => !["kind", "id", "decisive", "replaces"].includes(k))) return refuse();
          // Only an explicit choice can replace a lost point. Never transfer its answer.
          const old = remaining.get(t.replaces ?? key);
          if (t.replaces !== undefined && (!old || this.matchesTarget(old) || t.kind !== "point")) return refuse();
          if (old && (old.decisive !== t.decisive || !remaining.delete(old.key))) return refuse();
          return { kind: t.kind, id: t.id, decisive: t.decisive, key };
        });
        if (remaining.size) return refuse();
        change = { ...c, targets };
        break;
      }
      case "statement":
      case "release": change = c; break;
      case "restriction": {
        if ("materialVersion" in c) return refuse();
        const { provider, materials, ...rest } = c;
        if (materials !== null && (!Array.isArray(materials) || !materials.every(m => MATERIALS.includes(m)))) return refuse();
        const previous = this.index.restriction(c.id);
        if (c.state === "lifted") {
          if (!previous) return refuse();
          change = { ...rest, materialVersion: 2, recipient: previous.recipient, materials: previous.materials };
        } else {
          if (c.version !== 1 || (c.state !== "unknown" && c.state !== "denied")) return refuse();
          change = { ...rest, materialVersion: 2, recipient: provider === null ? null : { provider, access: access(provider) }, materials };
        }
        break;
      }
      case "clarification":
      case "confirmation": {
        if (!c.question) return refuse();
        const link = this.index.link(c.question, c.target);
        if (!link || link.key !== this.key(link) || "basis" in c) return refuse();
        if (c.kind === "confirmation") {
          const basis = this.confirmation(link);
          if (!basis || !this.index.effects().some(e => e.question.id === c.question.id && e.target === c.target && e.status === "confirm")) return refuse();
          change = { ...c, basis };
        } else {
          if (!["partial", "resolved", "downgraded"].includes(c.status) || (c.status === "downgraded" && !link.decisive)) return refuse();
          if (c.status === "partial") {
            if (c.scope !== null || !c.source?.trim() || "proof" in c) return refuse();
            change = { ...c, proof: null, basis: null };
          } else {
            if (!validScopeSelection(c.scope)) return refuse();
            const basis = this.compare(link, c.scope);
            if (!basis) return refuse();
            if (c.proof && (c.status !== "resolved" || !this.carries(link, c.proof))) return refuse();
            change = { ...c, proof: c.proof ?? null, basis };
          }
        }
        break;
      }
      default: return refuse();
    }
    return validSupportChange(change) ? change : refuse();
  }

  /** Invalidate an earlier judgement in this very publication. Closing the
   * question later must not revive it. Only a fresh judgement drops the flag. */
  private apply(before: StoredReview, change: SupportChange): StoredReview {
    const affected = change.kind === "question" ? change.targets :
      change.kind === "clarification" ? [this.index.link(change.question, change.target)] :
      change.kind === "statement" ? this.index.dependingOn(change.id) : [];
    const verdicts = { ...before.verdicts };
    let invalidate = false;
    for (const t of affected) {
      if (!t?.decisive) continue;
      if (t.kind !== "point") invalidate = true;
      else if (t.key === this.key(t) && verdicts[t.id]?.v === "erfuellt") {
        verdicts[t.id] = { ...verdicts[t.id]!, questionChanged: true };
        invalidate = true;
      }
    }
    const decision = before.decision;
    return { ...before, verdicts, decision: invalidate && decision ? { ...decision, questionChanged: true } : decision };
  }
}
