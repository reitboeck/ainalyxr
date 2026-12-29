import { describe, expect, it } from "vitest";
import { foreignOut, toolNote, toolsHint, toolsLine, withTool, type ToolRow } from "../src/app/tools.js";

const tool = (over: Partial<ToolRow> = {}): ToolRow =>
  ({ what: "Ghidra, installiert", mark: "ghidraRun und Ghidra/application.properties", paths: ["w/ghidra"], files: 10, scoped: 0, out: true, by: null, ...over });

describe("recognised analysis tools in the scope", () => {
  it("says where a tool stands", () => {
    expect(toolNote(tool())).toBe("ausgenommen");
    expect(toolNote(tool({ out: false, by: "w" }))).toBe("ausgenommen mit w/");
    expect(toolNote(tool({ out: false, scoped: 4 }))).toBe("im Umfang: 4 von 10 Dateien");
    // In, but no extension of it is: nothing of it goes, and the page does not claim more.
    expect(toolNote(tool({ out: false, scoped: 0 }))).toBe("nicht ausgenommen, aber keine Datei davon im Umfang");
  });

  it("names the limit of the search, most of all when nothing was found", () => {
    expect(toolsHint(["Ghidra", "REA"], 0)).toBe("Kein Analysewerkzeug erkannt. Gesucht wird nur nach Ghidra und REA, an festen Merkmalen und ohne KI. Das heißt nicht, dass keines im Verzeichnis liegt.");
    expect(toolsHint(["Ghidra", "REA"], 2)).toContain("die nachgebaute Software erkennt ainalyxr nicht");
  });

  it("says in the file list that something was kept out", () => {
    expect(toolsLine([])).toBe(null);
    expect(toolsLine([tool()])).toBe("Analysewerkzeuge erkannt: 1. Es ist ausgenommen; siehe „Umfang“.");
    expect(toolsLine([tool(), tool({ paths: ["x"] })])).toBe("Analysewerkzeuge erkannt: 2. Alle sind ausgenommen; siehe „Umfang“.");
    expect(toolsLine([tool(), tool({ out: false, scoped: 3 })])).toBe("Analysewerkzeuge erkannt: 2. Davon ist eines ausgenommen, eines nicht; siehe „Umfang“.");
    expect(toolsLine([tool({ out: false, scoped: 3 })])).toBe("Analysewerkzeuge erkannt: 1. Keines ist ausgenommen; siehe „Umfang“.");
  });

  it("takes a tool in and out with all its paths, and leaves the other folders alone", () => {
    const project = tool({ paths: ["d/Fall.gpr", "d/Fall.rep"] });
    expect(withTool(["docs", "d/Fall.gpr", "d/Fall.rep"], project, true)).toEqual(["docs"]);
    expect(withTool(["docs", "d/Fall.gpr"], project, false)).toEqual(["docs", "d/Fall.gpr", "d/Fall.rep"]);
  });
});

describe("excluding a probably foreign project (decision 74)", () => {
  it("adds the folder once and drops what was taken back in below it", () => {
    expect(foreignOut({ excludedDirs: ["docs"], includedDirs: ["src/vendor/lib/core", "src/other"] }, "src/vendor/lib"))
      .toEqual({ excludedDirs: ["docs", "src/vendor/lib"], includedDirs: ["src/other"] });
    expect(foreignOut({ excludedDirs: ["src/vendor/lib"] }, "src/vendor/lib")).toEqual({ excludedDirs: ["src/vendor/lib"], includedDirs: [] });
  });
});
