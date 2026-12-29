import { describe, expect, it } from "vitest";
import { checkedLine, projectClaims } from "../src/app/point-help.js";
import { locationKey } from "../src/app/overview.js";

describe("existing project material in Apply", () => {
  const place = { datei: "src/Orders.java", zeilen: "3-4", zitat: "send(order);" };
  const key = locationKey(place);
  const overview = { staleFiles: [], checks: { [key]: "ok_multiline" }, notFromParts: null };
  it("only jumps to a checked citation in the current file", () => {
    expect(checkedLine(overview, place)).toBe(3);
    expect(checkedLine({ ...overview, checks: {} }, place)).toBeNull();
    expect(checkedLine({ ...overview, checks: { [key]: "wrong_line" } }, place)).toBeNull();
    expect(checkedLine({ ...overview, staleFiles: [place.datei] }, place)).toBeNull();
    expect(checkedLine({ ...overview, notFromParts: [key] }, place)).toBeNull();
    expect(checkedLine(overview, { ...place, zitat: "another claim" })).toBeNull();
  });

  it("keeps component files, connections, entry points and effects with their source", () => {
    const answer = {
      L2: [{ funktion: "send", einstieg: place }],
      L5: [{ komponente: "orders", dateien: [place.datei] }],
      L7: { beziehungen: [{ von: "orders", nach: "sender", fundstellen: [place] }] },
      L8: [{ art: "Dateien" }, { art: "Netz", fundstellen: [place] }],
    };
    expect(projectClaims("MI3", answer)).toMatchObject([
      { section: "L5", files: [place.datei], locations: [] }, { section: "L7", locations: [place] },
    ]);
    expect(projectClaims("UB2", answer).map(c => c.section)).toEqual(["L2", "L8", "L8"]);
    expect(projectClaims("RE1", answer)).toEqual([{ section: "L8", text: "", effect: "Netz", locations: [place] }]);
    expect(projectClaims("DS3", answer)).toEqual([{ section: "L8", text: "", effect: "Dateien", locations: [] }]);
    expect(projectClaims("SE2", answer)).toHaveLength(2);
    expect(projectClaims("MI3", {})).toEqual([]);
  });
});

it("distinguishes the kind of effect from the recipient", () => {
  const [effect] = projectClaims("RE1", { L8: [{ komponente: "Orders", art: "Netz", gegenstelle: "Dispatch" }] });
  expect(effect).toMatchObject({ text: "Orders → Dispatch", effect: "Netz" });
});

it("keeps the purpose of an L7 connection separate from its endpoints", () => {
  const [relation] = projectClaims("MI3", { L7: { beziehungen: [{ von: "Orders", nach: "Log", wozu: "archive" }] } });
  expect(relation?.text).toBe("Orders → Log");
  expect(relation?.purpose).toBe("archive");
});

it("preserves the AI's L2 guidance claim without treating it as an accepted requirement", () => {
  const rows = projectClaims("UB2", { L2: [{ funktion: "send", vorgabe: "GD2" }, { funktion: "copy", vorgabe: "none" }] });
  expect(rows.map(r => r.guidance)).toEqual(["GD2", "none"]);
});

it("does not present every network effect as a test, package or catalogue statement", () => {
  const overview = { L8: [{ komponente: "orders", art: "Netz", gegenstelle: "dispatch" }] };
  for (const id of ["TE3", "TE4", "SC3", "GD0", "MI2"] as const) expect(projectClaims(id, overview)).toEqual([]);
  expect(projectClaims("CX2", overview)).toMatchObject([{ section: "L8", text: "orders → dispatch" }]);
});
