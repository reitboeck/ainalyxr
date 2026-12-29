import { describe, expect, it } from "vitest";
import { pointsFor, type ClassView, type Conditions, type Readings } from "../src/classification.js";
import { changedReview, emptyReview, factsOf, reviewOf, type ReviewInput } from "../src/review.js";
import {
  bindingOf, changedSplit, emptySplit, findQuote, guidancePoints, kindIsMust, readSplit, readSplitAnswer, readSplitChange, splitPrompt, splitView,
  uncoveredOf, withProposal, type GuidanceText, type ProposedStatement, type StoredSplit,
} from "../src/statements.js";
import { readSortAnswer, sortExcerpt, sortPrompt, SORT_FILE_BYTES, type StoredSort } from "../src/sorting.js";

const SPEC = [
  "# Anforderungen",                                             // 1
  "",                                                           // 2
  "Einleitender Text ohne Aussage.",                             // 3
  "- LB-03 Ein Artikel hat eine eindeutige Nummer.",             // 4
  "- LB-05 Der Bestand wird nie negativ.",                       // 5
  "LB-07 Jede Buchung trägt Zeitpunkt und Benutzer.",            // 6
  "",                                                           // 7
  "```",                                                        // 8
  "- im Codeblock, keine Aussage",                               // 9
  "```",                                                        // 10
  "## Sicherheit",                                               // 11
  "* Keine Geheimnisse ins Protokoll.",                          // 12
].join("\n") + "\n";
const README = ["# lagerbuch", "", "* Keine Geheimnisse ins Protokoll.", "Mehr Text."].join("\n") + "\n";
const files = (spec = SPEC): GuidanceText[] => [{ path: "SPEC.md", text: spec, hash: spec === SPEC ? "s1" : "s2" }, { path: "README.md", text: README, hash: "r1" }];
const at = "2026-12-05T21:00:00Z";
/**
 * A split as an earlier version stored it, proposed without AI (by list items, kind by words, no
 * question). No proposal is made that way any more (decision 78); stored ones stay readable, and
 * they serve here as fixed data for everything that does not depend on who proposed.
 */
const earlier: Record<string, ProposedStatement[]> = {
  "SPEC.md": [
    { file: "SPEC.md", lines: [4, 4], quote: "LB-03 Ein Artikel hat eine eindeutige Nummer.", kind: "verhalten", question: "" },
    { file: "SPEC.md", lines: [5, 5], quote: "LB-05 Der Bestand wird nie negativ.", kind: "ausschluss", question: "" },
    { file: "SPEC.md", lines: [6, 6], quote: "LB-07 Jede Buchung trägt Zeitpunkt und Benutzer.", kind: "verhalten", question: "" },
    { file: "SPEC.md", lines: [12, 12], quote: "Keine Geheimnisse ins Protokoll.", kind: "sicherheit", question: "" },
  ],
  "README.md": [{ file: "README.md", lines: [3, 3], quote: "Keine Geheimnisse ins Protokoll.", kind: "sicherheit", question: "" }],
};
const earlierOf = (f: GuidanceText) => earlier[f.path] ?? [];
/** Both files kept as guidance: since decision 83 only kept files are in the standard. */
const keepAll = (s: StoredSplit): StoredSplit => ({ ...s, kept: { "SPEC.md": { at }, "README.md": { at } } });
const proposed = (f = files()) => keepAll(withProposal(emptySplit(), f.flatMap(earlierOf), { at, by: "ohne-ki", files: f, unseen: [], run: null }));
const ok = (s: StoredSplit, f = files()) => splitView(s, f, "normal");

describe("a stored split", () => {
  it("rejects reused GD numbers, inconsistent decisions and incomplete runs before they can be saved again", () => {
    const s = proposed();
    for (const damaged of [
      { nextId: 5 }, { nextId: 6.5 },
      { excluded: { "SPEC.md": { reason: "doppelt", at } } },
      { excluded: { "OTHER.md": null } },
      { accepted: { files: {}, at, ids: ["GD99"], need: "normal" } },
      { runs: [{ at, files: {} }] },
      { sort: { at, items: [], unseen: [] } },
    ]) expect(() => readSplit({ ...s, ...damaged })).toThrow();
  });

  it("gives ids in the order of file and line, with the heading each stands under", () => {
    const s = proposed();
    expect(s.statements.map((x) => `${x.id} ${x.file}:${x.lines[0]} ${x.section}`)).toEqual([
      "GD1 SPEC.md:4 Anforderungen", "GD2 SPEC.md:5 Anforderungen", "GD3 SPEC.md:6 Anforderungen", "GD4 SPEC.md:12 Sicherheit", "GD5 README.md:3 lagerbuch",
    ]);
    expect(s.nextId).toBe(6);
    expect(readSplit(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it("keeps statements an earlier version proposed without AI readable and marked, and refuses a proposal without AI as a change (decision 78)", () => {
    const v = ok(proposed());
    expect(v.statements.every((x) => x.by === "ohne-ki")).toBe(true);
    expect(v.statements.find((x) => x.id === "GD3")!.question).toBe("Hält der Code diese Aussage der Vorgabe ein?");
    expect(readSplitChange({ propose: { file: null } })).toBeNull();
    expect(readSplitChange({ propose: { file: "SPEC.md" } })).toBeNull();
  });
});

describe("the view of a split", () => {
  it("names the lines no statement covers, blank lines aside, and a quote that stands word for word in two files", () => {
    const v = ok(proposed());
    const spec = v.files.find((f) => f.path === "SPEC.md")!;
    expect(spec.uncovered).toEqual([[1, 3], [8, 11]]);
    expect(spec.uncoveredLines).toBe(6);
    expect(v.statements.find((s) => s.id === "GD4")!.sameIn).toEqual(["README.md:3"]);
    expect(uncoveredOf("a\n\nb\n", [])).toEqual([[1, 3]]);
  });

  it("cannot be accepted while a behaviour statement is not marked load-bearing at normal need, or a quote does not stand there", () => {
    const s = proposed();
    expect(ok(s).blockers).toEqual(["noch keine Verhaltensaussage als tragend gekennzeichnet"]);
    const marked = changedSplit(s, { tragend: { id: "GD3", on: true } }, ok(s), at);
    expect(ok(marked).blockers).toEqual([]);
    // The file changed: the quote of GD2 is gone and blocks; nothing is repaired.
    const changed = files(SPEC.replace("LB-05 Der Bestand wird nie negativ.", "LB-05 Der Bestand darf negativ werden."));
    const v = ok(marked, changed);
    expect(v.statements.find((x) => x.id === "GD2")).toMatchObject({ found: false, fileChanged: true });
    expect(v.blockers).toContain("GD2: Der Beleg steht nicht an den Zeilen, die die KI nennt");
  });

  it("makes what follows mandatory by kind and need", () => {
    expect([kindIsMust("ausschluss", "normal", false), kindIsMust("verhalten", "normal", false), kindIsMust("verhalten", "normal", true), kindIsMust("test", "hoch", false), kindIsMust("sonst", "hoch", false)])
      .toEqual([true, false, true, true, false]);
  });
});

describe("the user's changes", () => {
  it("asks a reason when a changed kind lets a mandatory point fall away, and keeps the proposed kind", () => {
    const s = proposed();
    expect(() => changedSplit(s, { kind: { id: "GD4", kind: "sonst" } }, ok(s), at)).toThrow(/Begründung/);
    const changed = changedSplit(s, { kind: { id: "GD4", kind: "sonst", reason: "Nur ein Hinweis zum Stil" } }, ok(s), at);
    expect(ok(changed).statements.find((x) => x.id === "GD4")).toMatchObject({ proposedKind: "sicherheit", kind: "sonst", kindReason: "Nur ein Hinweis zum Stil", must: false });
    // Raising needs none.
    expect(ok(changedSplit(s, { kind: { id: "GD1", kind: "ausschluss" } }, ok(s), at)).statements[0]!.must).toBe(true);
    // A kind the user raised counts as it is now: lowering it again asks for a reason too.
    const raised = changedSplit(s, { kind: { id: "GD1", kind: "ausschluss" } }, ok(s), at);
    expect(() => changedSplit(raised, { kind: { id: "GD1", kind: "sonst" } }, ok(raised), at)).toThrow(/Begründung/);
  });

  it("strikes only with a reason, and a struck statement is no point", () => {
    // GD2 is an exclusion, GD1 and GD3 are behaviour.
    const s = proposed();
    expect(() => changedSplit(s, { strike: { id: "GD5", reason: " " } }, ok(s), at)).toThrow(/Begründung/);
    let next = changedSplit(s, { strike: { id: "GD5", reason: "Steht auch in SPEC.md" } }, ok(s), at);
    next = changedSplit(next, { tragend: { id: "GD3", on: true } }, ok(next), at);
    next = changedSplit(next, { accept: true }, ok(next), at);
    expect(next.accepted?.ids).toEqual(["GD1", "GD2", "GD3", "GD4"]);
    expect(guidancePoints(ok(next)).map((p) => [p.id, p.must])).toEqual([["GD1", false], ["GD2", true], ["GD3", true], ["GD4", true]]);
  });

  it("locks the statements while the acceptance stands, and a changed file makes it stale without resetting it", () => {
    let s = proposed();
    s = changedSplit(s, { tragend: { id: "GD3", on: true } }, ok(s), at);
    s = changedSplit(s, { accept: true }, ok(s), at);
    expect(() => changedSplit(s, { strike: { id: "GD1", reason: "x" } }, ok(s), at)).toThrow(/zurück/);
    expect(() => withProposal(s, [], { at, by: "ohne-ki", files: files(), unseen: [], run: null })).toThrow(/zurück/);
    const v = ok(s, files(SPEC + "- LB-09 Neu.\n"));
    expect(v.current).toBe(false);
    expect(v.accepted?.stale).toEqual(["SPEC.md hat sich seit dem Annehmen geändert"]);
    expect(guidancePoints(v).length).toBe(5);
    expect(ok(changedSplit(s, { withdraw: true }, ok(s), at)).accepted).toBeNull();
  });

  it("marks acceptance stale for every undecided candidate without treating it as guidance", () => {
    let s = proposed();
    s = changedSplit(s, { tragend: { id: "GD3", on: true } }, ok(s), at);
    s = changedSplit(s, { accept: true }, ok(s), at);
    const added = [...files(), { path: "NEU.md", text: "# Zusatz", hash: "n1" },
      { path: "PLAN.markdown", text: "# Plan", hash: "p1" }];
    const v = ok(s, added);
    expect(v.current).toBe(false);
    expect(v.accepted?.stale).toEqual(["NEU.md ist noch nicht als Vorgabe eingeordnet", "PLAN.markdown ist noch nicht als Vorgabe eingeordnet"]);
    expect(v.blockers).toHaveLength(2);
    expect(guidancePoints(v)).toEqual(guidancePoints(ok(s)));
    expect(() => changedSplit(s, { accept: true }, v, at)).toThrow(/NEU.md/);
    s = changedSplit(s, { withdraw: true }, v, at);
    s = changedSplit(s, { keep: { path: "NEU.md", on: true } }, ok(s, added), at);
    expect(() => changedSplit(s, { accept: true }, ok(s, added), at)).toThrow(/PLAN.markdown/);
    s = changedSplit(s, { exclude: { path: "PLAN.markdown", reason: "Plan" } }, ok(s, added), at);
    expect(() => changedSplit(s, { accept: true }, ok(s, added), at)).toThrow(/NEU.md/);
  });

  it("marks the earlier statements of a file as replaced when it is split anew, with new ids", () => {
    const s = proposed();
    const again = withProposal(s, [{ ...earlierOf(files()[1]!)[0]!, question: "Steht ein Geheimnis im Protokoll?" }], { at: "2026-12-06T08:00:00Z", by: "ki", files: [files()[1]!], unseen: [], run: { model: "x" } });
    expect(again.statements.find((x) => x.id === "GD5")!.replaced).toBeDefined();
    expect(ok(again).statements.map((x) => x.id)).toEqual(["GD1", "GD2", "GD3", "GD4", "GD6"]);
    expect(ok(again).replaced).toBe(1);
    expect(ok(again).statements.find((x) => x.id === "GD6")!.by).toBe("ki");
  });
});

describe("a model's split", () => {
  const texts = new Map(files().map((f) => [f.path, f.text]));
  const item = (over: object = {}) => ({ anforderung: "Der Bestand darf nicht unter null fallen.", datei: "SPEC.md", zeilen: "5", zitat: "Der Bestand wird nie negativ.", art: "verhalten", pruefrage: "Lässt der Code einen negativen Bestand zu?", ...over });

  it("refuses a split whose omissions are malformed", () => {
    expect(() => readSplitAnswer({ aussagen: [item()], nicht_zerlegt: [false] }, texts)).toThrow();
  });

  it("keeps a quote that does not stand there as a statement, marked, and refuses faults of the form whole", () => {
    const read = readSplitAnswer({ aussagen: [item(), item({ zeilen: "4", zitat: "erfunden" })], nicht_zerlegt: ["Abschnitt Export unklar"] }, texts);
    expect(read.statements.length).toBe(2);
    expect(read.unseen).toEqual(["Abschnitt Export unklar"]);
    const s = keepAll(withProposal(emptySplit(), read.statements, { at, by: "ki", files: files(), unseen: read.unseen, run: { model: "x" } }));
    // In the order of file and line: the invented quote at line 4 comes first.
    expect(ok(s).statements.map((x) => x.found)).toEqual([false, true]);
    expect(ok(s).statements[1]!.requirement).toBe("Der Bestand darf nicht unter null fallen.");
    expect(guidancePoints(ok(s))).toEqual([]);
    expect(() => readSplitAnswer({ aussagen: [item({ art: "wichtig" })] }, texts)).toThrow(/Arten/);
    expect(() => readSplitAnswer({ aussagen: [item({ datei: "andere.md" })] }, texts)).toThrow(/keine gesendete Datei/);
    expect(() => readSplitAnswer({ aussagen: [item({ pruefrage: "" })] }, texts)).toThrow(/Prüffrage/);
    // The requirement in the model's words is asked for; without it the answer is not in the form (decision 83).
    expect(() => readSplitAnswer({ aussagen: [item({ anforderung: " " })] }, texts)).toThrow(/keine Anforderung/);
    expect(() => readSplitAnswer({}, texts)).toThrow(/aussagen/);
  });

  it("sends only the guidance, numbered, and sets a limit, not a target", () => {
    const prompt = splitPrompt({ state: "abc", guidance: files().map((f) => ({ entry: { path: f.path, lines: 12 } as never, text: f.text })) });
    expect(prompt).toContain("=== SPEC.md ===");
    expect(prompt).toContain("   5| - LB-05 Der Bestand wird nie negativ.");
    expect(prompt).toContain("Das ist eine Grenze, kein Ziel");
  });
});

describe("the statements as check points", () => {
  const conditions: Conditions = { S2: false, S3: true, S4: true, S5: true, S7: false, S8: true, tests: true, trennung: true, ausschluss: false };
  const view: ClassView = {
    rows: [], points: pointsFor(conditions, false, false), total: 16, confirmed: 16, need: "normal", hostile: false,
    fixed: { at: "x", state: "abc", overviewAt: "y" }, wasFixed: null, reopened: [], environment: null,
  };
  const readings: Readings = { effects: [], links: [], signals: [], guidance: [], packages: [], packageFiles: [], unreadablePackageFiles: [], notReadPackageFiles: [], tests: [], known: new Set(["SPEC.md"]) };
  let s = proposed();
  s = changedSplit(s, { tragend: { id: "GD3", on: true } }, ok(s), at);
  s = changedSplit(s, { accept: true }, ok(s), at);
  const input = (accepted: boolean): ReviewInput => ({
    classification: view, readings, relations: [], importsRead: true, overview: null, now: new Map([["SPEC.md", "s1"], ["README.md", "r1"]]),
    scoped: ["SPEC.md", "README.md"], guidance: ["SPEC.md", "README.md"], state: "abc",
    statements: guidancePoints(ok(s)), guidanceAcceptedAt: accepted ? at : null,
  });

  it("stand after GD0 with their mandatory state, their question and their quote as a fact", () => {
    const r = reviewOf(emptyReview(), input(true));
    expect(r.points.slice(0, 6).map((p) => `${p.id}${p.must ? "!" : ""}`)).toEqual(["GD0!", "GD1", "GD2!", "GD3!", "GD4!", "GD5!"]);
    expect(r.points.find((p) => p.id === "GD3")).toMatchObject({ group: "GD", question: "Hält der Code diese Aussage der Vorgabe ein?", met: "Der Code hält die Aussage ein.", notAsked: null });
    expect(r.points.find((p) => p.id === "GD2")!.met).toBe("Der Code tut nicht, was die Aussage ausschließt.");
    expect(factsOf("GD3", input(true))[0]).toMatchObject({ text: "Die Vorgabe sagt in SPEC.md, Zeile 6: „LB-07 Jede Buchung trägt Zeitpunkt und Benutzer.“", places: [{ path: "SPEC.md", line: 6 }] });
    expect(r.rule.must).toBe(view.points.filter((p) => p.applies && p.must).length + 1 + 4);
  });

  it("let GD0 be met only while the acceptance holds for the files as they are now", () => {
    expect(() => changedReview(emptyReview(), { verdict: { id: "GD0", v: "erfuellt" } }, input(false), at)).toThrow(/angenommen/);
    expect(changedReview(emptyReview(), { verdict: { id: "GD0", v: "erfuellt" } }, input(true), at).verdicts["GD0"]?.v).toBe("erfuellt");
  });
});

describe("marking a whole section load-bearing (decision 74)", () => {
  it("marks every live behaviour statement of the section, and each stays changeable on its own", () => {
    const s = proposed();
    const v = ok(s);
    const inSection = v.statements.filter((x) => x.file === "SPEC.md" && x.kind === "verhalten");
    expect(inSection.length).toBeGreaterThan(0);
    const section = inSection[0]!.section;
    const ids = inSection.filter((x) => x.section === section).map((x) => x.id);
    const all = changedSplit(s, readSplitChange({ tragendSection: { file: "SPEC.md", section, on: true } }) as never, v, at);
    expect(ok(all).statements.filter((x) => x.tragend).map((x) => x.id)).toEqual(ids);
    // Others are untouched: another file, or not a behaviour statement.
    expect(ok(all).statements.filter((x) => x.tragend && (x.file !== "SPEC.md" || x.kind !== "verhalten"))).toEqual([]);
    const one = changedSplit(all, { tragend: { id: ids[0]!, on: false } }, ok(all), at);
    expect(ok(one).statements.find((x) => x.id === ids[0])!.tragend).toBe(false);
    const none = changedSplit(one, { tragendSection: { file: "SPEC.md", section, on: false } }, ok(one), at);
    expect(ok(none).statements.some((x) => x.tragend)).toBe(false);
  });

  it("refuses a section without a behaviour statement, and a malformed change", () => {
    const s = proposed();
    expect(() => changedSplit(s, { tragendSection: { file: "SPEC.md", section: "gibt es nicht", on: true } }, ok(s), at)).toThrow("keine Verhaltensaussage");
    expect(readSplitChange({ tragendSection: { file: "SPEC.md", section: 3, on: true } })).toBeNull();
  });
});

describe("placing, kinds at once and what is in the standard (decision 80)", () => {
  // The model named line 4 for a sentence that stands word for word at line 5.
  const moved = () => keepAll(withProposal(emptySplit(), [
    { file: "SPEC.md", lines: [4, 4], quote: "LB-05 Der Bestand wird nie negativ.", kind: "ausschluss", question: "Wird der Bestand negativ?" },
    { file: "SPEC.md", lines: [6, 6], quote: "Das steht nirgends.", kind: "verhalten", question: "?" },
    { file: "README.md", lines: [3, 3], quote: "Keine Geheimnisse ins Protokoll.", kind: "sicherheit", question: "?" },
  ], { at, by: "ki", files: files(), unseen: [], run: { model: "x" } }));

  it("binds a quote only to the line where it stands word for word, keeps the model's lines, and takes the binding back", () => {
    const s = moved();
    const v = ok(s);
    expect(v.statements[0]).toMatchObject({ found: false, nowAt: 5, nowLines: [5, 5] });
    expect(() => changedSplit(s, { place: { id: "GD1", line: 7 } }, v, at)).toThrow(/wörtlich/);
    expect(() => changedSplit(s, { place: { id: "GD2", line: 1 } }, v, at)).toThrow(/wörtlich/);
    const bound = changedSplit(s, readSplitChange({ place: { id: "GD1", line: 5 } }) as never, v, at);
    expect(ok(bound).statements[0]).toMatchObject({ found: true, lines: [5, 5], proposedLines: [4, 4], placeChanged: true });
    expect(ok(bound).blockers).not.toContain("GD1: Der Beleg steht nicht an den Zeilen, die die KI nennt");
    expect(readSplit(JSON.parse(JSON.stringify(bound)))).toEqual(bound);
    expect(ok(changedSplit(bound, { place: { id: "GD1", line: null } }, ok(bound), at)).statements[0]).toMatchObject({ found: false, placeChanged: false });
    expect(readSplitChange({ place: { id: "GD1", line: 0 } })).toBeNull();
  });

  it("changes a whole kind at once, with a reason where mandatory points fall away, and leaves other kinds and files out of the standard alone", () => {
    const s = changedSplit(moved(), { exclude: { path: "README.md", reason: "doppelt" } }, ok(moved()), at);
    const v = ok(s);
    expect(v.statements.map((x) => [x.id, x.inStandard])).toEqual([["GD1", true], ["GD2", true], ["GD3", false]]);
    expect(() => changedSplit(s, { kindGroup: { from: "ausschluss", to: "sonst" } }, v, at)).toThrow(/eine Aussage keine Pflicht mehr/);
    const lowered = changedSplit(s, readSplitChange({ kindGroup: { from: "ausschluss", to: "sonst", reason: "nur Hinweise" } }) as never, v, at);
    expect(ok(lowered).statements.map((x) => [x.id, x.kind, x.kindReason])).toEqual([["GD1", "sonst", "nur Hinweise"], ["GD2", "verhalten", ""], ["GD3", "sicherheit", ""]]);
    // Raising needs none; a kind without a live statement in the standard is refused.
    expect(ok(changedSplit(s, { kindGroup: { from: "verhalten", to: "sicherheit" } }, v, at)).statements[1]!.must).toBe(true);
    expect(() => changedSplit(s, { kindGroup: { from: "sicherheit", to: "sonst", reason: "x" } }, v, at)).toThrow(/keine Aussage/);
    expect(readSplitChange({ kindGroup: { from: "x", to: "sonst" } })).toBeNull();
  });
});

describe("quotes over hard-wrapped lines (decision 83)", () => {
  const WRAPPED = ["# Regeln", "", "Jede Buchung wird mit Zeitpunkt", "und Benutzer gespeichert, damit sie", "sich später nachvollziehen lässt.", ""].join("\n");
  const f = (): GuidanceText[] => [{ path: "AGENTS.md", text: WRAPPED, hash: "a1" }];
  const one = (lines: [number, number], quote: string) => ({ ...withProposal(emptySplit(), [{ file: "AGENTS.md", lines, requirement: "Buchungen sind nachvollziehbar.", quote, kind: "verhalten", question: "?" }], { at, by: "ki", files: f(), unseen: [], run: null }), kept: { "AGENTS.md": { at } } });

  it("finds a quote across lines, and names it nowhere only when it is in the file nowhere", () => {
    expect(findQuote(WRAPPED, "Zeitpunkt und Benutzer gespeichert")).toEqual([3, 4]);
    expect(findQuote(WRAPPED, "damit sie sich später")).toEqual([4, 5]);
    expect(findQuote(WRAPPED, "Regeln")).toEqual([1, 1]);
    expect(findQuote(WRAPPED, "steht nicht da")).toBeNull();
  });

  it("joins a range named too short with the lines the quote spans, and takes a range elsewhere not along", () => {
    expect(bindingOf([3, 4], [4, 5])).toEqual([3, 5]);
    expect(bindingOf([1, 1], [4, 5])).toEqual([4, 5]);
    // The model named 3-4; the quote reaches into 5. It stands there, so it is no invention.
    const s = one([3, 4], "damit sie sich später nachvollziehen");
    const v = splitView(s, f(), "normal");
    expect(v.statements[0]).toMatchObject({ found: false, nowAt: 4, nowLines: [3, 5] });
    const bound = changedSplit(s, { place: { id: "GD1", line: 4 } }, v, at);
    expect(splitView(bound, f(), "normal").statements[0]).toMatchObject({ found: true, lines: [3, 5], proposedLines: [3, 4] });
  });
});

describe("which Markdown files steer the build (decision 83)", () => {
  const sort = (items: StoredSort["items"], hashes = { "SPEC.md": "s1", "README.md": "r1" }): StoredSort =>
    ({ at, files: hashes, sent: { "SPEC.md": [12, 12], "README.md": [4, 4] }, items, unseen: [], run: null });
  const base = () => withProposal(emptySplit(), files().flatMap(earlierOf), { at, by: "ohne-ki", files: files(), unseen: [], run: null });

  it("leaves no file in the standard before the user decides, and blocks until every file is decided", () => {
    const v = ok(base());
    expect(v.undecided).toEqual(["SPEC.md", "README.md"]);
    expect(v.statements.every((x) => !x.inStandard)).toBe(true);
    expect(v.blockers.slice(0, 2)).toEqual(["SPEC.md ist noch nicht eingeordnet: Steuert die Datei den Bau?", "README.md ist noch nicht eingeordnet: Steuert die Datei den Bau?"]);
    expect(v.files.map((x) => [x.path, x.known, x.decided])).toEqual([["SPEC.md", true, null], ["README.md", false, null]]);
  });

  it("takes the model's classification over only for undecided files whose classification is not stale", () => {
    let s: StoredSplit = { ...base(), sort: sort([
      { file: "SPEC.md", role: "spezifikation", steers: true, reason: "Legt fest, was das Programm tut." },
      { file: "README.md", role: "beschreibung", steers: false, reason: "Beschreibt das Projekt." },
    ]) };
    expect(readSplit(JSON.parse(JSON.stringify(s)))).toEqual(s);
    const v = ok(s);
    expect(v.files[0]!.sorted).toMatchObject({ role: "spezifikation", steers: true, stale: false, cut: null });
    s = changedSplit(s, readSplitChange({ takeSort: true }) as never, v, at);
    const after = ok(s);
    expect(after.files.map((x) => x.decided)).toEqual(["kept", "excluded"]);
    expect(after.files[1]!.excluded!.reason).toMatch(/^Einordnung der KI übernommen: Beschreibung, steuert den Bau nicht\. Begründung der KI: Beschreibt/);
    expect(after.undecided).toEqual([]);
    expect(() => changedSplit(s, { takeSort: true }, after, at)).toThrow(/keine Einordnung/);
    // The user decides otherwise, file by file; that stays.
    s = changedSplit(s, readSplitChange({ keep: { path: "README.md", on: true } }) as never, after, at);
    expect(ok(s).files.map((x) => x.decided)).toEqual(["kept", "kept"]);
    s = changedSplit(s, { keep: { path: "README.md", on: false } }, ok(s), at);
    expect(ok(s).undecided).toEqual(["README.md"]);
    expect(() => changedSplit(s, { keep: { path: "docs/x.md", on: true } }, ok(s), at)).toThrow(/Wurzelordner/);
  });

  it("does not take over a classification of a file that changed since", () => {
    const s: StoredSplit = { ...base(), sort: sort([{ file: "SPEC.md", role: "spezifikation", steers: true, reason: "x" }, { file: "README.md", role: "beschreibung", steers: false, reason: "y" }], { "SPEC.md": "alt", "README.md": "r1" }) };
    const v = ok(s);
    expect(v.files[0]!.sorted!.stale).toBe(true);
    const taken = ok(changedSplit(s, { takeSort: true }, v, at));
    expect(taken.files.map((x) => x.decided)).toEqual([null, "excluded"]);
  });

  it("refuses a damaged classification whole", () => {
    expect(() => readSplit({ ...emptySplit(), sort: { at, files: {}, sent: {}, items: [{ file: "A.md", role: "wichtig", steers: true, reason: "" }], unseen: [] } })).toThrow(/Einordnung/);
    expect(() => readSplit({ ...emptySplit(), kept: { "A.md": true } })).toThrow(/Entscheidungen/);
  });
});

describe("a model's classification (decision 83)", () => {
  const sent = ["AGENTS.md", "NOTES.md"];
  const entry = (over: object = {}) => ({ datei: "AGENTS.md", rolle: "anweisung", steuert: true, grund: "Regeln für Agenten.", ...over });

  it("refuses a classification whose omissions are malformed", () => {
    expect(() => readSortAnswer({ dateien: [entry()], nicht_gesehen: "x" }, ["AGENTS.md"])).toThrow();
  });

  it("takes every file sent exactly once, with role, yes or no and a reason, or refuses the answer whole", () => {
    const read = readSortAnswer({ dateien: [entry(), entry({ datei: "NOTES.md", rolle: "protokoll", steuert: false, grund: "Verlauf." })], nicht_gesehen: [] }, sent);
    expect(read.items.map((i) => [i.file, i.role, i.steers])).toEqual([["AGENTS.md", "anweisung", true], ["NOTES.md", "protokoll", false]]);
    expect(() => readSortAnswer({ dateien: [entry()] }, sent)).toThrow(/es fehlt: NOTES\.md/);
    expect(() => readSortAnswer({ dateien: [entry(), entry()] }, sent)).toThrow(/mehr als einmal/);
    expect(() => readSortAnswer({ dateien: [entry({ datei: "X.md" })] }, sent)).toThrow(/nicht gesendet/);
    expect(() => readSortAnswer({ dateien: [entry({ rolle: "wichtig" })] }, sent)).toThrow(/Rollen/);
    expect(() => readSortAnswer({ dateien: [entry({ steuert: "ja" })] }, sent)).toThrow(/ja oder nein/);
    expect(() => readSortAnswer({ dateien: [entry({ grund: "" })] }, sent)).toThrow(/begründet/);
    expect(() => readSortAnswer({}, sent)).toThrow(/dateien/);
  });

  it("sends a long file only to a fixed size, cut at a line and said so, and names a known name as a hint", () => {
    const long = "Zeile mit Text\n".repeat(1000);
    const cut = sortExcerpt({ path: "PROJEKT.md", text: long });
    expect(cut.sentLines).toBeLessThan(cut.lines);
    expect(cut.text.length).toBeLessThanOrEqual(SORT_FILE_BYTES);
    expect(cut.known).toBe(false);
    const { prompt, sent: s } = sortPrompt({ state: "abc", files: [{ path: "PROJEKT.md", text: long }, { path: "AGENTS.md", text: "kurz\n" }] });
    expect(prompt).toContain(`gesendet sind die Zeilen 1 bis ${cut.sentLines}, der Rest fehlt`);
    expect(prompt).toContain("=== AGENTS.md ===\n(1 Zeile; ein Name, den Vorgaben oder Agenten-Werkzeuge oft tragen)");
    expect(prompt).toContain("Der Dateiname ist ein Hinweis, keine Entscheidung.");
    expect(s.map((x) => x.known)).toEqual([false, true]);
  });
});
