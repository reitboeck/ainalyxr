import type { UsageTotals } from "./api.js";
import { tokens } from "./api.js";
import { providerNames } from "./choice.js";
import { T } from "./i18n/index.js";
import { num } from "./report.js";

/**
 * The project's consumption in the status bar (decision 79): what the clients reported, never an
 * estimate. Short in the cell, exact in its title; calls whose consumption is unknown are named,
 * never counted as nothing. Null while there is no project.
 */
export function usageCell(u: UsageTotals | null | undefined): { label: string; title: string } | null {
  if (!u) return null;
  const t = T().shell.status;
  if (u.calls === 0) return { label: t.usageNone, title: t.usageNone };
  const unknown = u.unknown > 0;
  return {
    label: t.usage(tokens(u.inputTokens), tokens(u.outputTokens)) + (unknown ? t.usageUnknown(u.unknown) : ""),
    title: t.usageTitle(num(u.inputTokens), num(u.outputTokens)) + (unknown ? t.usageUnknownTitle(u.unknown) : ""),
  };
}

/** The name a model row goes by: provider and model, or "not named" when the client said neither. */
export function usageModel(provider: string | null, model: string | null): string {
  const name = provider && provider in providerNames ? providerNames[provider as keyof typeof providerNames] : provider;
  return [name, model].filter(Boolean).join(", ") || T().report.usageUnknownModel;
}
