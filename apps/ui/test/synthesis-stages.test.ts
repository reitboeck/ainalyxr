import { afterEach, describe, expect, it } from "vitest";
import { overviewNotes } from "../src/app/gaps.js";
import { T, setLanguage } from "../src/app/i18n/index.js";

const plain = { uncovered: [], coverage: { unassigned: [], twice: [], unknown: [] }, limits: [] };

describe("a summary in stages as the app says it (section 62)", () => {
  afterEach(() => setLanguage("de"));

  it("names the stages and the groups above the overview, and that contradictions between groups are seen less well", () => {
    const [note] = overviewNotes({ ...plain, stages: [[["A", "B"], ["C", "D"]]] });
    expect(note).toContain("In 2 Stufen zusammengefasst");
    expect(note).toContain("Stufe 1 mit 2 Gruppen");
    expect(note).toContain("1. A, B; 2. C, D");
    expect(note).toContain("schlechter");
    expect(overviewNotes({ ...plain, stages: null })).toEqual([]);
    expect(overviewNotes(plain)).toEqual([]);
  });

  it("names each group's call in the list of analyses, and the joining as the summary", () => {
    expect(T().progress.jobs.synthesis("#1/2/3")).toBe("Zusammenfassung, Stufe 1, Gruppe 2 von 3");
    expect(T().progress.jobs.synthesis("/Users/x/projekt")).toBe("Zusammenfassung");
    setLanguage("en");
    expect(T().progress.jobs.synthesis("#2/1/2")).toBe("Summary, stage 2, group 1 of 2");
  });

  it("says in the question how many calls in which stages, and that it is cut only between whole parts", () => {
    const t = T().shell.ask.synthesis;
    expect(t.stages([2], 3)).toContain("erst 2 Gruppen von Teilen, zuletzt die Zusammenführung; zusammen 3 Aufrufe");
    expect(t.stages([6, 2], 9)).toContain("erst 6 Gruppen von Teilen, dann 2 Gruppen dieser Zusammenfassungen");
    expect(t.stages([2], 3)).toContain("nur zwischen ganzen Teilen");
    expect(T().shell.dialog.partTooLarge("Klein", "Kern", "")).toContain("„Kern“ allein passt nicht");
  });
});
