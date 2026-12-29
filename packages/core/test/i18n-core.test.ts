import { afterEach, describe, expect, it } from "vitest";
import {
  changedReview, classify, emptyClassification, emptyReview, FINDING_LABELS, frameOf, GROUPS, noteText, parseAnswer, planParts, POINTS, pointsFor, proposalsOf,
  QUESTIONS, readCatalogue, readCheckAnswer, resolveEnv, reviewOf, setLanguage, SITUATIONS, situationFile, SOURCE_TEXTS, toolFinds, UNKNOWN_LIMITS, VERDICT_LABELS,
  type ClassView, type Conditions, type FileEntry, type Readings, type ReviewInput,
} from "../src/index.js";

// The texts of the core follow the language set at the time they are read. What is stored or
// compared does not: a switch of the language must not reopen an answer or lose a result.

const readings = (over: Partial<Readings> = {}): Readings => ({
  effects: [], signals: [], links: [], guidance: [], packages: [], packageFiles: [], unreadablePackageFiles: [], notReadPackageFiles: [], tests: [], known: new Set(["a.py"]), ...over,
});
const none: Conditions = { S2: false, S3: false, S4: false, S5: false, S7: false, S8: false, tests: false, trennung: false, ausschluss: false };

afterEach(() => setLanguage("de"));

describe("the core in English", () => {
  it("shows the tables of the review and the classification in English, keys unchanged", () => {
    setLanguage("en");
    expect(VERDICT_LABELS.erfuellt).toBe("met");
    expect(FINDING_LABELS.stimmtnicht).toBe("does not hold");
    expect(GROUPS[0]).toEqual(["GD", "Guidance"]);
    expect(SOURCE_TEXTS.M).toBe("Only a person can evidence this.");
    expect(QUESTIONS.find((q) => q.id === "tests")).toMatchObject({ label: "\"Tests present\"", title: "Tests present", switches: "TE2, TE4, TE5, TE6" });
    expect(POINTS.find((p) => p.id === "TE2")).toMatchObject({ text: "tests check what is required", when: "tests present" });
    setLanguage("de");
    expect(VERDICT_LABELS.erfuellt).toBe("erfüllt");
    expect(POINTS.find((p) => p.id === "TE2")?.text).toBe("Tests prüfen das Verlangte");
  });

  it("keeps the values of the picks German and shows them by label", () => {
    setLanguage("en");
    const view = classify(proposalsOf(readings(), {}, "feindliche-quelle"), emptyClassification());
    const s12 = view.rows.find((r) => r.id === "S12")!;
    expect(s12.value).toBe("feindliche Quelle");
    expect(s12.labels["feindliche Quelle"]).toBe("hostile source");
    expect(view.hostile).toBe(true);
    expect(view.rows.find((r) => r.id === "S10")?.labels).toMatchObject({ normal: "normal", hoch: "high" });
  });

  it("binds a confirmation to the same basis in every language", () => {
    const resolved = () => resolveEnv({ kind: "simple", key: "dienst" }, []);
    const basis = () => proposalsOf(readings(), {}, "ki-fehler", resolved()).map((p) => p.basis);
    const german = basis();
    setLanguage("en");
    expect(basis()).toEqual(german);
    // The value shown is English, the situation's hash is not.
    expect(proposalsOf(readings(), {}, "ki-fehler", resolved()).find((p) => p.id === "S9")?.value).toBe(
      "Service in the intranet: The program runs as a service on a server in the own network. It can be reached from machines there, not from the internet. It reaches services in the own network.");
    expect(situationFile(SITUATIONS.find((s) => s.key === "dienst")!).hash).toBe("eingebaut:dienst:Vorschlag 3");
  });

  it("names the frame and the situations in English", () => {
    setLanguage("en");
    expect(SITUATIONS.map((s) => s.key)).toEqual(["einzel", "einzel-internet", "mobil", "platz", "dienst", "internet"]);
    expect(SITUATIONS[0]!.catalogue.own.map((p) => [p.id, p.text, p.rule])).toEqual([["SN1", "Does not go onto the network", { forbid: "Netz" }], ["SN2", "Takes no connections", { forbid: "Eingang" }]]);
    expect(resolveEnv({ kind: "unknown" }, []).label).toBe("not known yet");
    const frame = frameOf(null, [], readings(), null);
    expect([frame.problem, frame.proposal]).toEqual(["The target environment is not laid down.", "Version 3"]);
    expect(pointsFor(none, false, false, SITUATIONS.find((s) => s.key === "internet")!.catalogue).find((p) => p.id === "SN4")).toMatchObject({ when: "always", text: "Sign-in at every entry" });
  });

  it("refuses in English and keeps the keys of the file in the reason", () => {
    setLanguage("en");
    expect(readCatalogue("{", new Set())).toEqual({ error: "The file is not valid JSON." });
    expect(readCatalogue(JSON.stringify({ ainalyxr_katalog: 1, name: "x", fassung: 1, betreiber: "y", beschreibung: "z", punkte: [{ id: "X1", text: "t", pflicht: true }] }), new Set()))
      .toEqual({ error: "Catalogue.punkte[0].id: \"X1\" does not have the form EN and a number, such as EN1." });
    expect(() => noteText("  ")).toThrow("An empty note is not saved.");
    expect(() => parseAnswer("{\"a\":")).toThrow("The answer is not complete JSON, so it is cut off or in the wrong form. It is discarded.");
    expect(() => readCheckAnswer({ punkte: [{ punkt: "DF2", abweichung: "vielleicht", begruendung: "x" }] }, ["DF2"], new Map()))
      .toThrow("For DF2 a valid deviation is missing (ja, nein, teilweise, unklar). The answer is discarded.");
  });

  it("explains the check points in English", () => {
    setLanguage("en");
    const conditions: Conditions = { ...none, S3: true };
    const classification: ClassView = {
      rows: [], points: pointsFor(conditions, false, false), total: 16, confirmed: 16, need: "normal", hostile: false,
      fixed: null, wasFixed: null, reopened: [], environment: null,
    };
    const input: ReviewInput = {
      classification, readings: readings(), relations: [], importsRead: true, overview: null, now: new Map(), scoped: [], guidance: [], state: "abc",
    };
    const view = reviewOf(emptyReview(), input);
    expect(view.points[0]).toMatchObject({ id: "GD0", text: "Guidance accepted as the standard", notAsked: "Whether the guidance counts as the standard is for you to decide." });
    expect(view.points.find((p) => p.id === "CX2")).toMatchObject({ question: "Do the actual connections to the outside match the ones described?", facts: [{ text: "No network access by the fixed name list. A hit is a place to look at; no hit does not mean there is none." }] });
    expect(() => changedReview(emptyReview(), { bulk: ["MI2"] }, input, "2026-12-04T12:00:00Z")).toThrow("Check points exist only once the classification is laid down.");
  });

  it("keeps the name of the rest part, which results are stored by, and says the rest in English", () => {
    setLanguage("en");
    const file: FileEntry = { path: "tools/X.java", bytes: 100, lines: 3, sha256: "x", ext: ".java", language: "java", kind: "code" };
    expect(planParts([file], [], 0, UNKNOWN_LIMITS).map((p) => [p.name, p.content, p.note])).toEqual([["Übrige Dateien", "Files in scope that the plan assigned to no part.", "not assigned by the plan"]]);
    expect(toolFinds(["t/ghidraRun", "t/Ghidra/application.properties"], () => null).map((f) => f.what)).toEqual(["Ghidra, installed"]);
  });
});
