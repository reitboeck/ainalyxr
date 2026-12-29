import { describe, expect, it } from "vitest";
import type { Choice } from "../src/app/api.js";
import { runText } from "../src/app/choice.js";
import { heldGroups, heldHits, heldTitle, releaseLines, withoutHeld, type Held } from "../src/app/held.js";

const opus: Choice = { provider: "claude", model: "claude-opus-5-5", effort: null };
const hit = (file: string, line = 1) => ({ file, line, pattern: "sk- key" });
const held = (name: string, hits = [hit("README.md"), hit(`${name}.py`)], choice = opus): Held => ({
  root: "/p", path: "/api/part", body: { name }, job: { kind: "part", target: name }, choice, hits, key: name,
  estimate: { inputTokens: 10_000, outputTokens: 20_000, outputBasis: "" },
});

describe("calls held because of possible secrets", () => {
  it("groups by recipient and effort, and lists a shared place once", () => {
    const groups = heldGroups([held("A"), held("B"), held("C", undefined, { ...opus, provider: "lmstudio", model: "q" })]);
    expect(groups.map((g) => g.held.map((h) => h.key))).toEqual([["A", "B"], ["C"]]);
    expect(heldHits(groups[0]!).map((h) => h.file)).toEqual(["README.md", "A.py", "B.py"]);
    expect(heldTitle(groups[0]!)).toBe("Nicht gesendet: 3 mögliche Geheimnisse. Betroffen: Projektüberblick des Teils „A“, Projektüberblick des Teils „B“.");
  });

  it("names every place, the recipient and what is stored before a release", () => {
    const many = Array.from({ length: 40 }, (_, i) => hit("a.py", i + 1));
    const text = releaseLines(heldGroups([held("A", many)])[0]!, "Opus bei Anthropic").join("\n");
    for (let i = 1; i <= 40; i++) expect(text).toContain(`a.py, Zeile ${i}: Schlüssel, der mit sk- beginnt`);
    expect(text).toContain("an Opus bei Anthropic");
    expect(text).toContain("unverschlüsselt");
    expect(text).toContain("10.000 Token Eingabe, 20.000 Token Ausgabe");
  });

  it("drops the call asked for anew and no other", () => {
    const all = [held("A"), held("B")];
    expect(withoutHeld(all, { root: "/p", path: "/api/part", body: { name: "A" } }).map((h) => h.key)).toEqual(["B"]);
    expect(withoutHeld(all, { root: "/q", path: "/api/part", body: { name: "A" } })).toHaveLength(2);
  });

  it("says at the result that it was sent in spite of hits", () => {
    const run = { model: "claude-opus-5-5", inputTokens: 1, outputTokens: 1, seconds: 1, at: "", requested: opus };
    expect(runText(run)).not.toContain("trotz");
    expect(runText({ ...run, released: [hit("a")] })).toMatch(/, trotz eines möglichen Geheimnisses gesendet$/);
    expect(runText({ ...run, released: [hit("a"), hit("b")] })).toMatch(/, trotz 2 möglicher Geheimnisse gesendet$/);
  });
});
