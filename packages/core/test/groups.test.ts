import { evidenced } from "./evidence-fixture.js";
import { describe, expect, it } from "vitest";
import { pointsFor, type ClassView, type Conditions, type Readings } from "../src/classification.js";
import { checkGroups, groupEstimate } from "../src/groups.js";
import {
  changedReview, checkPrompt, emptyReview, GROUP_OTHERS_LISTED, groupKey, readCheckAnswer, readReview, reviewOf, withAnswers, withGroupAnswers,
  type ReviewInput, type StoredReview,
} from "../src/review.js";
import type { CheckGroup } from "../src/groups.js";
import type { FileEntry } from "../src/types.js";

/** Questions about check points in groups of source files (decision 90). No model is asked here. */

const conditions: Conditions = { S2: false, S3: true, S4: true, S5: true, S7: false, S8: true, tests: true, trennung: true, ausschluss: false };
const view: ClassView = {
  rows: [], points: pointsFor(conditions, false, false), total: 16, confirmed: 16, need: "normal", hostile: false,
  fixed: { at: "2026-12-04T10:00:00Z", state: "abc", overviewAt: "2026-12-04T09:00:00Z" }, wasFixed: null, reopened: [], environment: null,
};
const readings: Readings = {
  effects: [], links: [], signals: [], guidance: [], packages: [], packageFiles: [], unreadablePackageFiles: [], notReadPackageFiles: [], tests: [], known: new Set(["src/a.py", "src/b.py", "README.md"]),
};
const hash = (c: string) => c.repeat(64);
const group = (name: string, files: string[], fits = true): CheckGroup => ({ name, files, lines: 10, one: { inputTokens: 1000, outputTokens: 3700, outputBasis: "" }, fits });
const division = [group("A", ["src/a.py"]), group("B", ["src/b.py"])];
const input = (over: Partial<ReviewInput> = {}): ReviewInput => ({
  classification: view, readings, relations: [], importsRead: true, overview: null,
  now: new Map([["src/a.py", hash("a")], ["src/b.py", hash("b")], ["README.md", hash("r")]]), scoped: ["src/a.py", "src/b.py", "README.md"], guidance: ["README.md"], state: "abc",
  division, ...over,
});
let k = 0;
const newId = () => `f${++k}`;
const texts = new Map([["src/a.py", "x = 1\nlog(kennwort)\n"], ["src/b.py", "y = 2\n"], ["README.md", "# Vorgabe\n"]]);

/** One group's answer to DF2, with a finding in that group's file where `finding` is set. */
function inGroup(s: StoredReview, name: string, code: string[], at: string, deviation: "ja" | "nein", finding = false): StoredReview {
  const sent = new Map([...code, "README.md"].map((p) => [p, texts.get(p) ?? ""]));
  const parsed = readCheckAnswer({
    punkte: [{
      punkt: "DF2", abweichung: deviation, begruendung: "Begründung.", nicht_gesehen: ["Code außerhalb der Gruppe"],
      befunde: finding ? [{ aussage: "Kennwort im Protokoll", einstieg: "Aufruf", weg: "Abgleich", schutz: "Kein Filter erkennbar", wirkung: "Doppelte Ausgabe", annahmen: "Bei Wiederholung", fundstellen: [{ datei: "src/a.py", zeilen: "2", zitat: "log(kennwort)" }] }] : [],
    }],
  }, ["DF2"], sent);
  const files = Object.fromEntries([...code, "README.md"].map((p) => [p, input().now.get(p)!]));
  return withGroupAnswers(s, parsed, { at, files, state: "abc", run: {}, newId, group: name, code });
}
const df2 = (s: StoredReview, over: Partial<ReviewInput> = {}) => reviewOf(s, input(over)).points.find((p) => p.id === "DF2")!;

describe("groups of source files (decision 90)", () => {
  const file = (path: string, bytes: number): FileEntry => ({ path, bytes, lines: Math.max(1, Math.round(bytes / 40)), sha256: hash("x"), kind: "code", ext: ".py", language: "python" } as FileEntry);
  const limits = { context: 60_000, output: 64_000 };

  it("keeps a part that fits as one group, and cuts one that does not between whole files in path order", () => {
    const small = { name: "Klein", files: [file("k/a.py", 2000), file("k/b.py", 2000)] };
    const big = { name: "Groß", files: [file("g/c.py", 60_000), file("g/a.py", 60_000), file("g/b.py", 60_000)] };
    const groups = checkGroups([small, big], 10_000, limits);
    expect(groups.map((g) => g.name)).toEqual(["Klein", "Groß (1/3)", "Groß (2/3)", "Groß (3/3)"]);
    expect(groups.map((g) => g.files)).toEqual([["k/a.py", "k/b.py"], ["g/a.py"], ["g/b.py"], ["g/c.py"]]);
    expect(groups.every((g) => g.fits)).toBe(true);
    // Every file is in exactly one group.
    expect(groups.flatMap((g) => g.files).sort()).toEqual([...small.files, ...big.files].map((f) => f.path).sort());
  });

  it("never cuts a file: one that does not fit on its own stays a group that does not fit", () => {
    const groups = checkGroups([{ name: "Riesig", files: [file("r/x.py", 400_000)] }], 10_000, limits);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ name: "Riesig", files: ["r/x.py"], fits: false });
  });

  it("holds the groups to what the provider counts", () => {
    const part = { name: "P", files: [file("p/a.py", 60_000), file("p/b.py", 60_000)] };
    expect(checkGroups([part], 10_000, limits)).toHaveLength(2);
    expect(checkGroups([part], 10_000, limits, (e) => ({ ...e, inputTokens: Math.round(e.inputTokens / 2) }))).toHaveLength(1);
  });

  it("gives two groups of one name distinct names", () => {
    const groups = checkGroups([{ name: "X", files: [file("a.py", 100)] }, { name: "X", files: [file("b.py", 100)] }], 0, limits);
    expect(groups.map((g) => g.name)).toEqual(["X", "X · 2"]);
  });

  it("estimates more for more points, and for more files", () => {
    const one = groupEstimate([file("a.py", 1000)], 0, 1);
    expect(groupEstimate([file("a.py", 1000)], 0, 3).outputTokens).toBeGreaterThan(one.outputTokens);
    expect(groupEstimate([file("a.py", 1000), file("b.py", 1000)], 0, 1).inputTokens).toBeGreaterThan(one.inputTokens);
  });
});

describe("answers per group (decision 90)", () => {
  it("flags only new deviations in current groups and honours confirmed findings", () => {
    const judged = changedReview(evidenced(emptyReview(), input()), { verdict: { id: "DF2", v: "erfuellt", covered: true } }, input(), "1");
    const a = inGroup(judged, "A", ["src/a.py"], "2", "ja", true);
    const both = inGroup(a, "B", ["src/b.py"], "3", "nein");
    expect(df2(both)).toMatchObject({ newDeviation: true, verdict: "erfuellt", stale: [] });
    expect(df2(both, { division: [division[1]!] }).newDeviation).toBe(false);
    expect(df2(both, { now: new Map(input().now).set("src/a.py", hash("c")) }).newDeviation).toBe(false);
    const confirmed = changedReview(both, { finding: { id: both.findings[0]!.id, v: "stimmt" } }, input(), "4");
    const later = inGroup(confirmed, "A", ["src/a.py"], "5", "nein");
    expect(df2(later)).toMatchObject({ newDeviation: false, verdict: "nicht" });
  });

  it("keeps a judged finding bound to its original files after replacing a group answer", () => {
    const first = inGroup(emptyReview(), "A", ["src/a.py"], "1", "ja", true);
    const judged = changedReview(first, { finding: { id: first.findings[0]!.id, v: "test" } }, input(), "2");
    const next = inGroup(judged, "A", ["src/a.py"], "3", "nein");
    expect(df2(next, { now: new Map(input().now).set("src/a.py", hash("c")) }).findings[0])
      .toMatchObject({ earlier: true, stale: true });
  });

  it("keeps each group's answer for its own files, with no answer for the whole point", () => {
    let s = inGroup(emptyReview(), "A", ["src/a.py"], "2026-12-05T10:00:00.000Z", "ja", true);
    let p = df2(s);
    expect(p.answer).toBeNull();
    expect(p.groups?.division.map((r) => [r.name, r.answer?.deviation ?? null])).toEqual([["A", "ja"], ["B", null]]);
    expect(p.groups?.open).toEqual(["B"]);
    expect(p.answered).toBe(false);
    expect(p.findings).toHaveLength(1);
    expect(p.findings[0]).toMatchObject({ group: "A", earlier: false, stale: false });
    s = inGroup(s, "B", ["src/b.py"], "2026-12-05T10:00:01.000Z", "nein");
    p = df2(s);
    expect(p.groups?.open).toEqual([]);
    expect(p.answered).toBe(true);
    // A deviation claimed in one group keeps the point out of the bulk confirmation.
    expect(p.unremarkable).toBe(false);
  });

  it("replaces only the same group's answer, known by its files; its open findings go, judged ones stay", () => {
    let s = inGroup(emptyReview(), "A", ["src/a.py"], "2026-12-05T10:00:00.000Z", "ja", true);
    s = inGroup(s, "B", ["src/b.py"], "2026-12-05T10:00:01.000Z", "nein");
    const judged = changedReview(s, { finding: { id: s.findings[0]!.id, v: "stimmt" } }, input(), "2026-12-05T11:00:00.000Z");
    const again = inGroup(judged, "A", ["src/a.py"], "2026-12-05T12:00:00.000Z", "ja", true);
    expect(again.groupAnswers?.["DF2"]).toHaveLength(2);
    const p = df2(again);
    expect(p.groups?.division.find((r) => r.name === "A")?.answer?.at).toBe("2026-12-05T12:00:00.000Z");
    expect(p.groups?.division.find((r) => r.name === "B")?.answer?.deviation).toBe("nein");
    expect(p.findings.map((f) => [f.v, f.earlier])).toEqual([["stimmt", true], ["offen", false]]);
  });

  it("marks only the group's answer stale whose file changed", () => {
    const s = inGroup(inGroup(emptyReview(), "A", ["src/a.py"], "2026-12-05T10:00:00.000Z", "nein"), "B", ["src/b.py"], "2026-12-05T10:00:01.000Z", "nein");
    const p = df2(s, { now: new Map([["src/a.py", hash("a")], ["src/b.py", hash("c")], ["README.md", hash("r")]]) });
    expect(p.groups?.division.find((r) => r.name === "A")?.answer?.stale).toEqual([]);
    expect(p.groups?.division.find((r) => r.name === "B")?.answer?.stale).toEqual(["src/b.py"]);
    expect(p.groups?.open).toEqual(["B"]);
    expect(p.answered).toBe(false);
  });

  it("shows answers of an earlier division apart and never counts them for today's groups", () => {
    const s = inGroup(emptyReview(), "Alles", ["src/a.py", "src/b.py"], "2026-12-05T10:00:00.000Z", "nein");
    const p = df2(s);
    expect(p.groups?.former.map((a) => a.group)).toEqual(["Alles"]);
    expect(p.groups?.division.every((r) => r.answer === null)).toBe(true);
    expect(p.groups?.open).toEqual(["A", "B"]);
    // Renamed but with the same files, it is the same group.
    expect(groupKey(["src/b.py", "src/a.py"])).toBe(groupKey(["src/a.py", "src/b.py"]));
  });

  it("puts in force the kind of answer asked last: a newer answer for the whole project makes group answers older", () => {
    const grouped = inGroup(emptyReview(), "A", ["src/a.py"], "2026-12-05T10:00:00.000Z", "ja", true);
    const whole = withAnswers(grouped, readCheckAnswer({ punkte: [{ punkt: "DF2", abweichung: "nein", begruendung: "Nichts gefunden.", befunde: [], nicht_gesehen: [] }] }, ["DF2"], texts),
      { at: "2026-12-05T11:00:00.000Z", files: { "src/a.py": hash("a"), "src/b.py": hash("b"), "README.md": hash("r") }, state: "abc", run: {}, newId });
    let p = df2(whole, { division: null });
    expect(p.answer?.deviation).toBe("nein");
    expect(p.answered).toBe(true);
    expect(p.groups?.older.map((a) => a.group)).toEqual(["A"]);
    // The open finding of the group answer went with the newer answer.
    expect(p.findings).toEqual([]);
    // Asked in groups again, the whole answer is the earlier one.
    const back = inGroup(whole, "A", ["src/a.py"], "2026-12-05T12:00:00.000Z", "nein");
    p = df2(back);
    expect(p.answer).toBeNull();
    expect(p.groups?.wholeBefore?.deviation).toBe("nein");
  });

  it("asks a point about the documentation never in groups", () => {
    const docs = reviewOf(emptyReview(), input({ docs: { files: ["README.md"], out: [] } })).points.filter((p) => p.id.startsWith("DO"));
    for (const p of docs) expect(p.groups).toBeNull();
  });

  it("reads stored group answers whole, and refuses a malformed one whole", () => {
    const s = inGroup(emptyReview(), "A", ["src/a.py"], "2026-12-05T10:00:00.000Z", "ja", true);
    const raw = JSON.parse(JSON.stringify(s)) as StoredReview;
    expect(readReview(raw)).toEqual(raw);
    expect(() => readReview({ ...raw, groupAnswers: { DF2: [{ ...raw.groupAnswers!["DF2"]![0], code: [] }] } })).toThrow();
    expect(() => readReview({ ...raw, groupAnswers: { DF2: [{ ...raw.groupAnswers!["DF2"]![0], group: 3 }] } })).toThrow();
    expect(() => readReview({ ...raw, findings: [{ ...raw.findings[0], group: 3 }] })).toThrow();
    // A review from before decision 90 has no group answers and is read as it is.
    expect(readReview(emptyReview())).toEqual(emptyReview());
  });

  it("binds a verdict to the files of the group answers in force", () => {
    const s = inGroup(inGroup(emptyReview(), "A", ["src/a.py"], "2026-12-05T10:00:00.000Z", "nein"), "B", ["src/b.py"], "2026-12-05T10:00:01.000Z", "nein");
    const judged = changedReview(evidenced(s, input()), { verdict: { id: "DF2", v: "erfuellt", covered: true } }, input(), "2026-12-05T11:00:00.000Z");
    expect(Object.keys(judged.verdicts["DF2"]!.files).sort()).toEqual(["README.md", "src/a.py", "src/b.py"]);
  });
});

describe("the prompt of a group (decision 90)", () => {
  const entry = (path: string): FileEntry => ({ path, bytes: 6, lines: 1, sha256: hash("a"), kind: "code", ext: ".py", language: "python" } as FileEntry);
  const point = { id: "DF2", question: "Frage?", met: "erfüllt", facts: [], claims: [] };

  it("names the group, its place, and the source files it does not carry", () => {
    const prompt = checkPrompt({ state: "abc", guidance: [], code: [{ entry: entry("src/a.py"), text: "x = 1\n" }], points: [point], group: { name: "A", index: 1, total: 2, others: ["src/b.py"] } });
    expect(prompt).toContain("Gruppe „A“, Gruppe 1 von 2");
    expect(prompt).toContain("Diese Quelldateien im Umfang liegen dir nicht vor: src/b.py.");
    expect(prompt).toContain("=== src/a.py ===");
    expect(prompt).not.toContain("=== src/b.py ===");
  });

  it("lists at most a fixed number of other paths and counts the rest, never leaving them unsaid", () => {
    const others = Array.from({ length: GROUP_OTHERS_LISTED + 7 }, (_, i) => `x/${i}.py`);
    const prompt = checkPrompt({ state: "abc", guidance: [], code: [{ entry: entry("src/a.py"), text: "x = 1\n" }], points: [point], group: { name: "A", index: 1, total: 2, others } });
    expect(prompt).toContain(`x/${GROUP_OTHERS_LISTED - 1}.py und 7 weitere, hier nicht aufgeführt`);
    expect(prompt).not.toContain(`x/${GROUP_OTHERS_LISTED}.py`);
  });

  it("carries no group paragraph for the documentation", () => {
    const prompt = checkPrompt({ state: "abc", guidance: [], code: [], points: [point], docs: true, group: { name: "A", index: 1, total: 2, others: [] } });
    expect(prompt).not.toContain("Gruppe „A“");
  });
});
