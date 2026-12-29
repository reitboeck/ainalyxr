import { challengePrompt } from "../src/challenge.js";
import { describe, expect, it } from "vitest";
import { checkPrompt, followUpPrompt, fixPrompt, sortPrompt, splitPrompt, explainPrompt, overviewPrompt, promptTemplates, SLOT_PATTERN, synthesisPrompt, triagePrompt, type FileEntry, type PromptKey } from "../src/index.js";

const entry = (path: string, kind: FileEntry["kind"] = "code"): FileEntry => ({ path, bytes: 40, lines: 2, sha256: "x", ext: ".py", language: "python", kind });
const code = [{ entry: entry("a/x.py"), text: "import y\nopen('f')\n" }];
const guidance = [{ entry: entry("README.md", "guidance"), text: "Tu dies.\n" }];
const overview = { state: "abc", allFiles: [code[0]!.entry, guidance[0]!.entry], guidance, code, relations: [{ from: "a/x.py", to: "a/y.py", line: 1 }], effects: [{ file: "a/x.py", line: 2, kind: "Dateien" as const }] };

/** A real prompt of each kind, with every optional section present. */
const real: Record<PromptKey, string> = {
  triage: triagePrompt({
    state: "abc", dirs: [{ path: "a", files: 1, bytes: 40, lines: 2, extensions: ".py 1" }], files: ["a/x.py (2)"], filesCutOff: true, dirsCutOff: 2, relationsCutOff: 0,
    tools: ["Ghidra in tools/g (Merkmal: Ordnername)"], guidance: [{ path: "README.md", text: "Tu dies." }], relations: ["a -> b: 1"], partBudgetBytes: 1000,
  }),
  part: overviewPrompt({ ...overview, part: { name: "Kern", index: 1, total: 2, others: ["Rand (Rest)"] } }),
  synthesis: synthesisPrompt([{ name: "Kern", answer: { L1: {} } }, { name: "Rand", answer: { L1: {} } }]),
  overview: overviewPrompt(overview),
  explain: explainPrompt({ state: "abc", file: code[0]!, uses: ["a/y.py"], usedBy: [], effects: overview.effects, claims: ["Zum Produkt: tut etwas"] }),
  check: checkPrompt({ state: "abc", guidance, code, points: [{ id: "DF2", question: "Verlässt ein Geheimnis den Weg?", met: "Nie.", facts: ["Name an a/x.py:2"], claims: [] }] }),
  fix: fixPrompt({
    state: "abc", guidance, code: new Map([["a/x.py", code[0]!.text]]),
    answer: { L4: { schichten: [{ name: "oben", pfade: ["a"], darf_benutzen: [] }] } },
    items: [{ kind: "schicht", key: "k", brk: { from: "a/x.py", to: "a/y.py", line: 1, fromLayer: "oben", toLayer: "unten" } }],
  }),
  sort: sortPrompt({ state: "abc", files: [{ path: "README.md", text: "Tu dies.\n" }, { path: "AGENTS.md", text: "x\n".repeat(4000) }] }).prompt,
  split: splitPrompt({ state: "abc", guidance }),
  challenge: challengePrompt("B1", code),
  followup: followUpPrompt({
    state: "abc", subject: ["Prüfpunkt DF2: Verlässt ein Geheimnis den Weg?"], question: "Warum hier?", files: code,
    history: { sent: [{ id: "r1", anchor: { kind: "befund", finding: "f1" }, question: "Wo?", answer: { text: "Dort.", places: [], unseen: [] }, at: "t", files: {}, run: null }], omitted: 2 },
  }),
};

describe("the prompts as the app shows them", () => {
  it("are the eleven prompts ainalyxr sends, each once", () => {
    expect(promptTemplates().map((t) => t.key)).toEqual(["triage", "part", "synthesis", "overview", "explain", "check", "fix", "sort", "split", "followup", "challenge"]);
  });

  it("show the fixed text of the prompt that is sent, word for word and in its order", () => {
    for (const template of promptTemplates()) {
      const sent = real[template.key];
      let at = 0;
      for (const fixed of template.text.split(SLOT_PATTERN)) {
        const found = sent.indexOf(fixed, at);
        expect(found, `${template.key}: ${JSON.stringify(fixed.slice(0, 80))}`).toBeGreaterThanOrEqual(0);
        at = found + fixed.length;
      }
    }
  });

  it("mark every piece of material as a placeholder, and the prompts that are sent hold no such mark", () => {
    for (const template of promptTemplates()) {
      expect(template.text.match(SLOT_PATTERN)?.length ?? 0).toBeGreaterThan(0);
      expect(real[template.key]).not.toMatch(SLOT_PATTERN);
      expect(template.text).not.toContain("Tu dies");
      expect(template.when.length).toBeGreaterThan(0);
    }
  });
});
