import { describe, expect, it } from "vitest";
import type { StatementView, Summary } from "../src/app/api.js";
import { offers, SINCE_SHOWN, sinceHead, sinceOf, staleNow, stillLacking } from "../src/app/status.js";

// The page "where you stand", shown first when a project is opened again (decision 81).

const pt = (id: string, verdict: string, must: boolean, stale: string[] = []) => ({ id, group: id.slice(0, 2), question: `Frage ${id}?`, verdict, must, unremarkable: false, stale });
const rv = (points: ReturnType<typeof pt>[], holds = false, decision: object | null = null) => ({
  view: { points, rule: { holds, blocking: points.filter((p) => p.must && !["erfuellt", "risiko", "na"].includes(p.verdict)).map((p) => p.id) }, decision },
  error: null, ask: null,
}) as unknown as NonNullable<Summary["review"]>;
const st = (id: string, extra: Partial<StatementView> = {}): StatementView => ({
  id, file: "README.md", lines: [1, 1], proposedLines: [1, 1], placeChanged: false, quote: id, section: "", by: "ki", inStandard: true, proposedKind: "verhalten", kind: "verhalten", kindReason: "", proposedQuestion: "", question: "?", questionChanged: false,
  tragend: false, struck: null, must: false, status: "ok", found: true, nowAt: null, sameIn: [], fileChanged: false, ...extra,
});
const split = (statements: StatementView[], blockers: string[] = [], current = false) =>
  ({ view: { statements, blockers, current, accepted: null }, error: null }) as unknown as NonNullable<Summary["split"]>;
const base = (over: Partial<Summary> = {}) => ({
  overview: { present: true, stale: 0, uncovered: 0 } as Summary["overview"], classification: { fixed: { at: "x" }, reopened: [] } as unknown as Summary["classification"],
  review: null, ...over,
}) as Pick<Summary, "overview" | "classification" | "review"> & Partial<Pick<Summary, "split">>;

describe("what changed since the last opening", () => {
  it("says nothing for an older service, says when nothing was kept, and never takes that for “nothing changed”", () => {
    expect(sinceOf(undefined)).toBeNull();
    const unknown = sinceOf({ before: null, known: false, changed: [], added: [], removed: [] })!;
    expect(unknown).toEqual({ unknown: true, before: null, groups: [] });
    expect(sinceHead(unknown)).toMatch(/kein lesbarer Vergleichsstand/);
    const none = sinceOf({ before: "2026-12-05T10:00:00.000Z", known: true, changed: [], added: [], removed: [] })!;
    expect(sinceHead(none)).toMatch(/hat sich keine Datei geändert\.$/);
  });

  it("names changed, new and no longer read files, at most a few of each, and counts the rest", () => {
    const many = Array.from({ length: SINCE_SHOWN + 3 }, (_, i) => `f${i}.py`);
    const since = sinceOf({ before: "2026-12-05T10:00:00.000Z", known: true, changed: many, added: [], removed: ["alt.py"] })!;
    expect(since.groups.map((g) => [g.kind, g.paths.length, g.more])).toEqual([["changed", SINCE_SHOWN, 3], ["removed", 1, 0]]);
    expect(sinceHead(since)).toMatch(/^Änderungen seit dem gespeicherten Stand vom .+/);
  });
});

describe("what is stale", () => {
  it("lists what rests on changed files, each with the page it is dealt with on", () => {
    const s = base({
      overview: { present: true, stale: 2, uncovered: 0 } as Summary["overview"],
      review: rv([pt("GD3", "erfuellt", true, ["a.py"]), pt("SE1", "offen", true)], false, { v: "darf", at: "2026-12-05T10:00:00.000Z", state: "s", stale: ["a.py"] }),
    });
    const lines = staleNow(s);
    expect(lines.map((l) => l.text)).toEqual(["Der Projektüberblick: 2 Dateien haben sich seither geändert.", "Geänderte Urteilsgrundlage bei Projektanforderung (GD3).", "Deine Entscheidung gilt für einen Stand, der nicht mehr der heutige ist."]);
    expect(lines.map((l) => l.go)).toEqual([{ kind: "step", key: "overview" }, { kind: "step", key: "review" }, { kind: "step", key: "close" }]);
    expect(staleNow(base())).toEqual([]);
  });

  it("links stale plans and unverified comments to the plan and the files", () => {
    const plan = { validity: "veraltet" } as NonNullable<Summary["plan"]>;
    const files = [{ path: "a.py", explained: "unbelegt" }] as Summary["files"];
    expect(staleNow(base({ plan, files })).map((line) => line.go)).toEqual([
      { kind: "step", key: "triage" }, { kind: "step", key: "read" },
    ]);
  });

  it("names a classification open again and an accepted split whose files changed", () => {
    const s = base({ classification: { fixed: null, reopened: ["SE1", "DF2"] } as unknown as Summary["classification"],
      split: { view: { statements: [], blockers: [], current: false, accepted: { at: "x", ids: [], need: "normal", stale: ["README.md"] } }, error: null } as unknown as Summary["split"] });
    expect(staleNow(s).map((l) => [l.text, l.go])).toEqual([
      ["Der Prüfplan ist wieder offen: Worauf SE1, DF2 beruhte, hat sich geändert.", { kind: "step", key: "classify" }],
      ["Die angenommene Zerlegung der Vorgabe; seither geändert: README.md.", { kind: "point", id: "GD0" }],
    ]);
  });
});

describe("what the release rule still lacks", () => {
  it("links settings to their outstanding questions, with readable frame labels", () => {
    const review = rv([]);
    review.view!.rule.blocking.push("environment", "S5");
    expect(stillLacking(base({ review }))).toMatchObject([
      { go: { kind: "setting", id: "environment" }, label: "Zielumgebung klären oder bestätigen" },
      { go: { kind: "setting", id: "S5" }, label: "Dauerhafte Speicherung klären oder bestätigen" },
    ]);
  });

  it("is not listed before the classification is laid down: the bar leads until then", () => {
    expect(stillLacking(base())).toBeNull();
  });

  it("lists open mandatory points first, with what each lacks, then judged points that stop the rule; informing points are not lacking", () => {
    const s = base({ review: rv([pt("UB1", "offen", false), pt("SE1", "nicht", true), pt("TE3", "offen", true), pt("DF1", "erfuellt", true, ["b.py"])]) });
    const lines = stillLacking(s)!;
    expect(lines.map((l) => [l.id, l.text])).toEqual([
      // In the order the bar goes through them: by the page's groups.
      ["DF1", "Die Grundlage deines Urteils hat sich geändert."],
      ["TE3", "noch ohne Urteil"],
      ["SE1", "nicht erfüllt: hält die Regel auf, bis du anders urteilst oder sein Restrisiko annimmst."],
    ]);
    expect(lines[1]!.go).toEqual({ kind: "point", id: "TE3" });
    expect(lines.every((l) => l.must)).toBe(true);
  });

  it("says for GD0 what the guidance lacks: splitting, clarifying, accepting", () => {
    const gd0 = (sp?: Summary["split"]) => stillLacking(base({ review: rv([pt("GD0", "offen", true)]), ...(sp ? { split: sp } : {}) }))![0]!.text;
    expect(gd0(split([]))).toBe("Die Vorgabe ist noch nicht in Aussagen zerlegt.");
    // Files not yet classified come first (decision 83).
    expect(gd0({ view: { statements: [], blockers: ["x"], current: false, accepted: null, undecided: ["A.md", "B.md"] }, error: null } as unknown as Summary["split"])).toBe("2 Markdown-Dateien im Wurzelordner sind noch nicht eingeordnet: Steuern sie den Bau oder nicht?");
    // Statements without AI or outside the standard do not count as split.
    expect(gd0(split([st("GD1", { by: "ohne-ki" }), st("GD2", { inStandard: false })]))).toBe("Die Vorgabe ist noch nicht in Aussagen zerlegt.");
    expect(gd0(split([st("GD1", { found: false, nowAt: 6 }), st("GD2", { found: false }), st("GD3")], ["x", "y"]))).toBe("2 Aussagen sind zu klären, dann lässt sich die Zerlegung annehmen.");
    expect(gd0(split([st("GD1")], ["noch keine Verhaltensaussage als tragend gekennzeichnet"]))).toBe("Annehmen geht noch nicht: Ein Punkt ist offen.");
    expect(gd0(split([st("GD1")]))).toBe("Die Zerlegung lässt sich annehmen.");
    // Accepted for today: GD0 is a point like the others.
    expect(gd0(split([st("GD1")], [], true))).toBe("noch ohne Urteil");
  });

  it("leaves the decision to the user once the rule holds, and lists nothing once it is decided", () => {
    const holds = stillLacking(base({ review: rv([pt("GD0", "risiko", true)], true) }))!;
    expect(holds.map((l) => [l.text, l.go])).toEqual([["Die Freigaberegel ist erfüllt. Ob der Code in die Zielumgebung darf, entscheidest du.", { kind: "step", key: "close" }]]);
    expect(stillLacking(base({ review: rv([pt("GD0", "risiko", true)], true, { v: "darf", at: "x", state: "s", stale: [] }) }))).toEqual([]);
  });
});

describe("what is on offer", () => {
  it("offers open informing points and files worth a look, without making them a duty", () => {
    const s = base({ review: rv([pt("UB1", "offen", false), pt("UB2", "offen", false), pt("TE3", "offen", true)]) });
    expect(offers(s, 3).map((l) => [l.text, l.go])).toEqual([
      ["2 informierende Punkte sind offen; für die Regel brauchst du sie nicht.", { kind: "step", key: "review" }],
      ["3 Dateien lohnen vielleicht einen genaueren Blick. Das ist keine Aufgabenliste.", { kind: "start" }],
    ]);
    expect(offers(base(), 0)).toEqual([]);
  });
});
