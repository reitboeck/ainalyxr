import { afterEach, describe, expect, it } from "vitest";
import { setLanguage } from "../src/i18n.js";
import {
  challengePrompt, checkPrompt, followUpPrompt, fixPrompt, sortPrompt, splitPrompt, estimateCheck, explainPrompt, LIST_LIMITS, MAX_FINDINGS_PER_POINT, OVERVIEW_QUESTIONS, overviewPrompt, promptTemplates, readCheckAnswer, SLOT_PATTERN,
  synthesisPrompt, triagePrompt, type FileEntry, type PromptKey,
} from "../src/index.js";

const entry = (path: string, kind: FileEntry["kind"] = "code"): FileEntry => ({ path, bytes: 40, lines: 2, sha256: "x", ext: ".py", language: "python", kind });
const code = [{ entry: entry("a/x.py"), text: "import y\nopen('f')\n" }];
const guidance = [{ entry: entry("README.md", "guidance"), text: "Tu dies.\n" }];
const overview = { state: "abc", allFiles: [code[0]!.entry, guidance[0]!.entry], guidance, code, relations: [{ from: "a/x.py", to: "a/y.py", line: 1 }], effects: [{ file: "a/x.py", line: 2, kind: "Dateien" as const }] };

/** A real prompt of each kind in the language now set. */
const real = (): Record<PromptKey, string> => ({
  triage: triagePrompt({
    state: "abc", dirs: [{ path: "a", files: 1, bytes: 40, lines: 2, extensions: ".py 1" }], files: ["a/x.py (2)"], filesCutOff: true, dirsCutOff: 2, relationsCutOff: 0,
    tools: ["Ghidra in tools/g"], guidance: [{ path: "README.md", text: "Tu dies." }], relations: ["a -> b: 1"], partBudgetBytes: 1000,
  }),
  part: overviewPrompt({ ...overview, part: { name: "Kern", index: 1, total: 2, others: ["Rand (Rest)"] } }),
  synthesis: synthesisPrompt([{ name: "Kern", answer: { L1: {} } }, { name: "Rand", answer: { L1: {} } }]),
  overview: overviewPrompt(overview),
  explain: explainPrompt({ state: "abc", file: code[0]!, uses: ["a/y.py"], usedBy: [], effects: overview.effects, claims: [] }),
  check: checkPrompt({ state: "abc", guidance, code, points: [{ id: "DF2", question: "Does a secret leave its route?", met: "Never.", facts: [], claims: [] }] }),
  fix: fixPrompt({
    state: "abc", guidance, code: new Map([["a/x.py", code[0]!.text]]),
    answer: { L4: { schichten: [{ name: "oben", pfade: ["a"], darf_benutzen: [] }] } },
    items: [{ kind: "schicht", key: "k", brk: { from: "a/x.py", to: "a/y.py", line: 1, fromLayer: "oben", toLayer: "unten" } }],
  }),
  sort: sortPrompt({ state: "abc", files: [{ path: "README.md", text: "Do this.\n" }] }).prompt,
  split: splitPrompt({ state: "abc", guidance }),
  challenge: challengePrompt("A claim", code),
  followup: followUpPrompt({
    state: "abc", subject: ["Prüfpunkt DF2: Verlässt ein Geheimnis den Weg?"], question: "Warum hier?", files: code,
    history: { sent: [{ id: "r1", anchor: { kind: "befund", finding: "f1" }, question: "Wo?", answer: { text: "Dort.", places: [], unseen: [] }, at: "t", files: {}, run: null }], omitted: 2 },
  }),
});

/** The answer form of a prompt: everything from its heading on. */
const form = (prompt: string): string => prompt.slice(Math.max(prompt.lastIndexOf("# Antwortform"), prompt.lastIndexOf("# Answer form")));
/** The JSON keys a form names, and the fixed values it offers as alternatives ("a" | "b"). */
const keysOf = (text: string): string[] => [...text.matchAll(/"([^"\s]+)":/g)].map((m) => m[1]!);
const tokensOf = (text: string): string[] => [...text.matchAll(/"([^"]*)"(?= \|)|(?<=\| )"([^"]*)"/g)].map((m) => m[1] ?? m[2]!);

describe("the prompts in English", () => {
  afterEach(() => setLanguage("de"));

  it("keep every key and fixed value of the German answer form, and say they stay as given", () => {
    const german = real();
    setLanguage("en");
    const english = real();
    for (const key of Object.keys(german) as PromptKey[]) {
      expect(keysOf(form(english[key])), key).toEqual(keysOf(form(german[key])));
      expect(tokensOf(form(english[key])), key).toEqual(tokensOf(form(german[key])));
      expect(form(english[key]), key).toContain("exactly as written here, in German");
      expect(form(english[key]), key).toContain("Write all free text in English.");
      expect(form(german[key]), key).not.toContain("English");
    }
  });

  it("set the same limits, never a quota, and ask what a limit left out", () => {
    setLanguage("en");
    const p = real();
    expect(p.overview).toContain(`L2: at most ${LIST_LIMITS.L2} entries`);
    expect(p.overview).toContain(`At most ${LIST_LIMITS.L7} paths`);
    expect(p.overview).toContain(`At most ${LIST_LIMITS.L8} entries`);
    expect(p.overview).toContain("Maximum numbers are limits, not targets");
    expect(p.overview).toContain('If you leave something out because of a maximum, name under "nicht_gesehen" what and how much.');
    expect(p.check).toContain(`At most ${MAX_FINDINGS_PER_POINT} findings per check point. That is a limit, not a target`);
    expect(p.check).toContain('If you leave something out because of the limit, name under "nicht_gesehen" what and how much.');
    expect(p.synthesis).toContain("L5: Every file that a part description assigns to a component");
    expect(p.synthesis).not.toContain('Every file under "# Code"');
    expect(p.overview).toContain("- L1: What does the product do?");
    expect(OVERVIEW_QUESTIONS[0]).toEqual(["L1", "What does the product do?"]);
  });

  it("are shown as templates of the English prompt, with English placeholders", () => {
    setLanguage("en");
    const sent = real();
    const templates = promptTemplates();
    expect(templates.map((t) => t.title)).toEqual(["Triage", "Overview of a part", "Summary of the parts", "Overview in one call", "Have a file commented", "Ask about check points", "Work instructions for contradictions", "Classify the Markdown files", "Split the guidance into requirements", "Follow-up question to a comment or a finding", "Countercheck of a finding"]);
    for (const template of templates) {
      let at = 0;
      for (const fixed of template.text.split(SLOT_PATTERN)) {
        const found = sent[template.key].indexOf(fixed, at);
        expect(found, `${template.key}: ${JSON.stringify(fixed.slice(0, 80))}`).toBeGreaterThanOrEqual(0);
        at = found + fixed.length;
      }
    }
    expect(templates.find((t) => t.key === "check")!.text).toContain("‹path and line count of every file in scope›");
  });

  it("leave German as it was after switching back, and the answers read the same in either language", () => {
    const before = real();
    setLanguage("en");
    real();
    expect(estimateCheck(10, 1, 0, 1).outputBasis).toBe("estimated, no measured call yet");
    const answer = { punkte: [{ punkt: "DF2", abweichung: "nein", begruendung: "No deviation found in the material.", befunde: [], nicht_gesehen: ["the runtime"] }] };
    const english = readCheckAnswer(answer, ["DF2"], new Map());
    setLanguage("de");
    expect(real()).toEqual(before);
    expect(OVERVIEW_QUESTIONS[0]).toEqual(["L1", "Was macht das Produkt?"]);
    expect(readCheckAnswer(answer, ["DF2"], new Map())).toEqual(english);
    expect(english[0]).toMatchObject({ id: "DF2", deviation: "nein", unseen: ["the runtime"] });
  });
});
