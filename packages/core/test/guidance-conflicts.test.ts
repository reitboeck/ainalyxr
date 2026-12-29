import { afterEach, describe, expect, it } from "vitest";
import { promptTemplates, reachedLimits, setLanguage } from "../src/index.js";

// The overview also compares the guidance files with each other (user decision, 2026-12-05).

describe("contradictions between guidance files", () => {
  afterEach(() => setLanguage("de"));

  it("are asked for in the overview, in each part and taken over by the summary, in both languages", () => {
    for (const lang of ["de", "en"] as const) {
      setLanguage(lang);
      const asking = promptTemplates().filter((p) => p.text.includes('"vorgabe_widersprueche"')).map((p) => p.key);
      expect([lang, asking]).toEqual([lang, ["part", "synthesis", "overview"]]);
    }
  });

  it("count against their limit like the other lists", () => {
    expect(reachedLimits({ vorgabe_widersprueche: Array.from({ length: 12 }, () => ({})) })).toEqual(["VW"]);
    expect(reachedLimits({ vorgabe_widersprueche: [] })).toEqual([]);
  });
});
