import { describe, expect, it } from "vitest";
import type { Overview, StatementView } from "../src/app/api.js";
import { acceptCount, behaviourIn, conflictsAt, fileState, groupLosing, kindGroups, kindIsMust, kindNeedsReason, outsideCounts, rangeText, sectionStarts, sortTakeable, toClarify, undecidedBlockers } from "../src/app/split.js";
import type { GuidanceFileView } from "../src/app/api.js";

const st = (id: string, file: string, section: string, extra: Partial<StatementView> = {}): StatementView => ({
  id, file, lines: [1, 1], proposedLines: [1, 1], placeChanged: false, quote: id, section, by: "ohne-ki", inStandard: true, proposedKind: "verhalten", kind: "verhalten", kindReason: "", proposedQuestion: "", question: "?", questionChanged: false,
  tragend: false, struck: null, must: false, status: "ok", found: true, nowAt: null, sameIn: [], fileChanged: false, ...extra,
});

describe("the split view", () => {
  it("knows which kinds are mandatory, as the core does", () => {
    expect(kindIsMust("ausschluss", "normal", false)).toBe(true);
    expect(kindIsMust("verhalten", "normal", false)).toBe(false);
    expect(kindIsMust("verhalten", "normal", true)).toBe(true);
    expect(kindIsMust("test", "hoch", false)).toBe(true);
    expect(kindIsMust("sonst", "hoch", true)).toBe(false);
  });

  it("asks for a reason only when a change of kind takes the mandatory away", () => {
    expect(kindNeedsReason({ must: true, tragend: false }, "sonst", "normal")).toBe(true);
    expect(kindNeedsReason({ must: true, tragend: false }, "sicherheit", "normal")).toBe(false);
    expect(kindNeedsReason({ must: false, tragend: false }, "sonst", "normal")).toBe(false);
    // A load-bearing mark only holds for behaviour: changing away from it lowers.
    expect(kindNeedsReason({ must: true, tragend: true }, "test", "normal")).toBe(true);
    expect(kindNeedsReason({ must: true, tragend: true }, "verhalten", "normal")).toBe(false);
  });

  it("counts what would be accepted, without the struck ones and without those outside the standard", () => {
    expect(acceptCount({ statements: [st("GD1", "A", "", { must: true }), st("GD2", "A", "", { struck: { reason: "r", at: "t" }, must: true }), st("GD3", "A", ""), st("GD4", "B", "", { inStandard: false, must: true })] })).toEqual({ n: 2, must: 1 });
    expect(rangeText([3, 3])).toBe("3");
    expect(rangeText([3, 5])).toBe("3–5");
  });
});

describe("a section's behaviour statements (decision 74)", () => {
  it("counts the live ones and how many are load-bearing; struck and other kinds do not count", () => {
    const items = [
      st("GD1", "SPEC.md", "A", { kind: "verhalten", tragend: true }),
      st("GD2", "SPEC.md", "A", { kind: "verhalten" }),
      st("GD3", "SPEC.md", "A", { kind: "verhalten", tragend: true, struck: { reason: "doppelt", at: "" } }),
      st("GD4", "SPEC.md", "A", { kind: "test" }),
    ];
    expect(behaviourIn(items)).toEqual({ total: 2, marked: 1 });
    expect(behaviourIn([])).toEqual({ total: 0, marked: 0 });
  });
});

describe("contradictions of the overview at a statement (decision 74)", () => {
  const overview = (over: Partial<Overview> = {}) => ({
    answer: { vorgabe_widersprueche: [
      { aussage: "SPEC verlangt Protokoll, README verbietet es.", fundstellen: [{ datei: "SPEC.md", zeilen: "10-12", zitat: "x" }, { datei: "README.md", zeilen: "3", zitat: "y" }] },
      { aussage: "Ohne Zeilen.", fundstellen: [{ datei: "SPEC.md", zeilen: "irgendwo" }] },
    ] },
    staleFiles: [], checks: { "README.md|3|y": "quote_elsewhere_in_file" }, notFromParts: null, ...over,
  }) as Pick<Overview, "answer" | "staleFiles" | "checks" | "notFromParts">;

  it("binds by file and overlapping lines, says each place's check and nothing else", () => {
    const hints = conflictsAt({ file: "SPEC.md", lines: [11, 11] }, overview());
    expect(hints).toHaveLength(1);
    expect(hints[0]).toMatchObject({ text: "SPEC verlangt Protokoll, README verbietet es.", stale: false });
    expect(hints[0]!.places.map((p) => p.label)).toEqual(["SPEC.md:10-12", "README.md:3"]);
    expect(hints[0]!.places[0]!.mark).toBeNull();
    expect(hints[0]!.places[1]!.mark).not.toBeNull();
  });

  it("binds to nothing by name alone, outside the lines, or without an overview", () => {
    expect(conflictsAt({ file: "SPEC.md", lines: [1, 9] }, overview())).toEqual([]);
    expect(conflictsAt({ file: "OTHER.md", lines: [10, 12] }, overview())).toEqual([]);
    expect(conflictsAt({ file: "SPEC.md", lines: [11, 11] }, null)).toEqual([]);
  });

  it("says when the file changed since the overview", () => {
    expect(conflictsAt({ file: "SPEC.md", lines: [12, 14] }, overview({ staleFiles: ["SPEC.md"] }))[0]?.stale).toBe(true);
  });
});

// decision 80: bundled by kind, what needs the user at the top, what counts for nothing as one line.
describe("the split bundled by kind", () => {
  const files = [{ path: "B.md" }, { path: "A.md" }] as never;
  const list = [
    st("GD3", "A.md", "s", { kind: "sicherheit", must: true, lines: [9, 9] }),
    st("GD1", "B.md", "x", { kind: "verhalten", lines: [5, 5] }),
    st("GD2", "A.md", "y", { kind: "verhalten", tragend: true, must: true, lines: [2, 2] }),
    st("GD4", "A.md", "y", { kind: "verhalten", struck: { reason: "r", at: "t" }, lines: [3, 3] }),
    st("GD5", "C.md", "", { kind: "sicherheit", inStandard: false }),
    st("GD6", "D.toml", "", { kind: "test", inStandard: false }),
  ];

  it("bundles the statements in the standard by kind, in the order of the kinds, files and lines", () => {
    const groups = kindGroups({ statements: list, files: [...(files as { path: string }[]), { path: "C.md", excluded: { reason: "r", at: "t" } }] as never });
    expect(groups.map((g) => [g.kind, g.items.map((s) => s.id), g.live, g.must, g.tragend, g.struck])).toEqual([
      ["sicherheit", ["GD3"], 1, 1, 0, 0],
      ["verhalten", ["GD1", "GD2", "GD4"], 2, 1, 1, 1],
    ]);
  });

  it("names what counts for nothing per file, and why", () => {
    const view = { statements: list, files: [...(files as { path: string }[]), { path: "C.md" }] as never };
    expect(outsideCounts(view)).toEqual([{ file: "C.md", n: 1, why: "excluded" }, { file: "D.toml", n: 1, why: "notGuidance" }]);
  });

  it("puts a quote that does not stand at its lines up front, with the line where it does, if any", () => {
    const view = { statements: [st("GD1", "A.md", "", { found: false, nowAt: 40 }), st("GD2", "A.md", "", { found: false }), st("GD3", "A.md", "", { found: false, struck: { reason: "r", at: "t" } }), st("GD4", "C.md", "", { found: false, inStandard: false }), st("GD5", "A.md", "")] };
    expect(toClarify(view).map((c) => [c.s.id, c.at])).toEqual([["GD1", 40], ["GD2", null]]);
  });

  it("offers to bind a quote over hard-wrapped lines to the lines it spans, joined with the model's range (decision 83)", () => {
    const view = { statements: [st("GD1", "A.md", "", { found: false, lines: [60, 61], nowAt: 60, nowLines: [60, 63] }), st("GD2", "A.md", "", { found: false, nowAt: 7 })] };
    expect(toClarify(view).map((c) => [c.s.id, c.at, c.span])).toEqual([["GD1", 60, [60, 63]], ["GD2", 7, [7, 7]]]);
  });


  it("counts how many of a group would stop being mandatory, and shows each section heading once", () => {
    const g = [st("GD1", "A.md", "x", { kind: "sicherheit", must: true }), st("GD2", "A.md", "x", { kind: "sicherheit", must: true, struck: { reason: "r", at: "t" } }), st("GD3", "A.md", "y", { kind: "verhalten", must: true, tragend: true })];
    expect(groupLosing(g, "sonst", "normal")).toBe(2);
    expect(groupLosing(g, "ausschluss", "normal")).toBe(0);
    expect(groupLosing(g, "verhalten", "normal")).toBe(1);
    expect([...sectionStarts([st("GD1", "A.md", "x"), st("GD2", "A.md", "x"), st("GD3", "A.md", "y"), st("GD4", "B.md", "y")])]).toEqual(["GD1", "GD3", "GD4"]);
  });
});

describe("which Markdown files steer the build (decision 83)", () => {
  const f = (path: string, extra: Partial<GuidanceFileView> = {}): GuidanceFileView => ({
    path, lines: 10, hash: "h", excluded: null, splitAt: null, changedSinceSplit: false, statements: 0, uncovered: [], uncoveredLines: 0, known: false, decided: null, sorted: null, ...extra,
  });
  const sorted = (steers: boolean, stale = false) => ({ role: steers ? "anweisung" as const : "protokoll" as const, steers, reason: "r", stale, cut: null });

  it("says where each file stands, and reads an older service's file as before: in unless taken out", () => {
    expect([fileState(f("A.md", { decided: "kept" })), fileState(f("B.md", { decided: "excluded", excluded: { reason: "r", at: "t" } })), fileState(f("C.md"))]).toEqual(["kept", "excluded", "open"]);
    const older = { path: "D.md", lines: 1, hash: "h", excluded: null, splitAt: null, changedSinceSplit: false, statements: 0, uncovered: [], uncoveredLines: 0 } as GuidanceFileView;
    expect(fileState(older)).toBe("kept");
    expect(fileState({ ...older, excluded: { reason: "r", at: "t" } })).toBe("excluded");
  });

  it("takes over only open files whose classification is there and not stale", () => {
    const files = [f("A.md", { sorted: sorted(true) }), f("B.md", { sorted: sorted(false, true) }), f("C.md", { decided: "kept", sorted: sorted(false) }), f("D.md")];
    expect(sortTakeable({ files }).map((x) => x.path)).toEqual(["A.md"]);
  });

  it("counts the blockers of open files once, and leaves the others", () => {
    const view = { blockers: ["A.md ist noch nicht eingeordnet: Steuert die Datei den Bau?", "B.md ist noch nicht zerlegt", "GD1: x"], undecided: ["A.md"] };
    expect(undecidedBlockers(view)).toEqual(["A.md ist noch nicht eingeordnet: Steuert die Datei den Bau?"]);
    expect(undecidedBlockers({ blockers: view.blockers })).toEqual([]);
  });

  it("names statements of a file not yet decided as counting only once it is kept", () => {
    const view = { statements: [st("GD1", "A.md", "", { inStandard: false })], files: [f("A.md")] };
    expect(outsideCounts(view)).toEqual([{ file: "A.md", n: 1, why: "undecided" }]);
  });
});
