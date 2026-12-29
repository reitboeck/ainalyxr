import { describe, expect, it } from "vitest";
import type { AgentInfo, Choice, RunInfo, Summary } from "../src/app/api.js";
import { choiceText, estimateNote, firstOf, offered, providerLines, recipientText, runText, signInText, substituted, withModel } from "../src/app/choice.js";

const model = (provider: Choice["provider"], id: string, label: string, efforts: string[]): Summary["models"][number] => ({ provider, id, label, limits: { context: 1, output: 1 }, efforts });
const offer = {
  models: [model("claude", "claude-opus-5-5", "Opus 5.5", ["low", "max"]), model("claude", "claude-haiku-5-5", "Haiku 5.5", ["low", "max"]),
    model("codex", "gpt-x", "GPT-X", ["low", "ultra"]), model("lmstudio", "qwen/q", "Q", ["off", "on"])],
  measured: ["claude-opus-5-5"],
};
const choice = (provider: Choice["provider"], id: string, effort: string | null = null): Choice => ({ provider, model: id, effort });
const run = (answered: string, requested?: RunInfo["requested"]): RunInfo => ({ model: answered, inputTokens: 1, outputTokens: 1, seconds: 1, at: "", ...(requested ? { requested } : {}) });
const agent = (over: Partial<AgentInfo>): AgentInfo => ({ id: "claude", name: "Claude Code", path: "/x", version: null, used: true, provider: "claude", note: "", signInHint: null, signIn: null, ...over });

describe("choice in words", () => {
  it("names provider, model and effort, also when the provider decides the effort", () => {
    expect(choiceText(choice("claude", "claude-haiku-5-5", "max"), offer.models)).toBe("Haiku 5.5 (Aufwand: max)");
    expect(choiceText(choice("codex", "gpt-x"), offer.models)).toBe("Codex, GPT-X (Aufwand: Vorgabe des Clients)");
    expect(choiceText(choice("lmstudio", "qwen/q"), offer.models)).toBe("LM Studio, Q (Aufwand: Vorgabe von LM Studio)");
    expect(choiceText(choice("lmstudio", "weg"), offer.models)).toContain("nicht verfügbar");
  });
  it("says in the question who receives what is sent, and what is particular about the way", () => {
    expect(recipientText(choice("claude", "claude-opus-5-5"), offer.models)).toContain("bei Anthropic");
    expect(recipientText(choice("codex", "gpt-x"), offer.models)).toContain("bei OpenAI über Codex");
    expect(recipientText(choice("lmstudio", "qwen/q"), offer.models)).not.toMatch(/Anthropic|OpenAI/);
    expect(providerLines(choice("codex", "gpt-x")).join()).toContain("nichts gesendet");
    // "local" is LM Studio's word, not a fact ainalyxr can read.
    expect(providerLines(choice("lmstudio", "qwen/q")).join()).toContain("nicht erkennen");
    expect(providerLines(choice("claude", "claude-opus-5-5"))).toEqual([]);
  });
  it("drops an effort the next model does not know instead of translating it", () => {
    expect(withModel(choice("claude", "claude-opus-5-5", "max"), "claude-haiku-5-5", offer.models).effort).toBe("max");
    expect(withModel(choice("lmstudio", "anderes", "xhigh"), "qwen/q", offer.models).effort).toBeNull();
    expect(firstOf("codex", offer.models)).toEqual(choice("codex", "gpt-x"));
    expect(firstOf("codex", [])).toBeNull();
    expect(offered(choice("codex", "qwen/q"), offer.models)).toBeNull();
  });
  it("marks every unmeasured choice in the question", () => {
    expect(estimateNote(choice("claude", "claude-opus-5-5", "high"), offer)).toBeNull();
    for (const c of [choice("claude", "claude-opus-5-5"), choice("claude", "claude-opus-5-5", "low"), choice("claude", "claude-haiku-5-5"), choice("codex", "claude-opus-5-5"), choice("lmstudio", "qwen/q")]) {
      expect(estimateNote(c, offer)).toContain("nicht gemessen");
    }
  });
  it("shows what answered beside what was asked for and flags a different model", () => {
    const asked = choice("claude", "claude-opus-5-5");
    expect(substituted(run("claude-haiku-5-5, claude-opus-5-5", asked))).toBe(false);
    expect(substituted(run("claude-haiku-5-5", asked))).toBe(true);
    expect(substituted(run("claude-opus-5-5"))).toBe(false); // stored before the choice existed
    expect(runText(run("claude-opus-5-5"))).toBe("claude-opus-5-5");
    expect(runText(run("claude-opus-5-5", asked))).toContain("angefordert: claude-opus-5-5");
    // Stored before there were providers.
    expect(runText(run("claude-opus-5-5", { model: "claude-opus-5-5", effort: null } as Choice))).toContain("Vorgabe des Clients");
  });
  it("does not present the requested model as the answering one when the provider names none", () => {
    const codex = run("", choice("codex", "gpt-x", "low"));
    expect(runText(codex)).toBe("einem Modell, das Codex nicht nennt (angefordert: Codex, gpt-x, Aufwand: low)");
    expect(substituted(codex)).toBe(false);
  });
  it("does not turn an unknown sign-in into a signed-out or signed-in one", () => {
    expect(signInText(agent({}))).toBe("unbekannt");
    expect(signInText(agent({ used: false }))).toBe("nicht gefragt");
    expect(signInText(agent({ provider: "lmstudio", used: false }))).toBe("nicht nötig");
    expect(signInText(agent({ signIn: { signedIn: false, method: null, provider: null, plan: null } }))).toBe("nicht angemeldet");
    expect(signInText(agent({ signIn: { signedIn: true, method: "claude.ai", provider: "firstParty", plan: "max" } })))
      .toBe("angemeldet, über claude.ai, Anbieter: Anthropic direkt, Abo: max");
  });
});
