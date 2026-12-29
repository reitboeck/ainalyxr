import { changeTestEvidence, type TestCommand } from "../src/test-evidence.js";
import { evidenced } from "./evidence-fixture.js";
import { changeCycle, closedReport, cycleResult, cycleView, historicalReview, type CycleAction, type ReviewEntry } from "../src/index.js";
import { reviewKey, reviewEntry, findingHistory, reviewAssessment } from "../src/review-history.js";
import { describe, expect, it } from "vitest";
import { pointsFor, type ClassView, type Conditions, type Readings } from "../src/classification.js";
import { readNoteChange } from "../src/notes.js";
import {
  changedReview, cyclesOf, emptyReview, factsOf, readCheckAnswer, readReview, readReviewChange, reviewOf, ROUND_POINTS, roundOf, withAnswers, withGroupAnswers, withHint, type LookHint, type ReviewInput, type StoredReview,
} from "../src/review.js";
import { POINTS } from "../src/classification.js";
import { checkPrompt, claimsOf, docsShift } from "../src/review.js";
import { testChecksOf } from "../src/classification.js";
import { guidanceBasis, guidanceNote, guidanceShift } from "../src/sorting.js";

const conditions: Conditions = { S2: false, S3: true, S4: true, S5: true, S7: false, S8: true, tests: true, trennung: true, ausschluss: false };
const view = (fixed = true): ClassView => ({
  rows: [], points: pointsFor(conditions, false, false), total: 16, confirmed: 16, need: "normal", hostile: false,
  fixed: fixed ? { at: "2026-12-04T10:00:00Z", state: "abc", overviewAt: "2026-12-04T09:00:00Z" } : null, wasFixed: null, reopened: [], environment: null,
});
const readings: Readings = {
  effects: [], links: [{ file: "a.py", line: 3, protocols: ["HTTP"], target: "example.org", port: null }],
  signals: [{ file: "a.py", line: 5, kind: "Geheimnis" }], guidance: [], packages: [], packageFiles: [], unreadablePackageFiles: [], notReadPackageFiles: [], tests: [], known: new Set(["a.py", "b.py", "README.md"]),
};
const hash = (c: string) => c.repeat(64);
const input = (over: Partial<ReviewInput> = {}): ReviewInput => ({
  classification: view(), readings, relations: [{ from: "a.py", to: "b.py", line: 1 }], importsRead: true, overview: null,
  now: new Map([["a.py", hash("a")], ["b.py", hash("b")], ["README.md", hash("r")]]), scoped: ["a.py", "b.py", "README.md"], guidance: ["README.md"], state: "abc",
  ...over,
});
const at = "2026-12-04T12:00:00Z";
let k = 0;
const newId = () => `f${++k}`;
const texts = new Map([["a.py", "import b\nx = 1\nurl = 'http://example.org'\n\nlog(kennwort)\n"]]);

/** An answer to DF2 with one finding whose quote stands at its place. */
const answered = (s: StoredReview = emptyReview(), when = at) => withAnswers(s, readCheckAnswer({
  punkte: [{ punkt: "DF2", abweichung: "ja", begruendung: "Das Kennwort geht ins Protokoll.", befunde: [{ aussage: "Kennwort im Protokoll", einstieg: "Aufruf", weg: "Abgleich", schutz: "Kein Filter erkennbar", wirkung: "Doppelte Ausgabe", annahmen: "Bei Wiederholung", fundstellen: [{ datei: "a.py", zeilen: "5", zitat: "log(kennwort)" }] }], nicht_gesehen: [] }],
}, ["DF2"], texts), { at: when, files: { "a.py": hash("a") }, state: "abc", run: {}, newId });

describe("the check points", () => {
  it("are the applying points of the laid-down classification and GD0, which is mandatory", () => {
    const r = reviewOf(emptyReview(), input());
    expect(r.points[0]).toMatchObject({ id: "GD0", must: true, verdict: "offen" });
    expect(r.points.some((p) => p.id === "SE1")).toBe(false); // S2 is no
    expect(r.points.filter((p) => p.must).map((p) => p.id)).toEqual(["GD0", "CX2", "DS2", "DF2", "DF3", "SE3", "SC1", "SC3", "TE3", "UB2"]);
  });

  it("are refused while the classification is not laid down", () => {
    expect(() => changedReview(emptyReview(), { verdict: { id: "MA1", v: "erfuellt" } }, input({ classification: view(false) }), at)).toThrow(/festgelegt/);
  });

  it("know as automatically evidenced only what ainalyxr read itself, and never store it", () => {
    expect(reviewOf(emptyReview(), input()).points.find((p) => p.id === "MI2")?.verdict).toBe("auto");
    expect(reviewOf(emptyReview(), input({ importsRead: false })).points.find((p) => p.id === "MI2")?.verdict).toBe("offen");
    expect(cyclesOf([{ from: "a", to: "b", line: 1 }, { from: "b", to: "a", line: 1 }])).toEqual([["a", "b"]]);
  });
});

describe("the rounds (decision 84)", () => {
  it("put every fixed point a model is asked about into exactly one round, except MI2 and SC2", () => {
    const inRounds = Object.values(ROUND_POINTS).flat();
    expect(new Set(inRounds).size).toBe(inRounds.length);
    const asked = POINTS.map((p) => p.id).filter((id) => !["CX1", "NA2", "SC3", "TE3", "TE4", "MI2", "SC2"].includes(id));
    expect([...inRounds].sort()).toEqual([...asked].sort());
    expect(roundOf("MI2", undefined, false)).toBeNull();
    expect(roundOf("SC2", undefined, false)).toBeNull();
    expect(roundOf("TE3", undefined, false)).toBeNull();
    expect(roundOf("GD0", undefined, false)).toBeNull();
  });

  it("put a statement with the fixed points that ask the same, behaviour and the rest into a round of its file", () => {
    expect(roundOf("GD4", { kind: "ausschluss", file: "AGENTS.md" }, false)?.key).toBe(roundOf("UB3", undefined, false)?.key);
    expect(roundOf("GD5", { kind: "test", file: "SPEC.md" }, false)?.key).toBe("abgleich");
    expect(roundOf("GD6", { kind: "sicherheit", file: "SPEC.md" }, false)?.key).toBe(roundOf("DF2", undefined, false)?.key);
    const a = roundOf("GD7", { kind: "verhalten", file: "SPEC.md" }, false)!;
    const b = roundOf("GD8", { kind: "sonst", file: "AGENTS.md" }, false)!;
    expect(a).toMatchObject({ key: "vorgabe SPEC.md", title: "Vorgabe SPEC.md" });
    expect(b.key).not.toBe(a.key);
    expect(roundOf("EN1", undefined, true)?.key).toBe("umgebung");
  });

  it("stand at each point of the view", () => {
    const r = reviewOf(emptyReview(), input());
    expect(r.points.find((p) => p.id === "DF2")?.round).toMatchObject({ key: "daten", title: "Geheimnisse und Daten" });
    expect(r.points.find((p) => p.id === "MI2")?.round).toBeNull();
    expect(r.points.find((p) => p.id === "GD0")?.round).toBeNull();
  });
});

describe("a verdict", () => {
  it("needs a reason for not applicable and for a residual risk, which keeps what stood before", () => {
    expect(() => changedReview(emptyReview(), { verdict: { id: "DF2", v: "risiko" } }, input(), at)).toThrow(/Begründung/);
    const s = changedReview(emptyReview(), { verdict: { id: "DF2", v: "nicht", reason: "" } }, input(), at);
    const r = changedReview(s, { verdict: { id: "DF2", v: "risiko", reason: "Protokoll bleibt am Platz" } }, input(), "2026-12-04T13:00:00Z");
    expect(r.verdicts["DF2"]).toMatchObject({ v: "risiko", prev: { v: "nicht", at } });
  });

  it("cannot be met while a finding at the point holds, and the point is then not met", () => {
    let s = answered();
    const f = s.findings[0]!;
    expect(f).toMatchObject({ n: 1, point: "DF2", places: [{ status: "ok" }] });
    s = changedReview(s, { finding: { id: f.id, v: "stimmt" } }, input(), at);
    expect(reviewOf(s, input()).points.find((p) => p.id === "DF2")).toMatchObject({ verdict: "nicht", because: expect.stringMatching(/B1/) });
    expect(() => changedReview(s, { verdict: { id: "DF2", v: "erfuellt" } }, input(), at)).toThrow(/Befund/);
  });

  it("of GD0 is only a residual risk until the guidance is split and accepted", () => {
    expect(() => changedReview(emptyReview(), { verdict: { id: "GD0", v: "erfuellt" } }, input(), at)).toThrow(/angenommen/);
  });

  it("is marked stale when a file it rests on changes, never reset, and then does not count", () => {
    const s = changedReview(emptyReview(), { verdict: { id: "DF2", v: "risiko", reason: "x" } }, input(), at);
    const later = input({ now: new Map([["a.py", hash("c")], ["b.py", hash("b")], ["README.md", hash("r")]]) });
    const p = reviewOf(s, later).points.find((x) => x.id === "DF2")!;
    expect(p).toMatchObject({ verdict: "risiko", stale: ["a.py"] });
    expect(reviewOf(s, later).rule.stale).toEqual(["DF2"]);
  });
});

describe("the bulk confirmation", () => {
  it("binds both kinds of MI2 verdict to the whole scope even when hashes on disk stay the same", () => {
    const narrow = input({ scoped: ["a.py", "README.md"], relations: [] });
    const point = (s: StoredReview, i: ReviewInput) => reviewOf(s, i).points.find((p) => p.id === "MI2")!;
    const bulk = changedReview(emptyReview(), { bulk: ["MI2"] }, narrow, at);
    expect(point(bulk, input()).stale).toEqual(["b.py"]);
    const manual = changedReview(bulk, { verdict: { id: "MI2", v: "erfuellt" } }, input(), at);
    expect(point(manual, input()).stale).toEqual([]);
    expect(point(manual, narrow).stale).toEqual(["b.py"]);
    expect(point(bulk, { ...narrow, importsRead: false }).stale.length).toBeGreaterThan(0);
    expect(point(emptyReview(), input({ scoped: ["README.md"], relations: [] })).verdict).toBe("offen");
  });

  it("takes only unremarkable points, never a mandatory one", () => {
    const s = changedReview(emptyReview(), { bulk: ["MI2"] }, input(), at);
    expect(s.verdicts["MI2"]).toMatchObject({ v: "erfuellt", bulk: true });
    expect(() => changedReview(emptyReview(), { bulk: ["DF2"] }, input(), at)).toThrow(/einzeln/);
    expect(() => changedReview(emptyReview(), { bulk: ["MA1"] }, input(), at)).toThrow(/einzeln/);
  });
});

describe("the decision", () => {
  const allMet = (): StoredReview => {
    let s = emptyReview();
    for (const p of reviewOf(s, input()).points.filter((x) => x.must)) s = changedReview(s, { verdict: { id: p.id, v: "risiko", reason: "angenommen" } }, input(), at);
    return s;
  };

  it("invalidates the affected verdict and decision on replacing or removing external evidence", () => {
    const i = input();
    const evidence = { outside: { id: "TE3", text: "Lauf A" } };
    const verdict = { verdict: { id: "TE3", v: "erfuellt" as const, covered: true as const } };
    const decide = { decide: { v: "darf" as const, reason: "Geprüft" } };
    const ready = changedReview(changedReview(evidenced(allMet(), i, "TE3"), evidence, i, "1"), verdict, i, "2");
    const closed = changedReview(ready, decide, i, "3");
    expect(changedReview(closed, { outside: { id: "TE3", text: "  Lauf   A " } }, i, "4")).toEqual(closed);
    for (const text of ["Lauf B", null]) {
      const changed = changedReview(closed, { outside: { id: "TE3", text } }, i, "4");
      const v = reviewOf(readReview(JSON.parse(JSON.stringify(changed))), i);
      expect(v.rule.blocking).toEqual(["TE3"]);
      expect(v.points.filter((p) => p.stale.length).map((p) => p.id)).toEqual(["TE3"]);
      expect(v.decision?.stale.join(" ")).toContain("TE3");
      expect(() => changedReview(changed, decide, i, "5")).toThrow(/TE3/);
      const again = changedReview(changed, verdict, i, "6");
      expect(reviewOf(again, i).rule.holds).toBe(true);
      expect(reviewOf(again, i).decision?.stale.length).toBeGreaterThan(0);
      expect(reviewOf(changedReview(again, decide, i, "7"), i).decision?.stale).toEqual([]);
    }
    expect(reviewOf(closed, i).decision?.stale).toEqual([]);
  });

  it("allows a new decision despite an unverified legacy verdict at an informing test point", () => {
    const i = input();
    const before = allMet();
    before.verdicts["TE4"] = { v: "erfuellt", at, files: {}, reason: "", prev: null };
    expect(reviewOf(before, i).points.find(p => p.id === "TE4")?.must).toBe(false);
    const current = changedReview(before, { decide: { v: "darf", reason: "OK" } }, i, at);
    expect(reviewOf(readReview(current), i).decision?.stale).toEqual([]);
    delete current.decision!.testCoverage;
    expect(reviewOf(readReview(current), i).decision?.stale.join()).toContain("TE4");
  });

  it("marks the decision stale even for evidence of an informing point with the rule still met", () => {
    const i = input();
    const judged = changedReview(allMet(), { verdict: { id: "MA1", v: "na", reason: "Entfällt" } }, i, "2");
    const closed = changedReview(judged, { decide: { v: "darf", reason: "OK" } }, i, "3");
    const proof = { outside: { id: "MA1", text: "Durchsicht" } };
    const added = changedReview(closed, proof, i, "3a");
    expect(reviewOf(added, i).decision?.stale).toEqual([]);
    expect(reviewOf(added, i).points.find((p) => p.id === "MA1")?.stale).toEqual([]);
    const removed = changedReview(added, { outside: { id: "MA1", text: null } }, i, "4");
    const v = reviewOf(removed, i);
    expect(v.rule.holds).toBe(true);
    expect(v.decision?.stale.join(" ")).toContain("MA1");
    expect(v.points.find((p) => p.id === "MA1")?.stale.join(" ")).toContain("Beleg");
    const restored = reviewOf(changedReview(removed, proof, i, "5"), i);
    expect(restored.decision?.stale).toEqual(v.decision?.stale);
    expect(restored.points.find((p) => p.id === "MA1")?.stale.join(" ")).toContain("Beleg");
    expect(() => readReview({ ...removed, decision: { ...removed.decision, outsideChanged: 1 } })).toThrow();
    expect(() => readReview({ ...removed, verdicts: { MA1: { ...removed.verdicts["MA1"], outsideChanged: "ja" } } })).toThrow();
  });

  it("compares the mandatory set independent of order and notices exclusions without a file edit", () => {
    const s = changedReview(allMet(), { decide: { v: "darf", reason: "vertretbar" } }, input(), at);
    const c = view();
    const reversed = { ...c, points: [...c.points].reverse() };
    expect(reviewOf(s, input({ classification: reversed })).decision?.stale).toEqual([]);
    const otherAnswers = { ...c, answersHash: hash("c") };
    expect(reviewOf(s, input({ classification: otherAnswers })).decision?.stale[0]).toContain("Prüfplan");
    const stricter = { ...c, points: c.points.map((p) => p.id === "MI2" ? { ...p, must: true } : p) };
    expect(reviewOf(s, input({ classification: stricter })).decision?.stale).toEqual(["die Pflichtpunkte haben sich geändert"]);
    expect(reviewOf(s, input({ scoped: ["a.py", "README.md"] })).decision?.stale).toEqual(["b.py ist aus dem Umfang gefallen"]);
  });

  it("keeps older decisions and verdicts visible without assuming the missing basis", () => {
    const i = input({ guidanceAcceptedAt: at });
    const met = changedReview(allMet(), { verdict: { id: "GD0", v: "erfuellt" } }, i, at);
    const old = changedReview(met, { decide: { v: "darf", reason: "vertretbar" } }, i, at);
    delete old.decision!.standard;
    delete old.verdicts["GD0"]!.acceptedAt;
    const r = reviewOf(readReview(old), i);
    expect(r.rule.stale).toEqual(["GD0"]);
    expect(r.decision?.v).toBe("darf");
    expect(r.decision?.stale[0]).toContain("Prüfmaßstab");
    expect(() => readReview({ ...old, decision: { ...old.decision, standard: {} } })).toThrow();
    for (const v of ["na", "risiko"] as const) {
      const revised = changedReview(old, { verdict: { id: "GD0", v, reason: "Begründet" } }, input(), at);
      expect(reviewOf(revised, input()).rule.holds).toBe(true);
    }
  });

  it("may be „darf“ only when the rule holds, and needs a reason", () => {
    expect(() => changedReview(emptyReview(), { decide: { v: "darf", reason: "x" } }, input(), at)).toThrow(/Freigaberegel/);
    expect(() => changedReview(emptyReview(), { decide: { v: "darfnicht" } }, input(), at)).toThrow(/Begründung/);
    const s = changedReview(allMet(), { decide: { v: "darf", reason: "vertretbar" } }, input(), at);
    expect(reviewOf(s, input()).decision).toMatchObject({ v: "darf", ruleHeld: true, stale: [] });
  });

  it("stands for the state it was taken on and is stale after a change of a file or a verdict", () => {
    const s = changedReview(allMet(), { decide: { v: "darf", reason: "vertretbar" } }, input(), at);
    const later = input({ now: new Map([["a.py", hash("a")], ["b.py", hash("x")], ["README.md", hash("r")]]) });
    expect(reviewOf(s, later).decision?.stale).toEqual(["b.py hat sich geändert"]);
    const changed = changedReview(s, { verdict: { id: "MA1", v: "erfuellt" } }, input(), at);
    expect(reviewOf(changed, input()).decision?.stale).toEqual(["Urteile sind seither geändert"]);
  });
});

describe("an answer of a model", () => {
  it("flags a current AI deviation after a verdict without changing its validity or the rule", () => {
    const i = input();
    const verdict = { verdict: { id: "DF2", v: "erfuellt" as const, covered: true as const } };
    const judged = changedReview(evidenced(emptyReview(), i), verdict, i, "1");
    const point = (s: StoredReview) => reviewOf(s, i).points.find((p) => p.id === "DF2")!;
    for (const deviation of ["ja", "teilweise", "nein", "unklar"] as const) {
      const next = withAnswers(judged, [{ id: "DF2", deviation, reason: "x", findings: [], unseen: [] }],
        { at: "2", files: Object.fromEntries(i.now), state: i.state, run: {}, newId });
      expect(point(next)).toMatchObject({ newDeviation: deviation === "ja" || deviation === "teilweise", verdict: "erfuellt", stale: [] });
      expect(reviewOf(next, i).rule).toEqual(reviewOf(judged, i).rule);
      expect(point(changedReview(next, verdict, i, "3")).newDeviation).toBe(false);
      expect(reviewOf(next, input({ scoped: ["a.py"] })).points.find((p) => p.id === "DF2")?.newDeviation).toBe(false);
    }
  });

  it("refuses a missing or malformed list instead of accepting an empty substitute", () => {
    const valid = { punkt: "DF2", abweichung: "nein", begruendung: "x", befunde: [], nicht_gesehen: [] };
    for (const broken of [{ befunde: undefined }, { befunde: "x" }, { nicht_gesehen: [3] }, { befunde: [{ aussage: "x", einstieg: "Aufruf", weg: "Abgleich", schutz: "Kein Filter erkennbar", wirkung: "Doppelte Ausgabe", annahmen: "Bei Wiederholung", fundstellen: null }] }]) {
      expect(() => readCheckAnswer({ punkte: [{ ...valid, ...broken }] }, ["DF2"], texts)).toThrow();
    }
  });

  it("retains the original cited hashes when a judged finding outlives its whole answer", () => {
    const first = answered();
    const judged = changedReview(first, { finding: { id: first.findings[0]!.id, v: "test" } }, input(), at);
    const next = withAnswers(judged, [{ id: "DF2", deviation: "nein", reason: "x", findings: [], unseen: [] }],
      { at: "later", files: { "a.py": hash("c") }, state: "new", run: {}, newId });
    const i = input();
    const now = new Map(i.now).set("a.py", hash("c"));
    expect(reviewOf(next, { ...i, now }).findings[0]).toMatchObject({ earlier: true, stale: true });
    expect(reviewOf(next, i).findings[0]).toMatchObject({ earlier: true, stale: false });
  });

  it("uses only the exact original answer to recover missing hashes of an older finding", () => {
    const first = answered();
    const judged = changedReview(first, { finding: { id: first.findings[0]!.id, v: "test" } }, input(), at);
    delete judged.findings[0]!.cited;
    const old = readReview(JSON.parse(JSON.stringify(judged)));
    expect(reviewOf(old, input()).findings[0]?.stale).toBe(false);
    const later = withAnswers(old, [{ id: "DF2", deviation: "nein", reason: "x", findings: [], unseen: [] }],
      { at: "later", files: { "a.py": hash("c") }, state: "new", run: {}, newId });
    expect(later.findings[0]?.cited).toEqual({ "a.py": hash("a") });
    delete later.findings[0]!.cited;
    const now = new Map(input().now).set("a.py", hash("c"));
    expect(reviewOf(readReview(later), input({ now })).findings[0]).toMatchObject({ earlier: true, stale: true });
    expect(() => readReview({ ...old, findings: [{ ...old.findings[0], cited: ["a.py"] }] })).toThrow();
  });

  it("requires a fresh verdict for an older record missing a variable standard", () => {
    const i = input({ criteria: { UB2: hash("c") } });
    const judged = changedReview(emptyReview(), { verdict: { id: "UB2", v: "erfuellt" } }, i, at);
    expect(reviewOf(judged, i).rule.stale).toEqual([]);
    const v = judged.verdicts["UB2"]!;
    delete v.criterion;
    delete v.evidence;
    expect(reviewOf(readReview(judged), i).rule.stale).toEqual(["UB2"]);
    expect(() => readReview({ ...judged, verdicts: { UB2: { ...v, criterion: {} } } })).toThrow();
    expect(() => readReview({ ...judged, verdicts: { UB2: { ...v, evidence: ["a.py", 1] } } })).toThrow();
  });

  it("is taken whole or refused whole", () => {
    const one = { punkt: "DF2", abweichung: "nein", begruendung: "x", befunde: [], nicht_gesehen: [] };
    expect(() => readCheckAnswer({ punkte: [one] }, ["DF2", "DF3"], texts)).toThrow(/DF3.*unvollständig/);
    expect(() => readCheckAnswer({ punkte: [{ ...one, abweichung: "vielleicht" }] }, ["DF2"], texts)).toThrow(/Abweichung/);
    expect(() => readCheckAnswer({ punkte: [{ ...one, punkt: "UB2" }] }, ["DF2"], texts)).toThrow(/nicht gefragt/);
    expect(() => readCheckAnswer({ punkte: [{ ...one, begruendung: " " }] }, ["DF2"], texts)).toThrow(/Begründung/);
    expect(readCheckAnswer({ punkte: [{ ...one, befunde: [{ aussage: "y", einstieg: "Aufruf", weg: "Abgleich", schutz: "Kein Filter erkennbar", wirkung: "Doppelte Ausgabe", annahmen: "Bei Wiederholung", fundstellen: [{ datei: "x.py", zeilen: "1", zitat: "q" }] }] }] }, ["DF2"], texts)[0]?.findings[0]?.places[0]?.status).toBe("bad_file");
    // Places are kept whole, also beyond the three the form asks for; far more are refused, never cut.
    const at = (n: number) => Array.from({ length: n }, () => ({ datei: "a.py", zeilen: "5", zitat: "log(kennwort)" }));
    expect(readCheckAnswer({ punkte: [{ ...one, befunde: [{ aussage: "y", einstieg: "Aufruf", weg: "Abgleich", schutz: "Kein Filter erkennbar", wirkung: "Doppelte Ausgabe", annahmen: "Bei Wiederholung", fundstellen: at(4) }] }] }, ["DF2"], texts)[0]?.findings[0]?.places).toHaveLength(4);
    expect(() => readCheckAnswer({ punkte: [{ ...one, befunde: [{ aussage: "y", einstieg: "Aufruf", weg: "Abgleich", schutz: "Kein Filter erkennbar", wirkung: "Doppelte Ausgabe", annahmen: "Bei Wiederholung", fundstellen: at(11) }] }] }, ["DF2"], texts)).toThrow(/Fundstellen/);
  });

  it("requires reasons for new dismissals, preserves old ones and never carries a reason into another judgement", () => {
    const initial = answered();
    const id = initial.findings[0]!.id;
    for (const v of ["stimmtnicht", "unerheblich"] as const) {
      expect(() => changedReview(initial, { finding: { id, v } }, input(), at)).toThrow(/Begründung/);
      expect(() => changedReview(initial, { finding: { id, v, reason: "   " } }, input(), at)).toThrow();
      const judged = changedReview(initial, { finding: { id, v, reason: " Eigene Prüfung " } }, input(), at);
      expect(judged.findings[0]!.reason).toBe("Eigene Prüfung");
      expect(changedReview(judged, { finding: { id, v: "stimmt" } }, input(), at).findings[0]?.reason).toBeUndefined();
      delete judged.findings[0]!.reason;
      delete judged.findings[0]!.detail;
      expect(readReview(judged).findings[0]?.v).toBe(v);
    }
  });

  it("requires a fresh decision after revising just the reason for a finding, without rewriting the previous state", () => {
    const initial = answered(), i = input(), id = initial.findings[0]!.id;
    const judge = (s: StoredReview, reason: string) => changedReview(s, { finding: { id, v: "stimmt", reason } }, i, at);
    const close = (s: StoredReview) => changedReview(s, { decide: { v: "darfnicht", reason: "Offen" } }, i, at);
    const original = close(judge(initial, "Grund A"));
    expect(reviewOf(judge(original, " Grund  A "), i).decision?.stale).toEqual([]);
    const edited = readReview(judge(original, "Grund B"));
    expect(reviewOf(edited, i).decision?.stale).toHaveLength(1);
    expect(edited.findings[0]).toMatchObject({ v: "stimmt", reason: "Grund B" });
    expect(reviewOf(original, i).decision?.stale).toEqual([]);
    expect(original.findings[0]?.reason).toBe("Grund A");
    expect(reviewOf(judge(edited, "Grund A"), i).decision?.stale).toHaveLength(1);
    expect(reviewOf(close(edited), i).decision?.stale).toEqual([]);
  });

  it("replaces the point's earlier answer; findings the user judged stay, the others go, and no number is given twice", () => {
    let s = answered();
    s = changedReview(s, { finding: { id: s.findings[0]!.id, v: "stimmtnicht", reason: "Kontrolliert" } }, input(), at);
    s = answered(s, "2026-12-04T13:00:00Z");
    expect(s.findings.map((f) => [f.n, f.v])).toEqual([[1, "stimmtnicht"], [2, "offen"]]);
    s = answered(s, "2026-12-04T14:00:00Z");
    expect(s.findings.map((f) => f.n)).toEqual([1, 3]);
    expect(reviewOf(s, input()).findings[0]?.earlier).toBe(true);
  });
});

describe("the stored review", () => {
  it("is read whole or refused, never repaired", () => {
    expect(readReview(null)).toEqual(emptyReview());
    expect(() => readReview({ verdicts: {} })).toThrow(/nicht lesbar/);
    expect(() => readReview({ ...emptyReview(), verdicts: { DF2: { v: "gut", at, reason: "", files: {} } } })).toThrow(/DF2/);
  });
});

describe("a note at a check point", () => {
  it("is taken for a point of the catalogue, GD0 or one of the environment, and refused elsewhere", () => {
    expect(readNoteChange({ add: { anchor: { kind: "point", id: "DF2" }, text: "x" } })).not.toBeNull();
    expect(readNoteChange({ add: { anchor: { kind: "point", id: "EN3" }, text: "x" } })).not.toBeNull();
    expect(readNoteChange({ add: { anchor: { kind: "point", id: "XX1" }, text: "x" } })).toBeNull();
  });
});

describe("the fact about foreign packages", () => {
  it("names the package file read as a place, so that it can be opened from the fact", () => {
    const facts = factsOf("SC1", input({ readings: { ...readings, packageFiles: ["pom.xml"] } }));
    expect(facts[0]).toMatchObject({ kind: "fact", places: [{ path: "pom.xml", line: 1 }] });
  });

  it("names project files it did not read, so that 'no third-party package' is not 'none' (decision 74)", () => {
    const notRead = [{ path: "backend/pom.xml", why: "scope" as const }, { path: "a/b/c/package.json", why: "deep" as const }];
    const facts = factsOf("SC1", input({ readings: { ...readings, packageFiles: ["pom.xml"], notReadPackageFiles: notRead } }));
    expect(facts).toHaveLength(2);
    expect(facts[1]?.text).toBe("Nicht gelesen, weil der Umfang sie ausschließt: backend/pom.xml. Nicht gelesen, weil sie tiefer als zwei Ordner liegen: a/b/c/package.json. Fremdpakete darin sind hier nicht mitgezählt.");
    expect(facts[1]?.places).toEqual([{ path: "backend/pom.xml", line: 1 }, { path: "a/b/c/package.json", line: 1 }]);
    // Every file was read: no second fact.
    expect(factsOf("SC1", input({ readings: { ...readings, packageFiles: ["pom.xml"] } }))).toHaveLength(1);
  });

  it("counts what it does not list, and opens no more than three", () => {
    const notRead = Array.from({ length: 8 }, (_, i) => ({ path: `m${i}/pom.xml`, why: "scope" as const }));
    const [, fact] = factsOf("SC2", input({ readings: { ...readings, notReadPackageFiles: notRead } }));
    expect(fact?.text).toMatch(/m5\/pom\.xml und 2 weitere\. Fremdpakete/);
    expect(fact?.places).toHaveLength(3);
  });
});

// decision 77: a hint under "look more closely" taken over by the user as a finding.
describe("a hint taken over from a file comment", () => {
  const hint = (over: Partial<LookHint> = {}): LookHint => ({
    path: "a.py", sha256: hash("a"), at: "2026-12-04T11:00:00Z", index: 0, text: "Das Kennwort landet im Protokoll.", line: 5, quote: "log(kennwort)", check: "ok", ...over,
  });

  it("becomes an open finding at the point the user chose, with the model's text unchanged and its origin", () => {
    const s = withHint(emptyReview(), hint(), "DF2", input(), { newId });
    expect(s.findings).toEqual([expect.objectContaining({
      n: 1, point: "DF2", text: "Das Kennwort landet im Protokoll.", v: "offen", at: null,
      places: [{ path: "a.py", lines: [5, 5], quote: "log(kennwort)", status: "ok" }],
      from: { path: "a.py", sha256: hash("a"), at: "2026-12-04T11:00:00Z", index: 0 },
    })]);
    expect(s.nextFinding).toBe(2);
    const f = reviewOf(s, input()).points.find((p) => p.id === "DF2")!.findings[0]!;
    expect([f.earlier, f.stale]).toEqual([false, false]);
    // A place that moved within three lines is kept as such.
    const moved = withHint(emptyReview(), hint({ check: "moved" }), "DF2", input(), { newId }).findings[0]!.places[0]!;
    expect(moved.status).toBe("quote_within_5_lines");
    // Its line is where the quote stands; the text says so instead of "does not stand there".
    expect(moved.found).toEqual(moved.lines);
  });

  it("is refused without a checked place, from a changed file, at no point of the classification, or twice", () => {
    expect(() => withHint(emptyReview(), hint({ check: "line_only" }), "DF2", input(), { newId })).toThrow(/keine geprüfte Fundstelle/);
    expect(() => withHint(emptyReview(), hint({ check: "not_found", line: null }), "DF2", input(), { newId })).toThrow(/keine geprüfte Fundstelle/);
    expect(() => withHint(emptyReview(), hint({ sha256: hash("x") }), "DF2", input(), { newId })).toThrow(/seit ihrem Kommentar geändert/);
    expect(() => withHint(emptyReview(), hint(), "SE1", input(), { newId })).toThrow(/kein Prüfpunkt/);
    expect(() => withHint(emptyReview(), hint({ text: " " }), "DF2", input(), { newId })).toThrow(/nicht, worauf/);
    expect(() => withHint(emptyReview(), hint(), "DF2", input({ classification: view(false) }), { newId })).toThrow(/festgelegt/);
    const s = withHint(emptyReview(), hint(), "DF2", input(), { newId });
    expect(() => withHint(s, hint(), "DF2", input(), { newId })).toThrow(/schon als B1/);
    // The same entry at another point, or another entry or a renewed comment, is another finding.
    expect(withHint(s, hint(), "DF3", input(), { newId }).findings).toHaveLength(2);
    expect(withHint(s, hint({ index: 1 }), "DF2", input(), { newId }).findings).toHaveLength(2);
    expect(withHint(s, hint({ at: "2026-12-05T08:00:00Z" }), "DF2", input(), { newId }).findings).toHaveLength(2);
  });

  it("stays when the point is asked again, and goes stale when its file changes, never reset", () => {
    const s = answered(withHint(emptyReview(), hint(), "DF2", input(), { newId }), "2026-12-04T13:00:00Z");
    const taken = s.findings.filter((f) => f.from);
    expect(taken).toHaveLength(1);
    expect(s.findings).toHaveLength(2);
    const later = input({ now: new Map([["a.py", hash("c")], ["b.py", hash("b")], ["README.md", hash("r")]]) });
    expect(reviewOf(s, later).findings.find((f) => f.from)).toMatchObject({ stale: true, v: "offen", earlier: false });
  });

  it("can be withdrawn while open, but no finding of an answer and none the user judged", () => {
    let s = withHint(emptyReview(), hint(), "DF2", input(), { newId });
    const id = s.findings[0]!.id;
    expect(changedReview(s, { withdraw: { id } }, input(), at).findings).toEqual([]);
    s = changedReview(s, { finding: { id, v: "stimmt" } }, input(), at);
    expect(() => changedReview(s, { withdraw: { id } }, input(), at)).toThrow(/schon geurteilt/);
    const a = answered();
    expect(() => changedReview(a, { withdraw: { id: a.findings[0]!.id } }, input(), at)).toThrow(/nur ein Befund, den du aus einem Kommentar/);
    // Taking over goes through the service, which reads the comment; the review alone refuses it.
    expect(() => changedReview(emptyReview(), { takeOver: { path: "a.py", index: 0, point: "DF2" } }, input(), at)).toThrow(/Hinweis/);
  });

  it("is read back whole, and a damaged origin refuses the file", () => {
    const s = withHint(emptyReview(), hint(), "DF2", input(), { newId });
    expect(readReview(JSON.parse(JSON.stringify(s))).findings[0]!.from).toEqual(s.findings[0]!.from);
    const broken = JSON.parse(JSON.stringify(s));
    broken.findings[0].from.index = "0";
    expect(() => readReview(broken)).toThrow();
    expect(readReviewChange({ takeOver: { path: "a.py", index: 2, point: "DF2" } })).toEqual({ takeOver: { path: "a.py", index: 2, point: "DF2" } });
    expect(readReviewChange({ takeOver: { path: "a.py", index: -1, point: "DF2" } })).toBeNull();
    expect(readReviewChange({ withdraw: { id: 3 } })).toBeNull();
  });
});

describe("what goes along as guidance, and UB2 (decision 86)", () => {
  it("are the kept files once GD0 is decided, the known names until then, and the names when the decisions cannot be read", () => {
    const candidates = ["NOTIZEN.md", "PROJEKT.md", "README.md"];
    const open = guidanceBasis(candidates, ["README.md"], { kept: { "PROJEKT.md": { at } }, excluded: {} });
    expect(open).toEqual({ decided: false, files: ["README.md"], out: [], open: ["NOTIZEN.md", "README.md"] });
    expect(guidanceNote(open)).toContain("Noch nicht entschieden: NOTIZEN.md, README.md");
    const decided = guidanceBasis(candidates, ["README.md"], { kept: { "PROJEKT.md": { at } }, excluded: { "README.md": { reason: "nur Beschreibung" }, "NOTIZEN.md": { reason: "Protokoll" } } });
    expect(decided).toEqual({ decided: true, files: ["PROJEKT.md"], out: [{ path: "NOTIZEN.md", reason: "Protokoll" }, { path: "README.md", reason: "nur Beschreibung" }], open: [] });
    expect(guidanceNote(decided)).toContain("- README.md: nur Beschreibung");
    expect(guidanceNote(guidanceBasis(["PROJEKT.md"], [], { kept: { "PROJEKT.md": { at } }, excluded: {} }))).toBe("");
    expect(guidanceBasis(candidates, ["README.md"], null)).toMatchObject({ decided: false, files: ["README.md"], open: candidates });
  });

  it("make a result made with another guidance rest on another basis, but not a Markdown file that goes along as code", () => {
    const then = { "README.md": hash("r"), "a.py": hash("a"), "CHANGES.md": hash("c") };
    expect(guidanceShift(then, ["PROJEKT.md"], new Set(["a.py", "CHANGES.md"]))).toEqual(["PROJEKT.md", "README.md"]);
    expect(guidanceShift(then, ["README.md"], new Set(["a.py", "CHANGES.md"]))).toEqual([]);
    const r = answered();
    // An answer that went along without the guidance now is marked stale; nothing is reset.
    expect(reviewOf(r, input({ guidance: ["PROJEKT.md"], scoped: ["a.py", "PROJEKT.md"] })).points.find((p) => p.id === "DF2")?.answer?.stale).toEqual(["PROJEKT.md"]);
    expect(reviewOf(r, input({ guidance: ["PROJEKT.md"], scoped: ["a.py", "b.py", "PROJEKT.md"] })).points.find((p) => p.id === "DF2")?.answer?.stale).toEqual(["PROJEKT.md", "b.py"]);
  });

  it("give UB2 every capability read without AI and the functions without guidance, and say when the overview had another guidance", () => {
    const facts = factsOf("UB2", input({ overviewShift: ["README.md"] }));
    expect(facts).toHaveLength(6);
    expect(facts.map((f) => f.text).join(" ")).toMatch(/Netz|Verbindung/);
    expect(facts.at(-1)!.text).toContain("anderen Vorgabe");
    expect(factsOf("UB2", input())).toHaveLength(5);
    const claims = claimsOf("UB2", { L2: [{ funktion: "Exportiert nach Excel", vorgabe: "keine" }, { funktion: "Gleicht ab", vorgabe: "README 3" }], L8: [] });
    expect(claims.join("\n")).toContain("ohne Aussage der Vorgabe: Exportiert nach Excel");
  });

  it("send the accepted requirements only in a round that compares with the guidance as a whole, and tell UB2 how to go about it", () => {
    const file = { entry: { path: "a.py", lines: 1, bytes: 5, sha256: hash("a"), ext: ".py", language: "python", kind: "code" as const }, text: "x = 1" };
    const requirements = [{ id: "GD1", file: "PROJEKT.md", line: 3, requirement: "Jede Buchung trägt den Benutzer.", quote: "trägt den Benutzer", section: "", kind: "verhalten" as const, question: "?", must: false, tragend: false }];
    const point = (id: string) => ({ id, question: "?", met: "!", facts: [], claims: [] });
    const with2 = checkPrompt({ state: "abc", points: [point("UB2")], guidance: [], guidanceNote: "Hinweis zur Vorgabe: X", requirements, code: [file] });
    expect(with2).toContain("GD1 (PROJEKT.md:3): Jede Buchung trägt den Benutzer. – Auszug: „trägt den Benutzer“");
    expect(with2).toContain("Hinweis zur Vorgabe: X");
    expect(with2).toContain("So gehst du vor");
    const without = checkPrompt({ state: "abc", points: [point("DF2")], guidance: [], requirements, code: [file] });
    expect(without).not.toContain("GD1 (PROJEKT.md:3)");
    expect(without).not.toContain("So gehst du vor");
  });
});

describe("tests and documentation (decisions 87, 88)", () => {
  const tr = { scoped: ["test_a.py"], counts: [{ file: "test_a.py", tests: 3, checks: 0 }, { file: "test_b.py", tests: 4, checks: 2 }], reached: { n: 1, of: 2 } };
  it("count tests and checks by name list, and say which tests go along and what they import, never as coverage", () => {
    expect(testChecksOf("def test_a():\n    run()\n\ndef test_b():\n    assert x == 1\n")).toEqual({ tests: 2, checks: 1 });
    expect(testChecksOf("it('adds', () => {\n  expect(add(1, 2)).toBe(3);\n});\ntest('x', () => {});\n")).toEqual({ tests: 2, checks: 1 });
    const facts = factsOf("TE5", input({ readings: { ...readings, tests: ["test_a.py", "test_b.py"], testReading: tr } })).map((f) => f.text);
    expect(facts[1]).toBe("1 von 2 Testdateien sind im Umfang und gehen mit.");
    expect(facts[2]).toContain("Eine Testdatei enthält Tests, aber keine erkennbare Prüfung (assert, expect und Ähnliches): test_a.py. Weniger Prüfungen als Tests in: test_b.py.");
    expect(facts[3]).toContain("keine Abdeckung");
    const none = factsOf("TE1", input({ readings: { ...readings, tests: ["test_a.py"], testReading: { scoped: [], counts: [], reached: null } } })).map((f) => f.text);
    expect(none[1]).toContain("Keine der 1 Testdateien ist im Umfang");
  });

  it("hold TE4 to the coverage target of the environment and ask no model about it", () => {
    const te4 = reviewOf(emptyReview(), input({ classification: { ...view(), points: pointsFor({ ...conditions, tests: true }, false, false) } })).points.find((p) => p.id === "TE4")!;
    expect(te4).toMatchObject({ round: null, met: "Für diesen Stand ist die Abdeckung der Zeilen gemessen und erreicht mindestens 80 %." });
    expect(te4.notAsked).toContain("von außen");
  });

  it("let the user take a file out of the documentation with a reason, and make a documentation answer stale when the set changes", () => {
    const docs = { files: ["README.md", "docs/hilfe.md"], out: [] };
    expect(() => changedReview(emptyReview(), { docs: { path: "a.py", reason: "x" } }, input({ docs }), at)).toThrow(/zählt nicht als Dokumentation/);
    expect(() => changedReview(emptyReview(), { docs: { path: "README.md", reason: " " } }, input({ docs }), at)).toThrow(/Begründung/);
    const out = changedReview(emptyReview(), { docs: { path: "README.md", reason: "nur Lizenz" } }, input({ docs }), at);
    expect(out.docsOut).toEqual({ "README.md": { reason: "nur Lizenz", at } });
    expect(readReview(JSON.parse(JSON.stringify(out))).docsOut).toEqual(out.docsOut);
    expect(changedReview(out, { docs: { path: "README.md", reason: null } }, input({ docs: { files: ["docs/hilfe.md"], out: [{ path: "README.md", reason: "nur Lizenz" }] } }), at).docsOut).toEqual({});
    expect(docsShift({ "README.md": hash("r"), "docs/hilfe.md": hash("h") }, ["docs/hilfe.md"])).toEqual(["README.md"]);
    expect(factsOf("DO1", input({ docs: { files: ["docs/hilfe.md"], out: [{ path: "README.md", reason: "nur Lizenz" }] } }))[0]!.text)
      .toBe("Als Dokumentation gelten eine Datei: docs/hilfe.md. Von Ihnen herausgenommen: README.md (nur Lizenz).");
    expect(claimsOf("DO1", { L2: [{ funktion: "Exportiert nach Excel" }, { funktion: "Gleicht ab" }] }).join("\n")).toContain("2 Funktionen für den Benutzer: Exportiert nach Excel; Gleicht ab");
  });

  it("send the documentation in place of the code, without guidance files, in the round about it", () => {
    const doc = { entry: { path: "docs/hilfe.md", lines: 1, bytes: 9, sha256: hash("h"), ext: ".md", language: "markdown", kind: "text" as const }, text: "# Hilfe" };
    const prompt = checkPrompt({ state: "abc", points: [{ id: "DO1", question: "?", met: "!", facts: [], claims: [] }], guidance: [], code: [doc], docs: true });
    expect(prompt).toContain("# Dokumentation");
    expect(prompt).toContain("=== docs/hilfe.md ===");
    expect(prompt).toContain("kein Code und keine Vorgabedatei");
    expect(prompt).toContain("Die Vorgabe ist noch nicht angenommen");
    expect(prompt).not.toContain("# Vorgabe (Wortlaut)");
  });
});

describe("shared comparison reasons and review history", () => {
  it("uses the same validity result in the current review and a frozen assessment without persisting translations", () => {
    const current = input();
    let review = changedReview(evidenced(emptyReview(), current), { verdict: { id: "DF2", v: "erfuellt", covered: true } }, current, at);
    review = changedReview(review, { decide: { v: "darfnicht", reason: "pending" } }, current, at);
    const later = input({ now: new Map([...current.now, ["a.py", hash("c")]]) });
    const assessment = reviewAssessment(review, later)!;
    const point = assessment.points.find((x) => x.id === "DF2")!;
    expect(point.reasons).toEqual([{ kind: "file", path: "a.py" }, { kind: "testChanged" }]);
    expect(assessment.decisionReasons).toContainEqual({ kind: "changed", value: "a.py" });
    expect(assessment.rule.stale).toEqual(reviewOf(review, later).rule.stale);
    expect(reviewAssessment(review, null)).toBeNull();
    expect(reviewAssessment(review, input({ classification: view(false) }))).toBeNull();
    expect(reviewAssessment({ ...review, decision: { ...review.decision!, standard: undefined } }, current)?.decisionReasons)
      .toEqual([{ kind: "unknownStandard" }]);
  });

  it("keeps the first observation and its judgement across an empty answer, without fabricating a fix or a new hit", () => {
    const first = answered();
    const judged = changedReview(first, { finding: { id: first.findings[0]!.id, v: "stimmt" } }, input(), "2");
    const later = withAnswers(judged, [{ id: "DF2", deviation: "nein", reason: "none", unseen: [], findings: [] }],
      { at: "3", files: {}, state: "next", run: {}, newId });
    const entries = [
      reviewEntry(emptyReview(), first, "answer", 1, "1"),
      reviewEntry(first, judged, "finding", 2, "2"),
      reviewEntry(judged, later, "answer", 3, "3"),
    ];
    expect(findingHistory(entries, 1).map((x) => x.finding.v)).toEqual(["offen"]);
    expect(findingHistory(entries, 3).map((x) => x.finding.v)).toEqual(["offen", "stimmt"]);
    expect(entries[2]).toMatchObject({ answers: [{ point: "DF2", answer: { deviation: "nein" } }], observations: [], removed: [] });
  });

  it("keeps missing, empty and ordered inputs distinct while ignoring object key order", () => {
    expect(reviewKey({ z: "z", a: { x: 1, y: 2 } })).toBe(reviewKey({ a: { y: 2, x: 1 }, z: "z" }));
    expect(reviewKey({})).not.toBe(reviewKey({ files: [] }));
    expect(reviewKey(["a", "b"])).not.toBe(reviewKey(["b", "a"]));
  });
});

describe("human checks and effective findings in a follow-up (94, 96)", () => {
  const met = { verdict: { id: "DF2", v: "erfuellt" as const, covered: true as const } };
  function fixture(number = 1) {
    let stored = changedReview(evidenced(emptyReview(), input()), met, input(), at);
    for (let i = 0; i < number; i++) {
      stored = answered(stored);
      stored = changedReview(stored, { finding: { id: stored.findings[i]!.id, v: "stimmt" } }, input(), at);
    }
    return followUp(stored);
  }
  function followUp(initial: StoredReview) {
    let stored = initial;
    const a = reviewEntry(emptyReview(), stored, "manual", 1, at);
    a.state = {
      id: "A", project: "one", revision: 1, at, name: "A", trigger: "manual", rules: 1, lang: "de",
      manifest: { readAt: at, git: null, scope: { extensions: [".py"], excludedDirs: [] }, files: [], gaps: [], docs: [], guidance: [] },
      frame: { environment: null, threat: null, catalogueHash: null }, pending: [], overviewAt: at,
      assessment: reviewAssessment(stored, input()), result: historicalReview(stored, {}),
    };
    const entries: ReviewEntry[] = [a];
    const act = (action: CycleAction, i = input()) => {
      const revision = entries.length + 1;
      const { current, event } = changeCycle(stored, action, { input: i, at, id: "cycle", revision, entries,
        evidence: { DF2: { present: true, revision: 1 } }, lineExists: () => true });
      entries.push({ ...reviewEntry(stored, current, "cycle", revision, at), event, cycleId: event.cycle.id });
      stored = readReview(JSON.parse(JSON.stringify(current)));
    };
    act({ kind: "start", reference: "A" });
    return { act, entries, first: stored.findings[0]!.id, second: stored.findings[1]?.id, get: () => stored,
      update: (next: StoredReview) => { stored = next; },
      point: (i = input()) => reviewOf(stored, i).points.find((p) => p.id === "DF2")!,
      cycle: (i = input()) => cycleView(stored, { entries, input: i, evidence: {} }, reviewOf(stored, i))! };
  }
  const fix = (finding: string): CycleAction => ({ kind: "repair", finding, reason: "Kontrolliert", proof: { kind: "place", path: "a.py", line: 5 } });

  it("accepts a single current result for a repair and reopens it after that result changes", () => {
    const x = fixture();
    const action = { kind: "repair", finding: x.first, reason: "reviewed", proof: { kind: "test", id: "case1", version: 1 } } as const;
    expect(() => x.act({ ...action, proof: { ...action.proof, version: 2 } })).toThrow();
    x.act(action);
    expect(x.point().findings[0]?.fixed).toBe(true);
    expect(x.point().verdict).toBe("offen");
    const changed = changeTestEvidence(x.get(), input(), { kind: "test", id: "run", version: 2, source: "lab", state: "build 2" }, () => "hash")!;
    x.update(changed.current);
    expect(x.point().findings[0]?.fixed).toBe(false);
    expect(x.point().verdict).toBe("nicht");
    expect(() => x.act(action)).toThrow();
  });

  it("freezes the assessment at closing without copying the tested state or source", () => {
    const x = fixture();
    x.act({ kind: "repair", finding: x.first, reason: "checked", proof: { kind: "test", id: "case1", version: 1 } });
    x.act({ kind: "end", reason: "done" });
    const latest = x.entries.at(-1)!;
    x.update(changeTestEvidence(x.get(), input(), { kind: "retire", id: "case1", version: 2, reason: "withdrawn" }, () => "hash")!.current);
    expect(x.point().tests?.ready).toBe(false);
    const frozen = closedReport(latest)!.result!;
    expect(frozen.tests?.find(t => t.id === "DF2")?.status).toMatchObject({ ready: true, results: [{ id: "case1", version: 1 }] });
    expect(frozen.findings[0]?.observations[0]?.repair).toMatchObject({ valid: true, proof: { kind: "test", id: "case1", version: 1 } });
    expect(JSON.stringify(x.entries)).not.toMatch(/build 1|scenario|"lab"/);
  });

  it("releases only the confirmed issue, never reactivates an old verdict and reinstates the block on withdrawal", () => {
    const x = fixture(2);
    x.update(withAnswers(x.get(), [{ id: "DF2", deviation: "nein", reason: "leer", unseen: [], findings: [] }],
      { at: "later", state: "abc", files: {}, run: {}, newId }));
    expect(x.point().verdict).toBe("nicht");
    expect(x.cycle().findings.every((r) => !r.checked)).toBe(true);
    x.update(changedReview(x.get(), { outside: { id: "DF2", text: "Nachweis" } }, input(), at));
    x.act({ kind: "repair", finding: x.first, reason: "ok", proof: { kind: "external", version: 1 } });
    expect(x.point().because).toContain("B2");
    expect(x.point().because).not.toContain("B1");
    expect(() => changedReview(x.get(), met, input(), at)).toThrow();
    x.act(fix(x.second!));
    expect(x.point()).toMatchObject({ verdict: "offen", stored: { v: "erfuellt" }, unremarkable: false });
    expect(() => changedReview(x.get(), { bulk: ["DF2"] }, input(), at)).toThrow();
    x.update(changedReview(x.get(), met, input(), at));
    expect(reviewOf(x.get(), input()).rule.blocking).not.toContain("DF2");
    x.update(changedReview(x.get(), { outside: { id: "DF2", text: null } }, input(), at));
    expect(x.point().findings.map((f) => f.fixed)).toEqual([false, true]);
    expect(x.point().verdict).toBe("nicht");
    expect(reviewOf(x.get(), input()).rule.blocking).toContain("DF2");
  });

  it.each(["nicht", "na", "risiko"] as const)("preserves an explicit %s when a fix is confirmed", (v) => {
    const x = fixture();
    x.update(changedReview(x.get(), { verdict: { id: "DF2", v, reason: "R" } }, input(), at));
    x.act(fix(x.first));
    expect(x.point().verdict).toBe(v);
  });

  it("invalidates the fix on changes to supporting files or criteria, and rejects broken bindings", () => {
    const x = fixture();
    x.act(fix(x.first));
    const now = new Map(input().now);
    now.set("b.py", "changed");
    expect(x.point(input({ now })).findings[0]?.fixed).toBe(true);
    now.set("README.md", "changed");
    expect(x.point(input({ now })).verdict).toBe("nicht");
    expect(x.point(input({ criteria: { DF2: "changed" } })).verdict).toBe("nicht");
    const broken = JSON.parse(JSON.stringify(x.get()));
    delete broken.tracking.repairs[0].basis.files["a.py"];
    expect(() => readReview(broken)).toThrow();
  });

  it("requires actual removal, caller review and a matching criterion, and invalidates on reappearance", () => {
    const x = fixture();
    const removed = input({ readings: { ...readings, signals: [], links: [] }, relations: [], now: new Map([["b.py", hash("b")], ["README.md", hash("r")]]), scoped: ["b.py", "README.md"] });
    const action: CycleAction = { kind: "repair", finding: x.first, reason: "entfernt", proof: { kind: "removed", path: "a.py", callers: "b.py" } };
    expect(() => x.act(action, { ...removed, gaps: ["a.py"] })).toThrow();
    expect(() => x.act(action, { ...removed, criteria: { DF2: "other" } })).toThrow();
    x.act(action, removed);
    expect(x.point(removed).findings[0]?.fixed).toBe(true);
    const changed = new Map(removed.now);
    changed.set("b.py", "changed caller");
    expect(x.point({ ...removed, now: changed }).findings[0]?.fixed).toBe(false);
    expect(x.point({ ...removed, scoped: [...removed.scoped, "new.py"] }).findings[0]?.fixed).toBe(false);
    expect(x.point().findings[0]?.fixed).toBe(false);
  });

  it("never links across different criteria, even with the same title, place and point ID", () => {
    const x = fixture();
    x.update(answered(x.get(), "later"));
    const observation = x.get().findings[1]!.id;
    const link: CycleAction = { kind: "link", observation, target: x.first };
    expect(() => x.act(link, input({ criteria: { DF2: "changed" } }))).toThrow();
    x.act(link);
    expect(x.get().findings.map((f) => f.v)).toEqual(["stimmt", "offen"]);
  });

  it("reports a fix, continuation, documented check, unrepeated group and new finding separately (97)", () => {
    const division = ["a.py", "b.py"].map((file, i) => ({ name: "G" + (i + 1), files: [file],
      lines: 5, one: { inputTokens: 10, outputTokens: 10, outputBasis: "" }, fits: true }));
    const i = input({ division });
    const answer = (id: string, path: string) => ({
      id, deviation: "ja" as const, reason: "Prüfen", unseen: [],
      findings: [{ text: "Hinweis", places: [{ path, lines: [3, 3] as [number, number], status: "ok" as const, quote: "call()" }] }],
    });
    const ctx = { at, files: Object.fromEntries(i.now), state: "abc", run: {}, newId };
    let initial = withAnswers(emptyReview(), ["CX2", "RE1", "DF1"].map((id) => answer(id, "a.py")), ctx);
    initial = withGroupAnswers(initial, [answer("MA1", "b.py")],
      { ...ctx, group: "G2", code: ["b.py"], files: { "b.py": hash("b"), "README.md": hash("r") } });
    for (const { id } of initial.findings) initial = changedReview(initial, { finding: { id, v: "stimmt" } }, i, at);
    const x = followUp(initial);
    x.act(fix(x.first), i);
    x.act({ kind: "check", finding: initial.findings[2]!.id, area: "Datenweg", limits: "Nur statisch" }, i);
    x.update(withGroupAnswers(x.get(), [{ id: "MA1", deviation: "nein", reason: "G1", unseen: [], findings: [] }],
      { ...ctx, at: "later", group: "G1", code: ["a.py"], files: { "a.py": hash("a"), "README.md": hash("r") } }));
    x.update(withAnswers(x.get(), [answer("RE2", "a.py"), answer("RE1", "b.py")], { ...ctx, at: "later" }));
    const observation = x.get().findings.at(-1)!.id;
    const report = () => cycleResult(x.cycle(i), reviewOf(x.get(), i), i, x.entries);
    expect(report().counts).toEqual({ previous: 4, fresh: 1, pending: 1, observations: 6 });
    expect(report().findings.at(-1)).toMatchObject({ kind: "pending", candidates: [2] });
    x.act({ kind: "link", observation, target: x.second! }, i);
    x.update(changedReview(x.get(), { finding: { id: observation, v: "stimmt" } }, i, at));
    const changed = input({ division, now: new Map(i.now).set("b.py", hash("c")), criteria: { RE1: "new" } });
    const stale = x.cycle(changed).coverage!;
    expect(stale.find((p) => p.point === "MA1")?.outdated).toEqual([{ unit: "G2", files: ["b.py"], criterion: false }]);
    expect(stale.find((p) => p.point === "RE1")?.outdated).toEqual([{ unit: "RE1", files: ["b.py"], criterion: true }]);
    x.act({ kind: "end", reason: "Nachlieferung" }, i);
    const result = closedReport(x.entries.at(-1)!)!.result!;
    expect(result.counts).toEqual({ previous: 4, fresh: 1, pending: 0, observations: 6 });
    expect(result.findings.map((r) => [r.point, r.outcome, r.observations.map((o) => o.n)])).toEqual([
      ["CX2", "fixed", [1]], ["RE1", "continued", [2, 6]], ["DF1", "checked", [3]],
      ["MA1", "none", [4]], ["RE2", "fresh", [5]],
    ]);
    expect(result.findings[1]!.observations.map((o) => o.omitted)).toEqual([[], []]);
    expect(result.findings[2]!.observations[0]).toMatchObject({ blocked: true, check: { limits: "Nur statisch" } });
    expect(result.findings[3]!.observations[0]!.omitted).toEqual(["G2"]);
    expect(result.coverage?.find((p) => p.point === "MA1")).toMatchObject({ status: "partial", repeated: ["G1"], carried: ["G2"] });
    expect(result.coverage?.find((p) => p.point === "RE1")).toMatchObject({ status: "complete", gaps: [] });
  });

  it("never substitutes today's findings for a closure without a stored assessment", () => {
    const x = fixture();
    x.act({ kind: "end", reason: "Termin" });
    const end = x.entries.at(-1)!;
    delete end.event!.result;
    expect(closedReport(end)).toMatchObject({ result: null, reason: "Termin", outstanding: end.event!.outstanding });
    expect(closedReport(x.entries[1]!)).toBeNull();
  });
});

describe("test evidence required by decision 107", () => {
  const full = input({ classification: { ...view(), points: pointsFor({ ...conditions, S2: true, S7: true }, true, true) } });
  const ids = ["DS2", "DS3", "DF2", "DF3", "RE1", "RE3", "RE4", "RE5", "SE1", "TE3", "TE4"];
  it.each(ids)("requires structured, assessed evidence for %s even with an external statement", id => {
    const s = changedReview(emptyReview(), { outside: { id, text: "all green" } }, full, at);
    expect(() => changedReview(s, { verdict: { id, v: "erfuellt" } }, full, at)).toThrow(/Testbeleg/);
  });
  it("preserves historical T verdicts but excludes them from today's release rule", () => {
    const old = emptyReview();
    old.verdicts["TE3"] = { v: "erfuellt", at, files: { "README.md": hash("r") }, reason: "", prev: null };
    const point = reviewOf(readReview(old), full).points.find(p => p.id === "TE3")!;
    expect(point.verdict).toBe("erfuellt");
    expect(point.stale.join()).toMatch(/ungeprüft/);
    expect(old.verdicts["TE3"]?.v).toBe("erfuellt");
  });
});

describe("assessed test results", () => {
  const full = input({ classification: { ...view(), points: pointsFor({ ...conditions, S2: true, S7: true }, true, true) } });
  const test = { id: "shared", version: 1 };
  const report = { kind: "test", ...test, source: "lab", state: "version A" } as const;
  const result = { kind: "result", id: "A", test, version: 1, target: "DS3", area: "cache", result: "removed", limits: "all copies",
    matched: true, paths: ["a.py"], outcome: "passed", sufficient: true } satisfies TestCommand;
  const write = (s: StoredReview, c: TestCommand) => changeTestEvidence(s, full, c, () => "digest")!.current;
  const saved = write(emptyReview(), report);
  const met = (s: StoredReview, id: string) => changedReview(s, { verdict: { id, v: "erfuellt", covered: true } }, full, at);
  const judged = met(met(write(write(saved, result), { ...result, id: "B", target: "RE1", paths: null }), "RE1"), "DS3");
  const stale = (s: StoredReview, i = full) => reviewOf(s, i).points.filter(p => p.tests && p.stale.length).map(p => p.id);
  it("distinguishes shared report changes from result changes, additions and scope changes", () => {
    expect(stale(judged)).toEqual([]);
    expect(stale(write(judged, { ...result, version: 2, area: "copy" }))).toEqual(["DS3"]);
    expect(stale(write(judged, { ...report, version: 2, state: "version B" }))).toEqual(["DS3", "RE1"]);
    expect(stale(judged, { ...full, scoped: [...full.scoped, "new"], now: new Map([...full.now, ["new", "h"]]) })).toEqual(["RE1"]);
    expect(stale(judged, { ...full, gaps: ["other"] })).toEqual(["RE1"]);
    expect(stale(judged, { ...full, criteria: { DS3: "new" } })).toEqual(["DS3"]);
    expect(stale(write(judged, { ...result, id: "C" }))).toEqual(["DS3"]);
  });
  it("confirms two reports together and rechecks just the result bound to the changed file", () => {
    const second = { id: "another", version: 1 };
    const source = write(write(saved, result), { ...report, ...second });
    const combined = write(source, { ...result, test: second, id: "copy", paths: ["b.py"], area: "copy" });
    expect(() => changedReview(combined, { verdict: { id: "DS3", v: "erfuellt" } }, full, at)).toThrow(/Testbeleg/);
    const confirmed = met(combined, "DS3");
    expect(confirmed.verdicts["DS3"]?.testRefs).toEqual([{ id: "A", version: 1 }, { id: "copy", version: 1 }]);
    const now = new Map(full.now).set("b.py", hash("c"));
    expect(reviewOf(confirmed, { ...full, now }).points.find(p => p.id === "DS3")?.tests).toMatchObject({
      results: [{ issue: null }, { issue: "files" }], ready: false, covered: false,
    });
  });

  it("keeps missing paths, unchecked outcomes and extra evidence fields out of stored versions", () => {
    for (const bad of [{ paths: [] }, { paths: ["a.py", "a.py"] }, { paths: ["gone"] }, { sufficient: undefined },
      { test: { ...test, version: 2 } }, { test: { ...test, source: "hidden" } }, { matched: false }, { target: "GD0" }]) {
      expect(changeTestEvidence(saved, full, { ...result, ...bad } as TestCommand, () => "digest")).toBeNull();
    }
    const unchecked = write(saved, { ...result, sufficient: false });
    expect(() => met(unchecked, "DS3")).toThrow(/Testbeleg/);
    expect(() => readReview({ ...judged, tests: { ...judged.tests, reports: [] } })).toThrow();
    expect(() => readReview({ ...judged, verdicts: {
      DS3: { ...judged.verdicts["DS3"], testRefs: [{ ...test, source: "hidden" }] },
    } })).toThrow();
  });

  it("keeps exceptions available but invalidates them on evidence changes", () => {
    const action = { verdict: { id: "DS3", v: "risiko" as const, reason: "documented" } };
    const accepted = changedReview(judged, action, full, at);
    const changed = write(accepted, { ...result, version: 2, outcome: "failed", sufficient: false });
    expect(stale(changed)).toEqual(["DS3"]);
    expect(stale(changedReview(changed, action, full, at))).toEqual([]);
  });
  it.each(["failed", "gap", "contradiction"] as const)("never offsets %s with another passed result", outcome => {
    expect(changeTestEvidence(saved, full, { ...result, outcome }, () => "digest")).toBeNull();
    expect(() => met(write(judged, { ...result, id: "C", outcome, sufficient: false }), "DS3")).toThrow(/Testbeleg/);
  });
});
