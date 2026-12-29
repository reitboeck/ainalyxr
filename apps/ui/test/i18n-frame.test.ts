import { afterEach, describe, expect, it } from "vitest";
import type { Classification, ClassRow, Picture, Summary } from "../src/app/api.js";
import { classLine, confirmLabel, frameGuide, frameLine, GROUPS, headNotes, presetNote, TAGS, THREATS, when } from "../src/app/classification.js";
import { setLanguage, T } from "../src/app/i18n/index.js";
import { addNode, addZone, renameZone, sizes } from "../src/app/picture.js";

// The frame, the picture and the classification in English: the words change, the values the
// service stores and compares do not.

const row = (over: Partial<ClassRow> = {}): ClassRow => ({
  id: "S2", label: "S2", group: "tut", title: "Accepts connections", kind: "yn", options: [], switches: "", pre: false, found: false, preText: null,
  value: false, changed: false, reason: "", evidence: [], look: null, status: "open", needs: null, bulk: true, labels: {}, ...over,
});
const view = (over: Partial<Classification> = {}): Classification => ({
  rows: [row()], points: [], total: 16, confirmed: 4, need: "hoch", hostile: false, fixed: null, wasFixed: null, reopened: [], environment: null,
  read: { state: "abc", overviewAt: "2026-12-04T09:00:00Z", overviewState: "abc", stale: 0, codeFiles: 1, guidanceFiles: [], blind: [], catalogueDir: "/data/kataloge" }, ...over,
});
const frame = { choice: null, label: null, problem: null, options: [], broken: [], environment: null, read: { listening: 0, net: 0, writing: 0, programs: 0 }, proposal: "Fassung 3", catalogueDir: "" };
const summary = (over: Partial<Pick<Summary, "threat" | "frame">> = {}): Pick<Summary, "threat" | "frame"> => ({ threat: null, frame, ...over });

describe("the frame, the picture and the classification in English", () => {
  afterEach(() => setLanguage("de"));

  it("words the frame, and keeps the stored threat values", () => {
    setLanguage("en");
    expect(frameGuide(summary()).head).toBe("Two questions are open. Until both are answered, no question goes to an AI.");
    expect(frameGuide(summary({ threat: "ki-fehler" })).head).toBe("One question is still open: the target environment. Until it is answered, no question goes to an AI.");
    expect(frameLine(summary({ threat: "feindliche-quelle" })).threat).toBe("hostile source");
    expect(THREATS.map((t) => [t.value, t.label])).toEqual([["ki-fehler", "AI errors only"], ["feindliche-quelle", "Hostile source"]]);
    setLanguage("de");
    expect(THREATS[1]!.label).toBe("Feindliche Quelle");
  });

  it("words the classification, and shows the stored need by its label", () => {
    setLanguage("en");
    expect(presetNote(row())).toBe("pre-ticked because nothing was found");
    expect(confirmLabel(row({ status: "confirmed" }))).toBe("confirmed");
    expect(classLine(view())).toBe("Review plan: 4 of 16 confirmed · Protection need high");
    expect(headNotes(view())[0]!.text).toMatch(/^Read: the code in scope \(one file\), the guidance \(no guidance file\) and the overview from 4 December 2026.* for the state “abc”\.$/);
    expect(when("not a date")).toBe("an unknown date");
    expect([TAGS.ai, GROUPS[1]!.title, GROUPS[2]!.hint.startsWith("Three check points")]).toEqual(["AI statement", "What you set", true]);
  });

  it("words the picture, and keeps the ids a file compares", () => {
    setLanguage("en");
    let p: Picture = { zones: [], nodes: [], ways: [] };
    p = addZone(p).picture;
    expect(p.zones).toEqual(["New zone"]);
    expect(renameZone(addZone(p).picture, "New zone 2", "New zone").note).toBe("A zone “New zone” exists already.");
    const n = addNode(p, "New zone");
    expect([n.sel, n.picture.nodes[0]!.name]).toEqual([{ kind: "node", id: "knoten-1" }, "New node"]);
    expect(sizes(n.picture)).toBe("1 zone, 1 node, 0 services, 0 routes");
    expect(T().frame.points(0, 2)).toBe("Makes no point of the fixed catalogue mandatory, brings 2 of its own.");
  });
});
