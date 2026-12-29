import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { de } from "../src/app/i18n/de/index.js";
import { en } from "../src/app/i18n/en/index.js";
import { ruleMeter, sectionNumber } from "../src/app/report.js";

const source = readFileSync(new URL("../src/app/report.component.ts", import.meta.url), "utf8");
const host = source.slice(source.indexOf(":host {"), source.indexOf("}", source.indexOf(":host {")));
const vars: Record<string, string> = Object.fromEntries([...host.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1] ?? "", m[2] ?? ""]));

const lum = (hex: string): number =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0);
const ratio = (a: string, b: string): number => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

describe("the report's own colours", () => {
  it("splits a section's number from its title in both languages, and leaves an appendix whole", () => {
    expect(sectionNumber(de.report.sheetTitle)).toEqual({ no: "6", text: "Prüfbogen" });
    expect(sectionNumber(en.report.gapsTitle)).toEqual({ no: "9", text: "What was not examined" });
    expect(sectionNumber(de.report.filesTitle)).toEqual({ no: null, text: "Anhang A: gesendete Dateien" });
  });

  it("draws the mandatory points by verdict and leaves open, automatic and not applicable as ground", () => {
    expect(ruleMeter({ offen: 2, auto: 1, erfuellt: 9, nicht: 1, na: 0, risiko: 1 })).toEqual([
      { kind: "met", share: 64.3 }, { kind: "risk", share: 7.1 }, { kind: "notmet", share: 7.1 },
    ]);
    expect(ruleMeter({ offen: 3, auto: 0, erfuellt: 0, nicht: 0, na: 0, risiko: 0 })).toEqual([]);
    expect(ruleMeter(null)).toEqual([]);
  });

  it("is one fixed scheme that reads no variable of the app's schemes", () => {
    for (const appVariable of ["--bg", "--panel", "--accent", "--chrome", "--sel", "--ai-edge", "--fact-edge", "--note-edge"]) {
      expect([appVariable, source.includes(`var(${appVariable})`)]).toEqual([appVariable, false]);
    }
  });

  it("reaches 4.5 : 1 for text on white, in every heading and on every coloured chip", () => {
    const pairs: [string, string][] = [
      [vars["ink"] ?? "", "#ffffff"], [vars["soft"] ?? "", "#ffffff"], ["#ffffff", vars["brand"] ?? ""],
      ...(["fact", "ai", "you", "note", "look"] as const).flatMap((k): [string, string][] => [[vars[`${k}-ink`] ?? "", vars[`${k}-bg`] ?? ""], ["#ffffff", vars[k] ?? ""]]),
    ];
    const low = pairs.filter(([fg, bg]) => !(ratio(fg, bg) >= 4.5)).map(([fg, bg]) => `${fg} on ${bg}`);
    expect(low).toEqual([]);
  });

  it("never colours the state of the release rule, only the user's verdicts and decision", () => {
    expect(source).not.toMatch(/rule\.holds[^\n]*class/);
    expect(source).toContain(`[class]="'v d-' + d.v"`);
    expect(source).toContain(`[class]="'v v-' + p.verdict"`);
  });
});
