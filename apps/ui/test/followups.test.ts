import { describe, expect, it } from "vitest";
import { anchorKey } from "../../../packages/core/src/followups.js";
import type { FileView, FollowUpAnchor, FollowUpView } from "../src/app/api.js";
import { anchorKeyOf, askLines, commentAnchors, commentThreads, itemsAt } from "../src/app/followups.js";
import { placeSays, type PlaceCheck } from "../src/app/places.js";

/**
 * Follow-up questions to a comment or a finding (decision 91), as the app arranges them: where one
 * can ask, which answers stand where, and what the question before the call says.
 */

const anchors: FollowUpAnchor[] = [
  { kind: "kommentar", path: "a/b.py", part: "ganz", index: null },
  { kind: "kommentar", path: "a/b.py", part: "abschnitt", index: 2 },
  { kind: "kommentar", path: "a/b.py", part: "hinweis", index: 0 },
  { kind: "befund", finding: "f7" },
];

const section = (index: number, first: number, last: number, level: 1 | 2, title: string) => ({ index, first, last, level, look: false, title, text: "t" });
const view = (stale = false): FileView => ({
  entry: { path: "a/b.py", lines: 20, bytes: 200, kind: "code", language: "python", inScope: true, sha256: "s" },
  token: "preview", text: "x", uses: [], usedBy: [], effects: [], claims: [], estimate: {} as FileView["estimate"], fit: {} as FileView["fit"], component: null,
  explanation: {
    stale, reason: stale ? "datei" : null, run: {} as never, unseen: [], moved: 0, dropped: 0, open: [],
    info: { hinsehen: [{ zeile: 4, worauf: "offen" }, { worauf: "ohne Zeile" }] },
    sections: [section(0, 10, 20, 1, "Später"), section(1, 1, 9, 1, "Anfang"), section(2, 1, 3, 2, "Kopf")],
  },
});
const item = (id: string, anchor: FollowUpAnchor, at: string, earlier = false): FollowUpView => ({
  id, key: anchorKeyOf(anchor), anchor, question: `Frage ${id}`, at, answer: { text: "a", places: [], unseen: [] }, files: {}, stale: [], earlier,
} as FollowUpView);

describe("the place a question is asked at", () => {
  it("has the same key in the app as in the core", () => {
    for (const a of anchors) expect(anchorKeyOf(a)).toBe(anchorKey(a));
  });

  it("is offered at a current comment as a whole, at each section in file order and at each hint", () => {
    const options = commentAnchors(view());
    expect(options.map((o) => o.label)).toEqual([
      "Kommentar als Ganzes", "Abschnitt Zeile 1–9: Anfang", "Abschnitt Zeile 1–3: Kopf", "Abschnitt Zeile 10–20: Später", "Hinweis zu Zeile 4", "Hinweis 2",
    ]);
    // A section is asked at by its place in the stored comment, not by its place on screen.
    expect(options[1]!.anchor).toEqual({ kind: "kommentar", path: "a/b.py", part: "abschnitt", index: 1 });
    expect(options[5]!.key).toBe("kommentar|a/b.py|hinweis|1");
  });

  it("is not offered at a stale comment or where there is none", () => {
    expect(commentAnchors(view(true))).toEqual([]);
    expect(commentAnchors({ ...view(), explanation: null })).toEqual([]);
  });
});

describe("the answers at a place", () => {
  it("stand oldest first, and only those asked there", () => {
    const items = [item("r2", anchors[3]!, "2026-12-07T11:00:00Z"), item("r1", anchors[3]!, "2026-12-07T10:00:00Z"), item("r3", anchors[0]!, "2026-12-07T09:00:00Z")];
    expect(itemsAt(items, "befund|f7").map((x) => x.id)).toEqual(["r1", "r2"]);
  });

  it("of a file stand by the place offered now; those at an earlier comment or a place gone come last, together", () => {
    const options = commentAnchors(view());
    const items = [
      item("r1", anchors[2]!, "2026-12-07T10:00:00Z"),
      item("r2", anchors[0]!, "2026-12-07T11:00:00Z"),
      item("r3", anchors[0]!, "2026-12-06T10:00:00Z", true),
      item("r4", { kind: "kommentar", path: "a/b.py", part: "abschnitt", index: 9 }, "2026-12-07T12:00:00Z"),
    ];
    const threads = commentThreads(items, options);
    expect(threads.map((g) => [g.label, g.items.map((x) => x.id)])).toEqual([
      ["Kommentar als Ganzes", ["r2"]], ["Hinweis zu Zeile 4", ["r1"]], ["Gestellt zu einem früheren Kommentar dieser Datei.", ["r3", "r4"]],
    ]);
    expect(commentThreads([], options)).toEqual([]);
  });
});

describe("the question before the call", () => {
  const ask = { token: "preview", key: "befund|f7", subject: ["Prüfpunkt DF2: q", "Befund B1: t"], files: [{ path: "a/b.py", lines: 20 }, { path: "c.py", lines: 3 }], history: 2, omitted: 1, estimate: {} as never, fit: {} as never };

  it("names what is asked about, the question, the files that go along, the earlier questions, and that notes stay", () => {
    const lines = askLines(ask, "Warum?", "Claude");
    expect(lines).toEqual([
      "Gefragt wird zu dieser Aussage einer KI:", "  Prüfpunkt DF2: q", "  Befund B1: t", "Deine Frage: „Warum?“",
      "An Claude gehen dazu, ungekürzt mit Zeilennummern: a/b.py (20), c.py (3).",
      "2 frühere Rückfragen an dieser Stelle gehen mit ihrer Antwort mit; 1 ältere nicht.",
      "Deine Notizen gehen nicht mit. Die Antwort ist eine Aussage einer KI; ihre Fundstellen werden geprüft.",
    ]);
  });

  it("says so when no file and no earlier question goes along", () => {
    const lines = askLines({ ...ask, files: [], history: 0, omitted: 0 }, "Warum?", "Claude");
    expect(lines).toContain("An Claude geht keine Datei mit, nur die Aussage und deine Frage.");
    expect(lines).toContain("Frühere Rückfragen an dieser Stelle gibt es nicht.");
  });
});

describe("a cited place of an answer", () => {
  const place = (over: Partial<PlaceCheck>): PlaceCheck => ({ status: "quote_not_found", lines: [12, 12], quote: "x = 1", ...over });

  it("says what happened and that it does not carry the answer, without a word about a verdict", () => {
    expect(placeSays(place({ status: "ok" }), "followup")).toBeNull();
    expect(placeSays(place({}), "followup")!.todo).toBe("Diese Fundstelle trägt die Antwort nicht. ainalyxr bessert sie nicht aus.");
    expect(placeSays(place({ status: "quote_within_5_lines", found: [14, 14] }), "followup")!.todo).toBe("Sieh Zeile 14 selbst an. ainalyxr verschiebt die Fundstelle nicht.");
  });
});
