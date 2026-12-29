import type { AgentInfo, Provider } from "./api.js";

/** The providers ainalyxr can call, each with a section of its own in the agents view. */
export const PROVIDERS: readonly Provider[] = ["claude", "codex", "lmstudio"];

/** The installation ainalyxr calls for a provider, and the further ones of the same program it does not call. */
export function agentsOf(list: readonly AgentInfo[], provider: Provider): { used: AgentInfo | null; further: AgentInfo[] } {
  return { used: list.find((a) => a.used && a.provider === provider) ?? null, further: list.filter((a) => !a.used && a.id === provider) };
}

/** Agents of programs ainalyxr cannot call; listed so that nothing found stays unsaid. */
export function otherAgents(list: readonly AgentInfo[]): AgentInfo[] {
  return list.filter((a) => !(PROVIDERS as readonly string[]).includes(a.id));
}
