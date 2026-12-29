import { describe, expect, it } from "vitest";
import type { FileView, Summary } from "../src/app/api.js";
import { badLocations, breakKey, breaksOf, DEFAULT_LAYOUT, endText, explainState, notesShown, outlineOf, readLayout, resized, steps, toggled } from "../src/app/layout.js";

describe("stored layout", () => {
  it("falls back to the default for anything damaged or unknown", () => {
    expect(readLayout(null)).toEqual(DEFAULT_LAYOUT);
    expect(readLayout("kein json")).toEqual(DEFAULT_LAYOUT);
    expect(readLayout('"text"')).toEqual(DEFAULT_LAYOUT);
    expect(readLayout(JSON.stringify({ left: "weg", right: "x", bottom: 7, leftWidth: "breit", rightClosed: "ja" }))).toEqual(DEFAULT_LAYOUT);
    expect(readLayout(JSON.stringify({ right: "follow" })).right).toBe("follow");
  });

  it("keeps a closed side closed and sizes within limits", () => {
    const l = readLayout(JSON.stringify({ left: null, right: "map", bottom: "breaks", leftWidth: 5, rightWidth: 5000, bottomHeight: 150.4, rightClosed: true }));
    expect(l).toEqual({ left: null, right: "map", bottom: "breaks", leftWidth: 180, rightWidth: 900, bottomHeight: 150, rightClosed: true, notes: null, notesWidth: 300 });
  });
});

// decision 51: the reviewer's notes stand in a column of their own beside the file.
describe("the notes column", () => {
  it("follows the file until the user opens or closes it, and keeps that choice", () => {
    expect(notesShown(DEFAULT_LAYOUT, true, true)).toBe(true);
    expect(notesShown(DEFAULT_LAYOUT, true, false)).toBe(false);
    expect(notesShown({ ...DEFAULT_LAYOUT, notes: false }, true, true)).toBe(false);
    expect(notesShown({ ...DEFAULT_LAYOUT, notes: true }, true, false)).toBe(true);
    // Only beside a file: on any other tab there is no column, whatever was chosen.
    expect(notesShown({ ...DEFAULT_LAYOUT, notes: true }, false, true)).toBe(false);
    expect(readLayout(JSON.stringify({ notes: false, notesWidth: 50 }))).toMatchObject({ notes: false, notesWidth: 220 });
    expect(readLayout(JSON.stringify({ notes: "ja" })).notes).toBeNull();
  });

  it("takes room from the middle only while it is shown", () => {
    const room = { width: 1000, height: 600 };
    const all = { ...DEFAULT_LAYOUT, right: "about" as const, rightWidth: 300, leftWidth: 200, notesWidth: 200 };
    expect(resized(all, "left", 5000, room, true).leftWidth).toBe(250);
    expect(resized(all, "left", 5000, room, false).leftWidth).toBe(350);
    expect(resized(all, "notes", 5000, room, true).notesWidth).toBe(250);
    expect(resized(all, "notes", 10, room, true).notesWidth).toBe(220);
  });
});

describe("tool windows", () => {
  it("opens, replaces and closes one window per side", () => {
    const scope = toggled(DEFAULT_LAYOUT, "left", "scope");
    expect(scope.left).toBe("scope");
    expect(toggled(scope, "left", "scope").left).toBeNull();
    expect(toggled(DEFAULT_LAYOUT, "bottom", "jobs").bottom).toBe("jobs");
  });

  it("remembers that the user closed the right side, and forgets it when it is opened", () => {
    const open = toggled(DEFAULT_LAYOUT, "right", "about");
    expect(open).toMatchObject({ right: "about", rightClosed: false });
    const closed = toggled(open, "right", "about");
    expect(closed).toMatchObject({ right: null, rightClosed: true });
    expect(toggled(closed, "right", "map")).toMatchObject({ right: "map", rightClosed: false });
    expect(toggled(closed, "left", "files").rightClosed).toBe(true);
  });

  it("leaves the middle half of the room, whatever is dragged", () => {
    const room = { width: 1000, height: 600 };
    const both = { ...DEFAULT_LAYOUT, right: "about" as const, rightWidth: 300 };
    expect(resized(both, "left", 5000, room).leftWidth).toBe(350);
    expect(resized({ ...both, right: null }, "left", 5000, room).leftWidth).toBe(500);
    expect(resized(both, "left", 10, room).leftWidth).toBe(180);
    expect(resized(both, "right", 10, room).rightWidth).toBe(220);
    expect(resized(both, "bottom", 5000, room).bottomHeight).toBe(420);
    expect(resized(both, "bottom", 0, room).bottomHeight).toBe(100);
    // A room too small for the rule still gives the smallest size, never less.
    expect(resized(both, "left", 400, { width: 200, height: 100 }).leftWidth).toBe(180);
  });
});

type StepInput = Parameters<typeof steps>[0];
const part = (status: string) => ({ status }) as unknown as NonNullable<Summary["plan"]>["parts"][number];
const state = (over: { plan?: unknown; present?: boolean; stale?: number; classification?: unknown; threat?: Summary["threat"]; frame?: object; review?: unknown } = {}): StepInput => ({
  totals: { files: 12, scoped: 9 } as Summary["totals"], plan: (over.plan ?? null) as Summary["plan"],
  overview: { present: over.present ?? false, stale: over.stale ?? 0 } as Summary["overview"],
  classification: (over.classification ?? null) as Summary["classification"],
  threat: over.threat === undefined ? "ki-fehler" : over.threat,
  frame: { choice: { kind: "unknown" }, label: "noch nicht bekannt", ...over.frame } as Summary["frame"],
  review: (over.review ?? null) as Summary["review"],
});
const cls = (over: object = {}) => ({ confirmed: 3, total: 16, fixed: null, wasFixed: null, reopened: [], ...over });
const states = (s: StepInput) => steps(s).map((x) => `${x.key}:${x.state}`).join(" ");

describe("steps of the review", () => {
  it("marks unverified and stale triage without invalidating a current overview", () => {
    for (const validity of ["unbelegt", "veraltet"]) {
      const rows = steps(state({ plan: { parts: [], validity }, present: true }));
      expect(rows[2]?.state).toBe("stale");
      expect(rows[3]?.state).toBe("done");
    }
  });

  it("marks the first open step as the one to do now", () => {
    expect(states(state())).toBe("read:done frame:done triage:now overview:open classify:open review:open close:open");
    expect(states(state({ plan: { parts: [] } }))).toBe("read:done frame:done triage:done overview:now classify:open review:open close:open");
  });

  it("has no step for reading single files: after the overview comes the classification", () => {
    expect(states(state({ plan: { parts: [] }, present: true, classification: cls() }))).toBe("read:done frame:done triage:done overview:done classify:now review:open close:open");
    expect(steps(state({ present: true, classification: cls() }))[4]).toMatchObject({ note: "3 von 16 Antworten bestätigt.", mark: "" });
    expect(steps(state())[4]?.note).toBe("Folgt auf den Projektüberblick.");
  });

  it("shows the classification as done only while it holds, and as open again when its ground changed", () => {
    expect(states(state({ present: true, classification: cls({ fixed: { at: "x" } }) }))).toBe("read:done frame:done triage:skipped overview:done classify:done review:now close:open");
    const again = steps(state({ present: true, classification: cls({ wasFixed: { at: "x" }, reopened: ["S3"] }) }))[4];
    expect(again).toMatchObject({ state: "stale", mark: " (wieder offen)" });
    expect(steps(state({ present: true, classification: cls({ reopened: ["S3"] }) }))[4]?.state).toBe("stale");
    // A stale overview comes first: the classification is not the step to do now.
    expect(states(state({ present: true, stale: 1, classification: cls() }))).toBe("read:done frame:done triage:skipped overview:stale classify:open review:open close:open");
  });

  it("puts the frame before the first question to a model: environment and threat assumption", () => {
    // Either one missing leaves the step open, and it is the one to do now.
    expect(states(state({ threat: null }))).toBe("read:done frame:now triage:open overview:open classify:open review:open close:open");
    expect(states(state({ frame: { choice: null, label: null } }))).toBe("read:done frame:now triage:open overview:open classify:open review:open close:open");
    expect(steps(state({ threat: null }))[1]?.note).toBe("Vor der ersten Frage an eine KI: Zielumgebung und Bedrohungsannahme festlegen.");
    // "Not known yet" is an answer: the step is done and says so.
    expect(steps(state())[1]).toMatchObject({ state: "done", mark: "", note: "Zielumgebung: noch nicht bekannt. Bedrohungsannahme: nur KI-Fehler." });
    expect(steps(state({ threat: "feindliche-quelle", frame: { choice: { kind: "simple", key: "dienst" }, label: "Dienst im Intranet" } }))[1]?.note)
      .toBe("Zielumgebung: Dienst im Intranet. Bedrohungsannahme: feindliche Quelle.");
  });

  it("shows the frame as incomplete when the chosen catalogue is gone, never as done", () => {
    const lost = state({ present: true, frame: { choice: { kind: "catalogue", key: "lager", position: null }, label: null } });
    expect(steps(lost)[1]).toMatchObject({ state: "stale", mark: " (unvollständig)", note: "Der gewählte Katalog der Zielumgebung liegt nicht mehr vor." });
    // A step that is not in order is never the one marked "now"; the next open one is not either.
    expect(states(lost)).toBe("read:done frame:stale triage:skipped overview:done classify:open review:open close:open");
  });

  it("shows the check points done only when every point carries the user's verdict and none is stale, and the closing by its decision", () => {
    const fixed = cls({ fixed: { at: "x" } });
    const point = (verdict: string, stale: string[] = []) => ({ verdict, stale });
    const review = (points: object[], decision: object | null = null) => ({ view: { points, rule: { holds: false }, decision }, error: null, ask: {} });
    const of = (r: unknown) => states(state({ present: true, classification: fixed, review: r })).split(" ").slice(5).join(" ");
    expect(of(review([point("erfuellt"), point("auto")]))).toBe("review:now close:open");
    expect(of(review([point("erfuellt"), point("risiko")]))).toBe("review:done close:now");
    expect(of(review([point("erfuellt", ["a.py"]), point("risiko")]))).toBe("review:stale close:open");
    expect(of(review([point("erfuellt")], { v: "darf", state: "s", stale: [] }))).toBe("review:done close:done");
    const old = steps(state({ present: true, classification: fixed, review: review([point("erfuellt")], { v: "darf", state: "s", stale: ["a.py hat sich geändert"] }) }))[6];
    expect(old).toMatchObject({ state: "stale", mark: " (veraltet)" });
    expect(old?.note).toContain("a.py hat sich geändert");
    expect(of({ view: null, error: "Die gespeicherte Prüfung ist nicht lesbar.", ask: {} })).toBe("review:stale close:open");
  });

  it("says that the triage was left out, not that it was done", () => {
    const list = steps(state({ present: true }));
    expect(list[2]).toMatchObject({ state: "skipped", mark: " (ausgelassen)", note: "Der Projektüberblick wurde ohne Vorschlag zur Aufteilung erstellt." });
  });

  it("shows a stale overview as stale", () => {
    const list = steps(state({ present: true, stale: 3 }));
    expect(list.map((x) => x.state)).toEqual(["done", "done", "skipped", "stale", "open", "open", "open"]);
    expect(list[3]?.mark).toBe(" (veraltet)");
    expect(list[3]?.note).toBe("Veraltet: 3 Dateien haben sich geändert.");
  });

  it("counts described parts while the whole is missing", () => {
    expect(steps(state({ plan: { parts: [part("aktuell"), part("offen"), part("veraltet")] } }))[3]?.note).toBe("1 von 3 Teilen beschrieben.");
  });
});

const br = (line: number) => ({ from: "b/y.py", to: "a/x.py", line, fromLayer: "unten", toLayer: "oben" });

describe("contradictions", () => {
  it("has none without an overview or without layers", () => {
    expect(breaksOf(null)).toEqual([]);
    expect(breaksOf({ layers: null })).toEqual([]);
  });

  it("leaves out the layer breaks the user marked irrelevant, by the key the service gives (decision 85)", () => {
    const layers = { breaks: [br(3), br(9)] } as unknown as Parameters<typeof breaksOf>[0] extends infer O ? O extends { layers: infer L } ? L : never : never;
    expect(breakKey(br(3))).toBe("schicht|b/y.py|3|a/x.py");
    expect(breaksOf({ layers }, new Set([breakKey(br(3))])).map((b) => b.line)).toEqual([9]);
    expect(breaksOf({ layers }).length).toBe(2);
  });

  it("counts every location that is not at its line, whatever the reason is called", () => {
    expect(badLocations(null)).toEqual({ bad: 0, total: 0 });
    expect(badLocations({ locations: { ok: 5, ok_multiline: 2 } })).toEqual({ bad: 0, total: 7 });
    expect(badLocations({ locations: { ok: 5, ok_multiline: 2, moved: 1, missing: 2, neu: 1 } })).toEqual({ bad: 4, total: 11 });
  });
});

type View = Parameters<typeof explainState>[0];
const section = (first: number, over: object = {}) => ({ first, last: first + 3, title: `Abschnitt ${first}`, level: 1, look: false, ...over });
const view = (over: { stale?: boolean; sections?: unknown[]; text?: string | null; inScope?: boolean; fit?: string; explained?: boolean } = {}): View => ({
  explanation: over.explained === false ? null : ({ stale: over.stale ?? false, sections: over.sections ?? [] } as unknown as FileView["explanation"]),
  text: over.text === undefined ? "x" : over.text, entry: { inScope: over.inScope ?? true } as FileView["entry"], fit: (over.fit ?? "fits") as FileView["fit"],
});

describe("outline of a file", () => {
  it("orders sections and contradictions by line, the fact first at the same line", () => {
    const items = outlineOf(view({ sections: [section(20, { look: true }), section(1), section(9, { title: "", level: 2 })] }), [br(20), br(4)]);
    expect(items.map((i) => `${i.line}:${i.kind}`)).toEqual(["1:ai", "4:fact", "9:ai", "20:fact", "20:look"]);
    expect(items[2]).toMatchObject({ text: "Zeilen 9–12", level: 2 });
    expect(items[1]?.text).toBe("Widerspruch: unten → oben");
  });

  it("builds nothing on a stale explanation, but keeps what a tool found", () => {
    expect(outlineOf(view({ stale: true, sections: [section(1)] }), [br(4)]).map((i) => i.kind)).toEqual(["fact"]);
    expect(outlineOf(view({ explained: false }), [])).toEqual([]);
  });
});

describe("whether a file can be explained", () => {
  it("gives one reason, in a fixed order", () => {
    expect(explainState(view())).toBe("explained");
    expect(explainState(view({ explained: false }))).toBe("can");
    expect(explainState(view({ stale: true }))).toBe("stale");
    expect(explainState(view({ explained: false, text: null, inScope: false }))).toBe("binary");
    expect(explainState(view({ explained: false, inScope: false, fit: "too_long" }))).toBe("out");
    expect(explainState(view({ stale: true, fit: "too_long" }))).toBe("too_long");
    // A current explanation is shown even when the file has since left the scope.
    expect(explainState(view({ inScope: false }))).toBe("explained");
  });
});

describe("how a call ended", () => {
  const at = "2026-12-04T10:05:00";
  it("tells a cancel before sending from one after", () => {
    expect(endText({ status: "cancelled", sent: false, startedAt: at })).toMatch(/^abgebrochen, bevor etwas gesendet wurde · gestartet um 10:05 Uhr$/);
    expect(endText({ status: "cancelled", sent: true, startedAt: at })).toMatch(/^abgebrochen · /);
    expect(endText({ status: "cancelled", startedAt: at })).toMatch(/^abgebrochen · /);
  });
  it("names the error, or that there is none given", () => {
    expect(endText({ status: "failed", error: "Zeit überschritten", startedAt: at })).toMatch(/^gescheitert: Zeit überschritten · /);
    expect(endText({ status: "failed", startedAt: at })).toMatch(/^gescheitert: ohne Angabe · /);
    expect(endText({ status: "done", startedAt: at })).toMatch(/^fertig · /);
  });
});
