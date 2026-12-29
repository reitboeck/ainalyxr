import { describe, expect, it } from "vitest";
import { agentsOf, otherAgents } from "../src/app/agent-groups.js";
import type { AgentInfo } from "../src/app/api.js";

const agent = (id: string, path: string, used: boolean): AgentInfo =>
  ({ id, name: id, path, version: null, used, provider: used ? (id as AgentInfo["provider"]) : null, note: "", signInHint: null, signIn: null });

describe("the agents view, one section per provider", () => {
  const list = [agent("claude", "/a/claude", true), agent("claude", "/opt/homebrew/bin/claude", false), agent("codex", "/x/codex", true), agent("ollama", "/o/ollama", false)];

  it("puts the installation ainalyxr calls first and further ones of the same program beside it", () => {
    expect(agentsOf(list, "claude")).toEqual({ used: list[0], further: [list[1]] });
    expect(agentsOf(list, "lmstudio")).toEqual({ used: null, further: [] });
  });

  it("lists what ainalyxr cannot call apart, so that nothing found goes unsaid", () => {
    expect(otherAgents(list).map((a) => a.path)).toEqual(["/o/ollama"]);
  });
});

import { estimateNote, scaledFor } from "../src/app/choice.js";

describe("the estimate in a question, per provider (section 64)", () => {
  const offer = { models: [], measured: ["claude-opus-5-5"], inputFactors: { codex: { code: 0.75, text: 0.6, json: 0.6 } } };
  const e = { inputTokens: 200_000, outputTokens: 60_000, outputBasis: "" };

  it("scales the input for a provider with factors, and nothing else", () => {
    expect(scaledFor(offer, "codex", "json")(e)).toEqual({ ...e, inputTokens: 120_000 });
    expect(scaledFor(offer, "codex")(e).inputTokens).toBe(150_000);
    expect(scaledFor(offer, "claude", "json")(e)).toBe(e);
    expect(scaledFor({ models: [], measured: [] }, "codex")(e)).toBe(e);
  });

  it("says for Codex on what the estimate was adjusted, and that it holds for nothing else", () => {
    expect(estimateNote({ provider: "codex", model: "gpt-6.2-sol", effort: "high" }, offer)).toContain("20 Aufrufen mit GPT-6.2-Astra");
    expect(estimateNote({ provider: "claude", model: "claude-opus-5-5", effort: "high" }, offer)).toBeNull();
    expect(estimateNote({ provider: "lmstudio", model: "q", effort: null }, offer)).toContain("nicht gemessen");
  });
});
