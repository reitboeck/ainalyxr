import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { projectLeaf, reportReady, VERSION, windowTitle } from "../src/app/head.js";
import { setLanguage, T } from "../src/app/i18n/index.js";

// decision 76: the top bar names the project by its folder, the path in the title; the report from the overview on.
describe("the top bar", () => {
  afterEach(() => setLanguage("de"));

  it("names a project by the last folder of its root, on every kind of path", () => {
    expect(projectLeaf("/home/name/projekte/lager")).toBe("lager");
    expect(projectLeaf("/Users/name/projekt/")).toBe("projekt");
    expect(projectLeaf("C:\\projekte\\lager")).toBe("lager");
    expect(projectLeaf("C:\\projekte\\lager\\")).toBe("lager");
    // A root with no folder name keeps the whole path rather than showing nothing.
    expect(projectLeaf("/")).toBe("/");
  });

  it("puts the project first in the window title, and only the name without one", () => {
    expect(windowTitle("/a/b/lager")).toBe("lager – ainalyxr");
    expect(windowTitle(null)).toBe("ainalyxr");
  });

  it("offers the report only once there is an overview, and says why before", () => {
    expect(reportReady({ overview: { present: false } } as never)).toBe(false);
    expect(reportReady({ overview: { present: true } } as never)).toBe(true);
    expect(T().shell.top.reportLater).toMatch(/ab dem Projektüberblick/);
    setLanguage("en");
    expect(T().shell.top.reportLater).toMatch(/from the overview on/);
  });

  it("states the version of package.json in “About ainalyxr”, in both languages", () => {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };
    expect(VERSION).toBe(pkg.version);
    expect(T().shell.aboutApp.version(VERSION)).toBe(`Version ${pkg.version}`);
    setLanguage("en");
    expect(T().shell.aboutApp.title).toBe("About ainalyxr");
  });
});
