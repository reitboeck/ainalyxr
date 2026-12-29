/**
 * Who a call can go to, with which model and effort, and what is known about the limits.
 *
 * The client `claude` has no command that lists its models, so its list is fixed; the limits
 * are taken from Anthropic's model reference (state of 2026-11-03), not measured here. For
 * the other providers the service reads the models from the provider itself. Whether a
 * sign-in may use a model shows only when it is called.
 */

export const PROVIDERS = ["claude", "codex", "lmstudio"] as const;
export type Provider = (typeof PROVIDERS)[number];

/** What a call is made with. `effort` null passes nothing on: the provider's own default applies. */
export interface Choice { readonly provider: Provider; readonly model: string; readonly effort: string | null }

export interface Limits { readonly context: number; readonly output: number }

export interface ModelInfo {
  readonly provider: Provider;
  readonly id: string;
  readonly label: string;
  readonly limits: Limits;
  /** What this model takes as effort, in its provider's own words. */
  readonly efforts: readonly string[];
}

const current: Limits = { context: 1_000_000, output: 128_000 };
const claude = (id: string, label: string): ModelInfo => ({ provider: "claude", id, label, limits: current, efforts: ["low", "medium", "high", "xhigh", "max"] });

export const CLAUDE_MODELS: readonly ModelInfo[] = [
  claude("claude-fable-5-2", "Fable 5.2"), claude("claude-opus-5-5", "Opus 5.5"),
  claude("claude-sonnet-5-5", "Sonnet 5.5"), claude("claude-haiku-5-5", "Haiku 5.5"),
];

/** For a model that is not in the list: small enough not to start a call that cannot fit. */
export const UNKNOWN_LIMITS: Limits = { context: 200_000, output: 64_000 };

export function modelOf(choice: Choice, models: readonly ModelInfo[]): ModelInfo | null {
  return models.find((m) => m.provider === choice.provider && m.id === choice.model) ?? null;
}

export function limitsOf(choice: Choice, models: readonly ModelInfo[]): Limits {
  return modelOf(choice, models)?.limits ?? UNKNOWN_LIMITS;
}

/**
 * The estimate was fitted to calls with this model at the effort "high" only. Those calls passed
 * no effort, but the user's own settings of the client set "high" then. Without them the client's
 * default is another, and it differs between client versions (2.1.335: "medium" at a local
 * stand-in, 2.1.216: "high"), so "the client's default" is not measured, whatever it is today.
 */
export const MEASURED_EFFORT = "high";
export function isMeasured(choice: Choice): boolean {
  return choice.provider === "claude" && choice.model === "claude-opus-5-5" && choice.effort === MEASURED_EFFORT;
}

/**
 * Reads the shape of a choice without asking whether it is on offer now. A choice stored
 * before there were several providers names none; it was made for `claude`.
 */
export function shapeOfChoice(value: unknown): Choice | null {
  if (typeof value !== "object" || value === null) return null;
  const { provider = "claude", model, effort = null } = value as Record<string, unknown>;
  if (!PROVIDERS.includes(provider as Provider) || typeof model !== "string" || model === "") return null;
  if (effort !== null && typeof effort !== "string") return null;
  return { provider: provider as Provider, model, effort };
}

/** Reads a choice from outside. Only offered values pass: they become program arguments. */
export function readChoice(value: unknown, models: readonly ModelInfo[]): Choice | null {
  const choice = shapeOfChoice(value);
  const model = choice && modelOf(choice, models);
  if (!choice || !model) return null;
  return choice.effort === null || model.efforts.includes(choice.effort) ? choice : null;
}
