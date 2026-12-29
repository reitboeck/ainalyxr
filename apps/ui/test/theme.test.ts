import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { de } from "../src/app/i18n/de/index.js";
import { en } from "../src/app/i18n/en/index.js";
import { DEFAULT_MODE, DEFAULT_SCHEME, MODES, monacoTheme, resolve, SCHEMES, type MonacoThemes, type Theme } from "../src/app/theme.js";

const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
const service = readFileSync(new URL("../../service/src/settings.ts", import.meta.url), "utf8");

/** The variables of one rule of styles.css, found by its selector. */
function block(selector: string): Record<string, string> {
  const at = css.indexOf(`${selector} {`);
  if (at < 0) return {};
  const body = css.slice(css.indexOf("{", at) + 1, css.indexOf("}", at));
  return Object.fromEntries([...body.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1] ?? "", m[2] ?? ""]));
}

/** All variables in effect for a scheme and a mode, in the order the cascade applies them. */
function colours(scheme: string, mode: "hell" | "dunkel"): Record<string, string> {
  return {
    ...block(":root"),
    ...(mode === "dunkel" ? block(`:root[data-mode="dunkel"]`) : {}),
    ...block(`:root[data-scheme="${scheme}"]`),
    ...(mode === "dunkel" ? block(`:root[data-scheme="${scheme}"][data-mode="dunkel"]`) : {}),
  };
}

const lum = (hex: string): number =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0);
const ratio = (a: string, b: string): number => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

const CHROME = ["bg", "panel", "chrome", "line", "ink", "soft", "link", "accent", "accent-ink", "sel"];
const MEANING = ["ai", "ai-edge", "ai-ink", "look", "look-edge", "fact", "fact-edge", "env", "env-edge", "note", "note-edge"];

describe("the colour schemes", () => {
  it("has the same ids and defaults as the service stores", () => {
    expect(service).toContain(`export const SCHEMES = [${SCHEMES.map((s) => `"${s}"`).join(", ")}] as const;`);
    expect(service).toContain(`export const MODES = [${MODES.map((s) => `"${s}"`).join(", ")}] as const;`);
    expect(service).toContain(`DEFAULT_SCHEME: Scheme = "${DEFAULT_SCHEME}"`);
    expect(service).toContain(`DEFAULT_MODE: Mode = "${DEFAULT_MODE}"`);
  });

  it("names every hue and mode in both languages", () => {
    for (const texts of [de, en]) {
      expect(SCHEMES.map((s) => texts.common.schemes[s]).every((name) => name.length > 0)).toBe(true);
      expect(MODES.map((m) => texts.common.modes[m]).every((name) => name.length > 0)).toBe(true);
    }
    expect([en.common.schemes.tuerkis, en.common.modes.system]).toEqual(["Turquoise", "as the system"]);
  });

  it("resolves the system's mode and keeps a chosen one", () => {
    expect([resolve("system", true), resolve("system", false), resolve("hell", true), resolve("dunkel", false)]).toEqual(["dunkel", "hell", "hell", "dunkel"]);
  });

  it("sets every colour for every hue in both modes, and overrides a colour of meaning in both or neither", () => {
    for (const scheme of SCHEMES) {
      const light = block(`:root[data-scheme="${scheme}"]`);
      const dark = block(`:root[data-scheme="${scheme}"][data-mode="dunkel"]`);
      for (const name of CHROME) expect([scheme, name, light[name] !== undefined, dark[name] !== undefined]).toEqual([scheme, name, true, true]);
      for (const name of MEANING) expect([scheme, name, light[name] === undefined, dark[name] === undefined]).toEqual([scheme, name, dark[name] === undefined, light[name] === undefined]);
    }
  });

  it("keeps an AI statement ochre in every scheme and lets no colour of meaning take the accent of a new hue", () => {
    for (const scheme of SCHEMES) {
      for (const mode of ["hell", "dunkel"] as const) {
        const c = colours(scheme, mode);
        expect(c["ai-edge"]).toBe(mode === "hell" ? "#a37a1e" : "#c9a44a");
        // The classic scheme is kept as it was, with only its light main button corrected: dark, its accent is still the AI ochre.
        if (scheme === "klassisch") continue;
        for (const name of MEANING) expect([scheme, mode, name, c[name] === c["accent"]]).toEqual([scheme, mode, name, false]);
      }
    }
  });

  it("reaches the contrasts of the sketch in every scheme, the classic light main button included", () => {
    const pairs: [string, string, number][] = [["ink", "bg", 4.5], ["soft", "bg", 4.5], ["link", "bg", 4.5], ["accent-ink", "accent", 4.5], ["accent", "bg", 4.5], ["ai-ink", "ai", 4.5], ["fact-edge", "fact", 3], ["note-edge", "note", 3], ["look-edge", "look", 3], ["env-edge", "env", 3], ["ai-edge", "ai", 3]];
    const low: string[] = [];
    for (const scheme of SCHEMES) {
      for (const mode of ["hell", "dunkel"] as const) {
        const c = colours(scheme, mode);
        for (const [fg, bg, min] of pairs) if (ratio(c[fg] ?? "#000000", c[bg] ?? "#000000") < min) low.push(`${scheme} ${mode} ${fg}/${bg}`);
      }
    }
    expect(low).toEqual([]);
  });

  it("gives Monaco a theme from the page's variables, with Monaco's own keywords in the classic scheme", () => {
    const defined: { name: string; base: string; rules: unknown[]; colors: Record<string, string> }[] = [];
    let set = "";
    const editor: MonacoThemes = { defineTheme: (name, data) => defined.push({ name, ...data }), setTheme: (name) => (set = name) };
    const read = (name: string): string => ` ${colours("violett", "dunkel")[name.slice(2)] ?? ""}`;
    const now: Theme = { scheme: "violett", mode: "system", resolved: "dunkel" };
    expect(monacoTheme(editor, now, read)).toBe("ainalyxr-violett-dunkel");
    expect(set).toBe("ainalyxr-violett-dunkel");
    expect(defined[0]).toMatchObject({ base: "vs-dark", rules: [{ token: "keyword", foreground: "9475e6" }] });
    expect(defined[0]?.colors["editor.background"]).toBe("#1b1726");
    expect(defined[0]?.colors["editor.selectionBackground"]).toBe("#9475e640");
    monacoTheme(editor, { scheme: "klassisch", mode: "hell", resolved: "hell" }, read);
    expect(defined[1]).toMatchObject({ name: "ainalyxr-klassisch-hell", base: "vs", rules: [] });
  });
});
