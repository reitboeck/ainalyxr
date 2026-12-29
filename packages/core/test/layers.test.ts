import { describe, expect, it } from "vitest";
import { claimedLayers, layerCheck, overviewPrompt, relationsOf } from "../src/index.js";

const file = (path: string, language: string | null = "python") => ({ path, language });
const claim = (schichten: unknown) => ({ L4: { aussage: "x", muster: "Schichten", schichten } });
const three = claim([
  { name: "ui", pfade: ["app/ui/"], darf_benutzen: ["kern"] },
  { name: "kern", pfade: ["app/kern"], darf_benutzen: [] },
  { name: "daten", pfade: ["app/daten", "app/kern/speicher.py"], darf_benutzen: ["kern"] },
]);
const files = [file("app/ui/fenster.py"), file("app/kern/regeln.py"), file("app/kern/speicher.py"), file("app/daten/db.py"), file("app/main.py")];

describe("claimed layers against the imports read", () => {
  it("has nothing to check when the answer claims no layers", () => {
    expect(layerCheck({ L4: { aussage: "x" } }, files, [])).toBeNull();
    expect(layerCheck(claim([]), files, [])).toBeNull();
    expect(layerCheck(claim("oben und unten"), files, [])).toBeNull();
    expect(claimedLayers(claim([{ name: "", pfade: ["a"] }, { name: "x", pfade: [] }, null, { name: "y", pfade: ["b", 3] }]))).toEqual([{ name: "y", paths: ["b"], mayUse: [] }]);
  });

  it("shows an import the claim does not allow, with its line, and none that it allows", () => {
    const relations = [
      { from: "app/ui/fenster.py", to: "app/kern/regeln.py", line: 3 },
      { from: "app/kern/regeln.py", to: "app/ui/fenster.py", line: 9 },
      { from: "app/kern/regeln.py", to: "app/daten/db.py", line: 10 },
      { from: "app/ui/fenster.py", to: "app/ui/fenster.py", line: 1 },
    ];
    const check = layerCheck(three, files, relations);
    expect(check?.breaks).toEqual([
      { from: "app/kern/regeln.py", to: "app/ui/fenster.py", line: 9, fromLayer: "kern", toLayer: "ui" },
      { from: "app/kern/regeln.py", to: "app/daten/db.py", line: 10, fromLayer: "kern", toLayer: "daten" },
    ]);
    expect(check?.crossing).toBe(3);
  });

  it("lets the longer path decide and names files it could not place", () => {
    const check = layerCheck(three, files, [{ from: "app/kern/speicher.py", to: "app/kern/regeln.py", line: 2 }, { from: "app/main.py", to: "app/ui/fenster.py", line: 1 }]);
    expect(check?.layers.map((l) => [l.name, l.files])).toEqual([["ui", 1], ["kern", 1], ["daten", 2]]);
    // speicher.py is "daten" and may use "kern"; main.py stands in no layer and is not judged.
    expect([check?.breaks, check?.crossing, check?.unassigned]).toEqual([[], 1, ["app/main.py"]]);
  });

  it("does not guess: a file two layers claim, unknown names and paths, and a name used twice are said", () => {
    const both = layerCheck(claim([{ name: "a", pfade: ["app/kern"], darf_benutzen: ["gibtsnicht"] }, { name: "b", pfade: ["app/kern", "weg/"], darf_benutzen: [] }]), files, [{ from: "app/kern/regeln.py", to: "app/kern/speicher.py", line: 1 }]);
    expect([both?.ambiguous, both?.unknownLayers, both?.unknownPaths, both?.crossing]).toEqual([["app/kern/regeln.py", "app/kern/speicher.py"], ["gibtsnicht"], ["weg"], 0]);
    const twice = layerCheck(claim([{ name: "a", pfade: ["app/ui"], darf_benutzen: [] }, { name: "a", pfade: ["app/kern"], darf_benutzen: [] }, { name: "c", pfade: ["app/daten"], darf_benutzen: [] }]), files, [{ from: "app/ui/fenster.py", to: "app/daten/db.py", line: 1 }]);
    expect([twice?.duplicateNames, twice?.breaks, twice?.crossing]).toEqual([["a"], [], 0]);
  });

  it("names files whose imports it cannot read instead of finding nothing there", () => {
    const check = layerCheck(claim([{ name: "alt", pfade: ["asm"], darf_benutzen: [] }, { name: "neu", pfade: ["app"], darf_benutzen: [] }]), [file("asm/start.s", null), file("asm/io.prg", "clipper"), file("app/main.py")], []);
    expect(check?.unread).toEqual(["asm/start.s", "asm/io.prg"]);
  });

  it("works on what the import reader finds", () => {
    const known = new Set(["a/x.py", "b/y.py"]);
    const relations = relationsOf("b/y.py", "python", "import os\nfrom a import x\n", known);
    const check = layerCheck(claim([{ name: "oben", pfade: ["a"], darf_benutzen: ["unten"] }, { name: "unten", pfade: ["b"], darf_benutzen: [] }]), [file("a/x.py"), file("b/y.py")], relations);
    expect(check?.breaks).toEqual([{ from: "b/y.py", to: "a/x.py", line: 2, fromLayer: "unten", toLayer: "oben" }]);
  });

  it("asks for the pattern without demanding one", () => {
    const prompt = overviewPrompt({ state: "s", allFiles: [], guidance: [], code: [], relations: [], effects: [] });
    expect(prompt).toContain('"schichten": [{"name"');
    expect(prompt).toContain("keines, um eines zu nennen");
    expect(prompt).toContain("nicht, was die Importe tatsächlich tun");
  });
});
