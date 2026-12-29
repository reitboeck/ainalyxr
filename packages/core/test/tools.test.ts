import { describe, expect, it } from "vitest";
import { foreignFinds, inTool, toolFinds } from "../src/index.js";

// Analysis tools in a reviewed directory are recognised by fixed marks only. A mark that is
// half there is no mark, and the project's own root is never a tool.

const texts: Record<string, string> = {};
const find = (paths: string[], contents: Record<string, string> = {}) =>
  toolFinds(paths, (path) => contents[path] ?? texts[path] ?? null).map((f) => [f.what, f.paths]);
const rea = JSON.stringify({ name: "rea-agents", version: "6.5.0" });

describe("recognising analysis tools by fixed marks", () => {
  it("names an installed Ghidra by its folder, at any depth", () => {
    const paths = ["src/a.py", "daten/werkzeuge/ghidra_12/ghidraRun", "daten/werkzeuge/ghidra_12/Ghidra/application.properties", "daten/werkzeuge/ghidra_12/Ghidra/Debug/x.py"];
    expect(find(paths)).toEqual([["Ghidra, installiert", ["daten/werkzeuge/ghidra_12"]]]);
    const [ghidra] = toolFinds(paths, () => null);
    expect(paths.map((p) => inTool(p, ghidra!))).toEqual([false, true, true, true]);
  });

  it("takes half a mark for nothing", () => {
    expect(find(["tools/ghidraRun", "tools/readme.txt"])).toEqual([]);
    expect(find(["tools/Ghidra/application.properties"])).toEqual([]);
    expect(find(["daten/Fall.gpr"])).toEqual([]);
    expect(find(["daten/Fall.rep/project.prp"])).toEqual([]);
    expect(find(["werkzeug/package.json"], { "werkzeug/package.json": JSON.stringify({ name: "rea-agents-fork" }) })).toEqual([]);
    expect(find(["werkzeug/package.json"], { "werkzeug/package.json": "{ kaputt" })).toEqual([]);
    // Not read, so not known: a name in a path alone says nothing.
    expect(find(["rea/package.json"])).toEqual([]);
  });

  it("names a Ghidra project by its file and its folder, also in the root", () => {
    expect(find(["Fall.gpr", "Fall.rep/project.prp", "Fall.rep/idata/00/x.prp", "src/a.py"])).toEqual([["Ghidra-Projekt", ["Fall.gpr", "Fall.rep"]]]);
  });

  it("names REA as source and as an installed package", () => {
    expect(find(["w/rea/package.json", "w/rea/src/index.ts"], { "w/rea/package.json": rea })).toEqual([["REA, Quelltext", ["w/rea"]]]);
    // A folder that installs nothing else belongs to REA as a whole.
    const only = { "w/cli/package.json": JSON.stringify({ dependencies: { "rea-agents": "^6" } }), "w/cli/node_modules/rea-agents/package.json": rea };
    expect(find(["w/cli/package.json", "w/cli/node_modules/rea-agents/package.json", "w/cli/node_modules/other/index.js"], only)).toEqual([["REA, installiert", ["w/cli"]]]);
    // The same when its node_modules was not read at all.
    expect(find(["w/cli/package.json"], only)).toEqual([["REA, installiert", ["w/cli"]]]);
    // Where other things are installed too, only the package itself is REA.
    const mixed = { "app/package.json": JSON.stringify({ dependencies: { "rea-agents": "^6", express: "^5" } }), "app/node_modules/rea-agents/package.json": rea };
    expect(find(["app/package.json", "app/node_modules/rea-agents/package.json"], mixed)).toEqual([["REA, installiert", ["app/node_modules/rea-agents"]]]);
  });

  it("never takes the project's own root for a tool", () => {
    expect(find(["ghidraRun", "Ghidra/application.properties", "Ghidra/x.py"])).toEqual([]);
    expect(find(["package.json", "src/index.ts"], { "package.json": rea })).toEqual([]);
    // Installed in the root's own node_modules: only the package, never the root.
    const root = { "package.json": JSON.stringify({ dependencies: { "rea-agents": "^6" } }), "node_modules/rea-agents/package.json": rea };
    expect(find(["package.json", "node_modules/rea-agents/package.json"], root)).toEqual([["REA, installiert", ["node_modules/rea-agents"]]]);
  });

  it("names what lies inside another find only once", () => {
    const paths = ["w/g/ghidraRun", "w/g/Ghidra/application.properties", "w/g/beispiele/Fall.gpr", "w/g/beispiele/Fall.rep/x.prp"];
    expect(find(paths)).toEqual([["Ghidra, installiert", ["w/g"]]]);
  });
});

describe("hinting at foreign projects inside a project (decision 74)", () => {
  const pkgs = ["package.json", "pyproject.toml", "pom.xml"];
  const hint = (paths: string[], tools: ReturnType<typeof toolFinds> = []) => foreignFinds(paths, tools, pkgs).map((f) => [f.path, f.mark]);

  it("names a folder with its own licence and its own package file", () => {
    expect(hint(["LICENSE", "package.json", "src/a.ts", "vendor/lib/LICENSE.md", "vendor/lib/pyproject.toml", "vendor/lib/x.py"]))
      .toEqual([["vendor/lib", "eigene LICENSE.md und eigene pyproject.toml im selben Ordner"]]);
  });

  it("takes half a mark for nothing, and never the root", () => {
    expect(hint(["LICENSE", "package.json"])).toEqual([]);
    expect(hint(["lib/LICENSE", "lib/a.ts"])).toEqual([]);
    expect(hint(["lib/package.json", "lib/a.ts"])).toEqual([]);
    // Licence and package file in different folders are not one mark.
    expect(hint(["lib/LICENSE", "lib/sub/package.json"])).toEqual([]);
  });

  it("names a node_modules folder once, with what lies inside it", () => {
    expect(hint(["web/node_modules/left-pad/LICENSE", "web/node_modules/left-pad/package.json", "web/node_modules/x/node_modules/y/index.js"]))
      .toEqual([["web/node_modules", "ein Ordner node_modules"]]);
  });

  it("leaves what a recognised tool holds to the tool", () => {
    const rea = JSON.stringify({ name: "rea-agents" });
    const paths = ["w/rea/package.json", "w/rea/LICENSE", "w/rea/node_modules/z/index.js"];
    const tools = toolFinds(paths, (p) => (p === "w/rea/package.json" ? rea : null));
    expect(hint(paths, tools)).toEqual([]);
  });
});
