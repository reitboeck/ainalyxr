import type { AgentInfo, Choice, Estimate, InputMaterial, Provider, RunInfo, Summary } from "./api.js";
import { language, T, type Lang } from "./i18n/index.js";

type Offer = Pick<Summary, "models" | "measured"> & Partial<Pick<Summary, "inputFactors">>;

/** An estimate as it holds for a provider (section 64): the input scaled by the provider's factor, the output as it was. */
export function scaledFor(offer: Offer, provider: Provider, material: InputMaterial = "code"): (estimate: Estimate) => Estimate {
  const factor = offer.inputFactors?.[provider]?.[material] ?? 1;
  return (estimate) => (factor === 1 ? estimate : { ...estimate, inputTokens: Math.round(estimate.inputTokens * factor) });
}

export const providerNames: Record<Provider, string> = { claude: "Claude", codex: "Codex", lmstudio: "LM Studio" };

export function effortText(effort: string | null, provider: Provider = "claude"): string {
  return effort ?? (provider === "lmstudio" ? T().agents.effortLmStudio : T().agents.effortClient);
}

export function offered(choice: Choice, models: Offer["models"]): Offer["models"][number] | null {
  return models.find((m) => m.provider === choice.provider && m.id === choice.model) ?? null;
}

/** The choice when the user switches to another provider: its first model, nothing passed on. */
export function firstOf(provider: Provider, models: Offer["models"]): Choice | null {
  const model = models.find((m) => m.provider === provider);
  return model ? { provider, model: model.id, effort: null } : null;
}

/** An effort the new model does not know is dropped, not translated. */
export function withModel(choice: Choice, id: string, models: Offer["models"]): Choice {
  const model = offered({ ...choice, model: id }, models);
  return { ...choice, model: id, effort: choice.effort !== null && model?.efforts.includes(choice.effort) ? choice.effort : null };
}

export function choiceText(choice: Choice, models: Offer["models"]): string {
  const model = offered(choice, models);
  const name = choice.provider === "claude" ? "" : `${providerNames[choice.provider]}, `;
  return `${name}${T().agents.withEffort(model?.label ?? choice.model, effortText(choice.effort, choice.provider))}${model ? "" : T().agents.unavailable}`;
}

/** Who gets what is sent, and by which way. Part of every question before a call. */
export function recipientText(choice: Choice, models: Offer["models"]): string {
  const t = T().agents;
  const model = t.withEffort(offered(choice, models)?.label ?? choice.model, effortText(choice.effort, choice.provider));
  if (choice.provider === "codex") return t.recipientCodex(model);
  if (choice.provider === "lmstudio") return t.recipientLmStudio(model);
  return t.recipientClaude(model);
}

/** What is particular about a provider and belongs into the question. */
export function providerLines(choice: Choice): string[] {
  if (choice.provider === "codex") {
    return [T().agents.codexTools];
  }
  if (choice.provider === "lmstudio") {
    return [T().agents.lmStudioLoad, T().agents.lmStudioLogs];
  }
  return [];
}

/** The estimate rests on calls with one model at the effort "high"; the client's default is not that everywhere. */
export function estimateNote(choice: Choice, offer: Offer): string | null {
  if (choice.provider === "claude" && choice.effort === "high" && offer.measured.includes(choice.model)) return null;
  if (offer.inputFactors?.[choice.provider]) return T().agents.estimateAdjusted(providerNames[choice.provider]);
  return T().agents.estimateNotMeasured;
}

/** Said with every result that was sent in spite of hits; empty otherwise. */
export function releasedText(run: RunInfo): string {
  const n = run.released?.length ?? 0;
  return n === 0 ? "" : T().agents.released(n);
}

/**
 * Said when an answer is in another language than the one set now: answers are never translated.
 * A result stored before languages existed carries none and is German.
 */
export function answerLangText(run: RunInfo | null | undefined): string {
  const lang: Lang = run?.lang ?? "de";
  return lang === language() ? "" : T().common.answerIn(T().common.langNames[lang]);
}

/** What answered, next to what was asked for. A run from before the choice existed names only the former. */
export function runText(run: RunInfo): string {
  const asked = run.requested;
  const released = (releasedText(run) && `, ${releasedText(run)}`) + (answerLangText(run) && `, ${answerLangText(run)}`);
  if (!asked) return run.model + released;
  const provider = asked.provider ?? "claude";
  const way = provider === "claude" ? "" : `${providerNames[provider]}, `;
  const answered = run.model || (provider === "codex" ? T().agents.codexUnnamed : T().agents.unknown);
  return T().agents.requested(answered, way, asked.model, effortText(asked.effort, provider)) + released;
}

/** Set when the provider reports that the requested model was not among those that ran. */
export function substituted(run: RunInfo): boolean {
  return run.requested !== undefined && run.model !== "" && !run.model.includes(run.requested.model);
}

export function signInText(agent: AgentInfo): string {
  const s = agent.signIn;
  const t = T().agents.signIn;
  if (agent.provider === "lmstudio") return t.notNeeded;
  if (!agent.used) return t.notAsked;
  if (s === null) return t.unknown;
  if (!s.signedIn) return t.signedOut;
  // "firstParty" is the client's value; only its label is translated.
  const provider = s.provider === "firstParty" ? t.firstParty : s.provider;
  return [t.signedIn, s.method && t.method(s.method), provider && t.provider(provider), s.plan && t.plan(s.plan)].filter(Boolean).join(", ");
}
