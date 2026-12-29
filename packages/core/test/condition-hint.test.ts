import { afterEach, describe, expect, it } from "vitest";
import { conditionHint, pointsFor, setLanguage, type Conditions } from "../src/index.js";

// A condition such as "gilt, wenn: S3" names a question only by id. The hint gives its title for
// a look on hover; it explains the condition and says nothing about how the question was answered.

const none: Conditions = { S2: false, S3: false, S4: false, S5: false, S7: false, S8: false, tests: false, trennung: false, ausschluss: false };

describe("the hint to a condition", () => {
  afterEach(() => setLanguage("de"));

  it("names each question the condition names, once and in its order, and nothing else", () => {
    expect(conditionHint("S3")).toBe("S3: Geht selbst ins Netz");
    expect(conditionHint("S2 oder Daten von außen (gerechnet: S2 oder S3)")).toBe("S2: Nimmt Verbindungen an · S3: Geht selbst ins Netz");
    expect(conditionHint("S13")).toBe("S13: Rahmen der Zielumgebung");
    expect([conditionHint("immer"), conditionHint("Tests vorhanden"), conditionHint("S14"), conditionHint("")]).toEqual(["", "", "", ""]);
  });

  it("follows the language and leaves the condition itself as it is", () => {
    setLanguage("en");
    const re1 = pointsFor(none, false, false).find((p) => p.id === "RE1");
    expect(re1).toMatchObject({ when: "S3", whenHint: "S3: Goes onto the network itself" });
  });
});
