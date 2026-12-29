import { afterEach, describe, expect, it } from "vitest";
import { POINTS, QUESTIONS, pointsFor, type Conditions } from "../../../packages/core/src/classification.js";
import { LANGUAGES, setLanguage, T } from "../src/app/i18n/index.js";
import { targetName } from "../src/app/interview.js";
import { groupName, overviewName, planEffect, planName, planQuestion, pointName, pointRef, topicName } from "../src/app/names.js";
import { TOPICS } from "../src/app/point-help.js";
import { decisionLabel } from "../src/app/review.js";

afterEach(() => setLanguage("de"));

describe.each(LANGUAGES)("names in %s", lang => {
  it("covers the full catalogue, guidance, built-in environment rules and all plan questions", () => {
    setLanguage(lang);
    const fixed = [...POINTS.map(p => p.id), "GD0", "SN1", "SN2", "SN3", "SN4", "SN5"];
    expect(Object.keys(T().names.points).sort()).toEqual(fixed.sort());
    expect(new Set(fixed.map(pointName)).size).toBe(fixed.length);
    for (const id of fixed) {
      expect(pointName(id)).not.toContain(id);
      expect(pointRef(id)).toBe(pointName(id) + " (" + id + ")");
    }
    for (const id of TOPICS) {
      expect(topicName(id)).not.toBe(id);
      expect(groupName(id.slice(0, 2))).not.toBe(id.slice(0, 2));
    }
    for (const { id } of QUESTIONS) {
      expect(planQuestion(id, "")).toMatch(/\?$/);
      expect(planEffect(id, "")).not.toBe("");
      expect(planName(id)).not.toBe(id);
    }
    expect(targetName("S5")).toBe(lang === "de" ? "Dauerhafte Speicherung" : "Persistent storage");
  });

  it("distinguishes selecting, saving and looking up an existing decision", () => {
    setLanguage(lang);
    const { may, mayNot, record } = T().review.closing;
    expect([may, mayNot]).toEqual(lang === "de" ? ["Einsatz erlauben", "Einsatz ablehnen"] : ["Allow use", "Decline use"]);
    for (const [value, action] of [["darf", may], ["darfnicht", mayNot]] as const) {
      expect(decisionLabel(value)).not.toBe(action);
      expect(record(decisionLabel(value))).toContain(lang === "de" ? "speichern" : "Save");
    }
  });

  it("explains storage, deletion and the additional condition for protection", () => {
    setLanguage(lang);
    const applies = (S5: boolean, S4: boolean) => {
      const c: Conditions = { S2: false, S3: false, S4, S5, S7: false, S8: false, tests: false, trennung: false, ausschluss: false };
      return pointsFor(c, false, false).filter(p => p.applies && p.id.startsWith("DS")).map(p => p.id);
    };
    expect(applies(false, true)).toEqual([]);
    expect(applies(true, false)).toEqual(["DS1", "DS3"]);
    expect(applies(true, true)).toEqual(["DS1", "DS2", "DS3"]);
    expect(planEffect("S5", "")).toMatch(lang === "de" ? /gelöscht.*Geheimnisse.*Schutz.*Bei Nein/ : /deleted.*secrets.*protection.*If no/);
  });

  it("never resolves an unknown or historical reference by resemblance", () => {
    setLanguage(lang);
    expect(overviewName("L1")).not.toBe(pointName("L1"));
    for (const id of ["GD4", "EN8", "DS30", "constructor", "__proto__"]) {
      expect(pointRef(id)).toContain("(" + id + ")");
      expect(pointRef(id)).not.toContain(pointName("DS3"));
      expect(planQuestion(id, "original")).toBe("original");
    }
  });
});
