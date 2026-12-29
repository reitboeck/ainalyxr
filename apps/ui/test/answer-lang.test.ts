import { afterEach, describe, expect, it } from "vitest";
import type { RunInfo } from "../src/app/api.js";
import { answerLangText, runText } from "../src/app/choice.js";
import { setLanguage } from "../src/app/i18n/index.js";

const run = (lang?: "de" | "en"): RunInfo => ({ model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at: "2026-12-04T10:00:00Z", ...(lang ? { lang } : {}) });

describe("the language of an answer", () => {
  afterEach(() => setLanguage("de"));

  it("is said only when it differs from the language set, and a result without one is German", () => {
    expect(answerLangText(run())).toBe("");
    expect(answerLangText(run("de"))).toBe("");
    expect(answerLangText(run("en"))).toBe("Antwort auf Englisch, nicht übersetzt");
    expect(runText(run("en"))).toBe("m, Antwort auf Englisch, nicht übersetzt");
    setLanguage("en");
    expect(answerLangText(run())).toBe("answer in German, not translated");
    expect(answerLangText(run("en"))).toBe("");
  });
});
