import { afterEach, describe, expect, it } from "vitest";
import { dirLabel, excludedText, ROOT_DIR, type AgentInfo, type Job, type Quota, type StoredProject } from "../src/app/api.js";
import { signInText } from "../src/app/choice.js";
import { releaseLines, type Held } from "../src/app/held.js";
import { setLanguage } from "../src/app/i18n/index.js";
import { failureText, jobLabel } from "../src/app/notices.js";
import { stepText } from "../src/app/progress.js";
import { stateLine } from "../src/app/projects.js";
import { quotaLine, quotaText, quotaTitle } from "../src/app/quota.js";
import { toolsHint, toolsLine, type ToolRow } from "../src/app/tools.js";

const project = (over: Partial<StoredProject> = {}): StoredProject => ({
  id: "p1", root: "/p", exists: true, openedAt: null, changedAt: null,
  frame: { threat: true, environment: true }, triage: true, parts: 2, overview: false, classification: "festgelegt",
  review: { verdicts: 1, decision: "darfnicht" }, comments: 0, notes: 0, files: 1, bytes: 300, ...over,
});
const job = (over: Partial<Job> = {}): Job => ({ id: "1", kind: "check", target: "S1,S2", status: "failed", startedAt: "2026-12-03T12:26:57.755Z", ...over });
// No `error`: the failure text then says that the call failed.
const tool = (over: Partial<ToolRow> = {}): ToolRow =>
  ({ what: "Ghidra", mark: "ghidraRun", paths: ["w/ghidra"], files: 10, scoped: 0, out: true, by: null, ...over });

describe("the texts of projects, agents, held calls, quota, progress and prompts in English", () => {
  afterEach(() => setLanguage("de"));

  it("describe a stored project; stored values such as the decision stay as they are", () => {
    setLanguage("en");
    expect(stateLine(project())).toBe("Use and risks specified · Review scope · Overviews of 2 parts · Review plan confirmed · 1 verdict · Use declined");
  });

  it("name the root folder and a job by its kind", () => {
    setLanguage("en");
    expect([dirLabel(ROOT_DIR), excludedText([ROOT_DIR]), excludedText([])]).toEqual(["(root)", "the files directly in the root directory", "no folders"]);
    expect(jobLabel(job())).toBe("Question on the check points S1,S2");
    expect(failureText(job())).toMatch(/^Question on the check points S1,S2, started at \d\d:\d\d:57: The call failed\.$/);
    expect(stepText(job({ status: "running", progress: { phase: "begonnen", live: true, since: "2026-12-03T12:27:00Z", key: null, line: null, lines: null, files: 0, lastFile: null, chars: 0 } })))
      .toBe("The model is working, no text yet");
  });

  it("say what was held back and what a release covers", () => {
    setLanguage("en");
    const held: Held = {
      root: "/p", path: "/api/triage", body: {}, job: { kind: "triage", target: "/p" }, choice: { provider: "claude", model: "opus", effort: null },
      hits: [{ file: ".env.example", line: 3, pattern: "sk- key" }], key: "k", estimate: { inputTokens: 12_000, outputTokens: 2_000, outputBasis: "" },
    };
    const lines = releaseLines({ choice: held.choice, held: [held] }, "Opus");
    expect(lines[0]).toBe("Triage: What is sent is what stood in the question before, including these places in plain text, in one call to Opus.");
    expect(lines[1]).toBe(".env.example, line 3: key that begins with sk-");
    expect(lines.at(-1)).toBe("Estimated consumption: 12,000 input tokens, 2,000 output tokens.");
  });

  it("speak of the quota, the sign-in and the tools", () => {
    setLanguage("en");
    const quota: Quota = { at: "2026-12-03T20:00:00Z", status: "allowed", windows: [{ id: "seven_day", used: 0.42, resetsAt: null }], overage: false };
    expect(quotaText(quota, Date.parse("2026-12-03T22:00:00Z"))).toBe("Quota: Week: 58% left");
    expect(quotaTitle(quota, Date.parse("2026-12-03T22:00:00Z"))).toMatch(/^Quota: Week: 58% left \(as of .+\)$/);
    expect(quotaLine("codex", null, 0)).toBe("Remaining quota: not known yet. ainalyxr asks Codex on “Search again” and after every Codex call.");
    const agent: AgentInfo = { id: "c", name: "Claude", path: "/c", version: "1", used: true, provider: "claude", note: "", signInHint: null,
      signIn: { signedIn: true, method: "OAuth", provider: "firstParty", plan: null } };
    expect(signInText(agent)).toBe("signed in, through OAuth, provider: Anthropic directly");
    expect(toolsHint(["Ghidra", "REA"], 0)).toBe("No analysis tool recognised. The search looks only for Ghidra and REA, by fixed marks and without AI. That does not mean there is none in the directory.");
    expect(toolsLine([tool(), tool({ out: false }), tool({ out: false })])).toBe("Analysis tools recognised: 3. Of these, one is excluded, 2 not; see “Scope”.");
  });
});
