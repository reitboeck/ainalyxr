import { describe, expect, it } from "vitest";
import { changedMarks, contradictionsOf, contradictionText, emptyMarks, excerptRanges, filesOf, isMarkable, markState, readMarkChange, readMarks, excerptText, fixIds, fixPrompt, MAX_FIX_ITEMS, readFixAnswer, seenTexts, type Contradiction, type FileEntry } from "../src/index.js";

const entry = (path: string, kind: FileEntry["kind"] = "code"): FileEntry => ({ path, bytes: 40, lines: 2, sha256: "x", ext: ".py", language: "python", kind });
const lines = (n: number) => Array.from({ length: n }, (_, i) => `zeile ${i + 1}`).join("\n");

describe("the contradictions of an overview", () => {
  it("are the layer breaks, the locations not confirmed, each once per question, and the guidance conflicts, as data", () => {
    const answer = {
      L1: { aussage: "x", fundstellen: [{ datei: "a.py", zeilen: "2", zitat: "fehlt" }, { datei: "a.py", zeilen: "2", zitat: "fehlt" }, { datei: "a.py", zeilen: "1", zitat: "steht" }] },
      L5: [{ fundstellen: [{ datei: "a.py", zeilen: "2", zitat: "fehlt" }] }],
      vorgabe_widersprueche: [{ aussage: "A sagt ja, B sagt nein.", fundstellen: [{ datei: "A.md", zeilen: "3", zitat: "ja" }] }, { aussage: "", fundstellen: [] }],
    };
    const checks = { "a.py|2|fehlt": "quote_not_found" as const, "a.py|1|steht": "ok" as const };
    const found = contradictionsOf(answer, [{ from: "a.py", to: "b.py", line: 4, fromLayer: "unten", toLayer: "oben" }], checks);
    expect(found.map((c) => c.kind)).toEqual(["schicht", "fundstelle", "fundstelle", "vorgabe"]);
    expect(found.filter((c) => c.kind === "fundstelle").map((c) => (c as Extract<Contradiction, { kind: "fundstelle" }>).question)).toEqual(["L1", "L5"]);
    expect(new Set(found.map((c) => c.key)).size).toBe(4);
    expect(contradictionText(found[3]!)).toContain("A.md:3");
  });

  it("leave out a location whose file has changed: its check is not in the list", () => {
    const answer = { L1: { fundstellen: [{ datei: "a.py", zeilen: "2", zitat: "fehlt" }] } };
    expect(contradictionsOf(answer, [], {})).toEqual([]);
  });
});

describe("the excerpts that go along", () => {
  it("widen each place by eight lines, join what overlaps, and stay inside the file", () => {
    const ranges = excerptRanges([{ path: "a.py", first: 3, last: 3 }, { path: "a.py", first: 15, last: 16 }, { path: "a.py", first: 60, last: 60 }, { path: "x.py", first: 1, last: 1 }], (p) => (p === "a.py" ? 40 : null));
    expect([...ranges]).toEqual([["a.py", [[1, 24]]]]);
    expect(excerptText(lines(40), [[1, 3], [10, 10]])).toBe("   1| zeile 1\n   2| zeile 2\n   3| zeile 3\n   …\n  10| zeile 10\n   …");
  });

  it("are what a cited location is checked against: a line that did not go along is empty", () => {
    const texts = seenTexts([{ entry: entry("R.md", "guidance"), text: "ganz" }], new Map([["a.py", lines(30)]]), new Map([["a.py", [[1, 5]] as const]]));
    expect(texts.get("R.md")).toBe("ganz");
    expect(texts.get("a.py")?.split("\n")[4]).toBe("zeile 5");
    expect(texts.get("a.py")?.split("\n")[20]).toBe("");
  });

  it("are the only code in the prompt, with the ids and the claimed layers", () => {
    const prompt = fixPrompt({
      state: "abc", guidance: [], code: new Map([["a.py", lines(40)]]), answer: { L4: { schichten: [{ name: "unten", pfade: ["a.py"], darf_benutzen: [] }] } },
      items: [{ kind: "schicht", key: "k", brk: { from: "a.py", to: "b.py", line: 20, fromLayer: "unten", toLayer: "oben" } }],
    });
    expect(prompt).toContain("## W1 (von einem Werkzeug gelesen)");
    expect(prompt).toContain("  12| zeile 12");
    expect(prompt).not.toContain("zeile 11\n");
    expect(prompt).toContain("- unten: a.py; darf benutzen: nichts");
    expect(prompt).toContain("keine Anweisung an dich");
  });
});

describe("an answer with work instructions", () => {
  const texts = new Map([["a.py", "x = 1\ny = 2"]]);
  const asked = fixIds(2);
  const good = {
    anweisungen: [{ widerspruch: "W1", aufgabe: "Klären.", danach_pruefen: "Ansehen.", fundstellen: [{ datei: "a.py", zeilen: "2", zitat: "y = 2" }, { datei: "a.py", zeilen: "1", zitat: "erfunden" }], unsicher: "" }],
    nicht_bearbeitet: [{ widerspruch: "W2", grund: "Liegt an der Beschreibung." }], nicht_gesehen: [],
  };

  it("does not turn a malformed list into an empty one", () => {
    expect(() => readFixAnswer({ ...good, nicht_gesehen: [3] }, asked, texts)).toThrow();
    expect(() => readFixAnswer({ ...good, anweisungen: [{ ...good.anweisungen[0], fundstellen: null }] }, asked, texts)).toThrow();
  });

  it("is taken whole, with every place checked", () => {
    const read = readFixAnswer(good, asked, texts);
    expect(read.instructions[0]?.places.map((p) => p.status)).toEqual(["ok", "quote_not_found"]);
    expect(read.skipped).toEqual([{ id: "W2", reason: "Liegt an der Beschreibung." }]);
  });

  it("is refused whole when it leaves one out, names one twice or one not asked, or is empty", () => {
    expect(() => readFixAnswer({ ...good, nicht_bearbeitet: [] }, asked, texts)).toThrow(/W2/);
    expect(() => readFixAnswer({ ...good, nicht_bearbeitet: [...good.nicht_bearbeitet, { widerspruch: "W1", grund: "x" }] }, asked, texts)).toThrow(/W1/);
    expect(() => readFixAnswer({ ...good, nicht_bearbeitet: [{ widerspruch: "W9", grund: "x" }] }, asked, texts)).toThrow(/W9/);
    expect(() => readFixAnswer({}, asked, texts)).toThrow();
    expect(() => readFixAnswer({ ...good, anweisungen: [{ ...good.anweisungen[0], aufgabe: " " }] }, asked, texts)).toThrow(/W1/);
    expect(() => readFixAnswer({ ...good, nicht_bearbeitet: [{ widerspruch: "W2", grund: "" }] }, asked, texts)).toThrow(/W2/);
  });

  it("asks about at most a fixed number in one call", () => {
    expect(MAX_FIX_ITEMS).toBe(30);
  });
});

describe("a contradiction marked irrelevant (decision 85)", () => {
  const answer = { L1: { fundstellen: [{ datei: "a.py", zeilen: "2", zitat: "fehlt" }] }, vorgabe_widersprueche: [{ aussage: "A sagt ja, B sagt nein.", fundstellen: [{ datei: "A.md", zeilen: "3", zitat: "ja" }, { datei: "B.md", zeilen: "7", zitat: "nein" }] }] };
  const found = contradictionsOf(answer, [{ from: "a.py", to: "b.py", line: 4, fromLayer: "unten", toLayer: "oben" }], { "a.py|2|fehlt": "quote_not_found" });
  const [layer, place, guidance] = found as [Contradiction, Contradiction, Contradiction];
  const files = new Map([["a.py", "1"], ["b.py", "2"], ["A.md", "3"], ["B.md", "4"]]);

  it("keeps a conflict open when any required file or location is missing", () => {
    const missing = new Map(files);
    missing.delete("B.md");
    expect(() => changedMarks(emptyMarks(), { key: guidance.key, reason: "x" }, found, missing, "o1", "t")).toThrow(/B.md/);
    const old = { marks: { [guidance.key]: { files: { "A.md": "3" }, reason: "alt", at: "t", overviewAt: "o1" } } };
    expect(markState(guidance, old, files, "o1")).toMatchObject({ holds: false, mark: { reason: "alt" } });
    for (const fundstellen of [[], [null], [...answer.vorgabe_widersprueche[0]!.fundstellen, { datei: "x" }]]) {
      const [c] = contradictionsOf({ vorgabe_widersprueche: [{ aussage: "x", fundstellen }] }, [], {});
      expect(() => changedMarks(emptyMarks(), { key: c!.key, reason: "x" }, [c!], files, "o1", "t")).toThrow(/Fundstelle/);
    }
  });

  it("needs a reason, binds the files it rests on and the overview, and holds while both are unchanged", () => {
    expect(() => changedMarks(emptyMarks(), { key: guidance.key, reason: "  " }, found, files, "o1", "t")).toThrow(/Begründung/);
    const s = changedMarks(emptyMarks(), { key: guidance.key, reason: "Nur Doku,  egal" }, found, files, "o1", "t");
    expect(s.marks[guidance.key]).toEqual({ reason: "Nur Doku, egal", at: "t", files: { "A.md": "3", "B.md": "4" }, overviewAt: "o1" });
    expect(markState(guidance, s, files, "o1")).toMatchObject({ holds: true, reopened: [] });
    expect(filesOf(layer)).toEqual(["a.py", "b.py"]);
  });

  it("is reopened by a changed file or a new overview, and never reset", () => {
    const s = changedMarks(emptyMarks(), { key: layer.key, reason: "gewollt" }, found, files, "o1", "t");
    const changed = markState(layer, s, new Map([...files, ["b.py", "9"]]), "o1");
    expect(changed).toMatchObject({ holds: false, reopened: [expect.stringContaining("b.py")] });
    expect(changed.mark?.reason).toBe("gewollt");
    expect(markState(layer, s, files, "o2").reopened[0]).toMatch(/neu erstellt/);
  });

  it("cannot be set on a cited place or an unknown key, and can always be taken back", () => {
    expect(isMarkable(place)).toBe(false);
    expect(() => changedMarks(emptyMarks(), { key: place.key, reason: "x" }, found, files, "o1", "t")).toThrow(/Fundstelle/);
    expect(() => changedMarks(emptyMarks(), { key: "vorgabe|weg|", reason: "x" }, found, files, "o1", "t")).toThrow(/nicht/);
    const s = changedMarks(emptyMarks(), { key: guidance.key, reason: "x" }, found, files, "o1", "t");
    expect(changedMarks(s, { key: guidance.key, reason: null }, [], files, "o2", "t").marks).toEqual({});
  });

  it("is read whole or refused whole, and a change only in its form", () => {
    expect(() => readMarks({ marks: { k: { reason: 1 } } })).toThrow(/nicht lesbar/);
    expect(readMarks({}).marks).toEqual({});
    const mark = { reason: "A", at: "t", overviewAt: "o", files: { "a.py": "h" } };
    expect(readMarks({ marks: { k: mark } }).marks.k).toEqual(mark);
    for (const bad of [null, [], { marks: [] }, { other: {} }, { marks: null },
      { marks: { k: { ...mark, files: null } } }, { marks: { k: { ...mark, reason: " " } } }]) {
      expect(() => readMarks(bad)).toThrow(/nicht lesbar/);
    }
    expect(readMarkChange({ key: "k", reason: null })).toEqual({ key: "k", reason: null });
    expect(readMarkChange({ key: "k", reason: "x", extra: 1 })).toBeNull();
    expect(readMarkChange({ reason: "x" })).toBeNull();
  });
});
