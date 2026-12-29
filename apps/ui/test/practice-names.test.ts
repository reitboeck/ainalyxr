import { afterEach, describe, expect, it } from "vitest";
import {
  exerciseQuestions, exerciseTests, offers, replayExercise, requiresFor,
  type Delivery, type ExerciseAction,
} from "../../../packages/core/src/practice.js";
import { material } from "../../service/src/kranich-material.js";
import { LANGUAGES, language, setLanguage } from "../src/app/i18n/index.js";
import {
  assignment, documentRef, documentTitle, enquiry, evidenceLabel, practiceEffect,
  practicePoint, practiceQuestion, prerequisites, releases, testTitle,
} from "../src/app/practice-names.js";

const save: ExerciseAction = {kind:"snapshot",name:"baseline"};
const update: ExerciseAction[] = [save,{kind:"advance",snapshot:1}];
const last: ExerciseAction[] = [...update,save,{kind:"finish",reason:"Reviewed"},{kind:"advance",snapshot:3}];

afterEach(() => setLanguage("de"));

describe.each(LANGUAGES)("Kranich presentation in %s", lang => {
  it("uses the attempt language even if the host uses another language", () => {
    const host = lang==="de" ? "en" : "de";
    setLanguage(host);
    for (const {id} of exerciseQuestions(lang)) {
      expect(practiceQuestion(lang,id)).toMatch(/\?$/);
      expect(practiceEffect(lang,id)).not.toBe("");
    }
    const s = replayExercise(false,[]).sheet;
    expect(practicePoint(lang,"DS3",s)).toBe(lang==="de" ?
      "Löschung nicht mehr benötigter Daten prüfen" : "Check deletion of data no longer needed");
    expect(practiceEffect(lang,"S9")).not.toMatch(/Einsatz und Risiken|Use and risks/);
    expect(documentRef(lang,"f1")).toContain("AGENTS."+lang+".md");
    expect(language()).toBe(host);
  });

  it("names every original without merging deliveries, excerpts, prerequisites or tests", () => {
    const titles = Object.keys(material[lang].cards).map(id => {
      const name = documentTitle(lang,id);
      expect(name).not.toBe(id);
      return name;
    });
    expect(new Set(titles).size).toBe(titles.length);
    for (const stage of Object.keys(releases) as Delivery[]) {
      expect(assignment(lang,stage)).not.toMatch(/\b(K[123]|X)\b/);
      expect(assignment(lang,stage)).not.toBe(documentTitle(lang,stage));
    }
    expect(documentTitle(lang,"L1")).not.toBe(documentTitle(lang,"l1"));
    expect(documentTitle(lang,"S")).not.toBe(documentTitle(lang,"01"));
    expect(documentTitle(lang,"L1")).toMatch(lang==="de" ? /Daten löschen/ : /Delete data/);
  });

  it("offers a question before issue and a title once the source is available", () => {
    for (const actions of [[],update,last]) {
      const s = replayExercise(false,actions).sheet;
      for (const id of offers(s)) {
        expect(enquiry(lang,id)).not.toBe(id);
        expect(enquiry(lang,id)).not.toContain(documentTitle(lang,id));
      }
      const missing = prerequisites(lang,s,requiresFor(s,"g"));
      expect(missing).toContain(enquiry(lang,"f0"));
      expect(missing.join(" ")).not.toContain(documentTitle(lang,"f1"));
      const received = replayExercise(false,[...actions,{kind:"issue",id:"f0"},{kind:"issue",id:"f1"}]).sheet;
      expect(prerequisites(lang,received,requiresFor(received,"g")).join(" ")).toContain(documentTitle(lang,"f1"));
    }
  });

  it("uses the reported version in later releases and the independent handover", () => {
    const seen = new Set<string>();
    const trials = [replayExercise(true,[]).sheet,...[[],update,last].map(actions => {
      const before = replayExercise(false,actions).sheet;
      const reports = offers(before).filter(id => /^\d+$/.test(id));
      return replayExercise(false,[...actions,...reports.map(id => ({kind:"issue" as const,id}))]).sheet;
    })];
    for (const sheet of trials) {
      for (const t of exerciseTests(sheet)) {
        const name = testTitle(lang,t.test);
        expect(name).toContain(t.foreign ? "R-23" : releases[sheet.stage]);
        expect(evidenceLabel(lang,t.test)).toBe(name);
        expect(name).not.toContain(t.test);
        seen.add(t.test);
        if (sheet.stage==="X") expect(material[lang].cards.x).toContain("| "+t.test+" | "+name.split(" · ").at(-1)+" |");
      }
    }
    expect(seen.size).toBe(18);
    expect(documentTitle(lang,"07")).toContain("R-23");
    expect(testTitle(lang,"N2-E")).not.toBe(testTitle(lang,"N3-E"));
  });

  it("keeps a custom check attached to its own line and position", () => {
    const sheet = replayExercise(false,[]).sheet;
    sheet.tasks = [{ref:"AGENTS.md 02",question:"A?"},{ref:"AGENTS.md 02",question:"A?"}];
    expect(practicePoint(lang,"GD-2",sheet)).toBe("A? · AGENTS.md 02 (GD-2)");
    expect(practicePoint(lang,"GD-3",sheet)).toBe("GD-3");
  });
});
