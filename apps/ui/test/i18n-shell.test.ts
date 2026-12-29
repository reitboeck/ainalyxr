import { afterEach, describe, expect, it } from "vitest";
import type { LayerCheck, Summary } from "../src/app/api.js";
import { overviewNotes } from "../src/app/gaps.js";
import { setLanguage, T } from "../src/app/i18n/index.js";
import { layerNotes } from "../src/app/layers.js";
import { endText, outlineOf, steps } from "../src/app/layout.js";
import { depthProposals, nextStep, onward, type NextInput } from "../src/app/next.js";

// The shell, the start page, the overview, the viewer and the layer comparison in English. The
// German wording is asserted by the tests of each module; here only that the language switches
// and that values the code compares stay as stored.

const input = (threat: Summary["threat"] = "ki-fehler"): NextInput => ({
  summary: { threat, plan: null, overview: { present: false, stale: 0, fit: "fits" } as Summary["overview"], classification: null,
    frame: { choice: { kind: "unknown" } } as Summary["frame"], review: null },
  proposals: { list: [], outOfScope: [], unknown: [] }, file: null, tab: "start", running: [],
});

describe("the shell in English", () => {
  afterEach(() => setLanguage("de"));

  it("says the next step in English and keeps the step a value", () => {
    setLanguage("en");
    const n = nextStep(input());
    expect(n.step).toBe("Sichtung");
    expect(T().shell.steps[n.step]).toBe("Review scope");
    expect(n.primary?.label).toBe("Request a proposed split …");
    expect(onward(n.step)).toEqual({ label: "View review scope", key: "triage" });
    expect(nextStep(input(null)).text).toMatch(/^Before the first question goes to an AI.*Missing: the threat assumption\./);
  });

  it("names the steps above and how a call ended", () => {
    setLanguage("en");
    const list = steps({ totals: { files: 12, scoped: 9 } as Summary["totals"], plan: null, overview: { present: false, stale: 0 } as Summary["overview"],
      classification: null, threat: "feindliche-quelle", frame: { choice: { kind: "unknown" }, label: "not known yet" } as Summary["frame"], review: null });
    expect(list.map((s) => s.label)).toEqual(["Files read", "Use and risks", "Review scope", "Project overview", "Review plan", "Checks", "Decision"]);
    expect(list[1]?.note).toBe("Target environment: not known yet. Threat assumption: hostile source.");
    expect(endText({ status: "cancelled", sent: false, startedAt: "2026-12-04T10:05:00" })).toBe("cancelled before anything was sent · started at 10:05");
  });

  it("gives reasons and outline entries in English", () => {
    setLanguage("en");
    const p = depthProposals([{ path: "a.py", lines: 1, bytes: 1, kind: "code", inScope: true, explained: null, effects: ["Netz"] }], null);
    // The kind of effect is a value of the name list and stays as it is.
    expect(p.list[0]?.reasons).toEqual([{ kind: "fact", text: "Outward effect by the fixed list of names: Netz" }]);
    const br = { from: "a.py", to: "b.py", line: 4, fromLayer: "low", toLayer: "high" };
    expect(outlineOf({ explanation: null }, [br]).map((i) => i.text)).toEqual(["Contradiction: low → high"]);
  });
});

describe("the overview and the layer comparison in English", () => {
  afterEach(() => setLanguage("de"));

  it("says what is missing from an overview", () => {
    setLanguage("en");
    expect(overviewNotes({ uncovered: ["a", "b", "c", "d"], coverage: { unassigned: [], twice: [], unknown: [] }, limits: [] }))
      .toEqual(["Made without these files, although they are in scope: a, b, c and 1 more."]);
  });

  it("labels the comparison and keeps its reach", () => {
    setLanguage("en");
    const c: LayerCheck = { layers: [], breaks: [], crossing: 0, unassigned: [], ambiguous: [], unknownPaths: [], unknownLayers: [], duplicateNames: [], unread: [] };
    const notes = layerNotes(c);
    expect(notes.map((n) => n.label)).toEqual(["Result", "What it means", "What the comparison does not see"]);
    expect(notes[0]?.text).toBe("No import read that leads from one layer into another.");
  });

  it("has the start page and the viewer in English", () => {
    setLanguage("en");
    expect(T().start.read(12, 9, (1234).toLocaleString(T().common.locale))).toBe("Read without AI: 12 files, 9 in scope with 1,234 lines.");
    expect(T().viewer.lines(1)).toBe("1 line");
    expect(T().overview.questions.L8).toBe("What do they communicate with outside?");
  });
});
