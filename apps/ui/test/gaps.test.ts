import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { gapGroups, overviewNotes, rangesText } from "../src/app/gaps.js";

const none = { unassigned: [], twice: [], unknown: [] };

describe("wording for what is missing", () => {
  it("says nothing when nothing is missing", () => {
    expect(overviewNotes({ uncovered: [], coverage: none, limits: [] })).toEqual([]);
  });

  it("gives the number also when it does not list everything", () => {
    expect(overviewNotes({ uncovered: ["a", "b", "c", "d", "e"], coverage: none, limits: ["L8"] })).toEqual([
      "Ohne diese Dateien entstanden, obwohl sie im Umfang liegen: a, b, c und 2 weitere.",
      "So lang, wie die Antwortform erlaubt, also vielleicht unvollständig: Netzwerk, Dateien und weitere Wirkungen nach außen.",
    ]);
  });

  it("keeps every gap when grouping by reason", () => {
    const gaps = [{ path: "a", reason: "x" }, { path: "b", reason: "y" }, { path: "c", reason: "y" }];
    expect(gapGroups(gaps)).toEqual([{ reason: "y", paths: ["b", "c"] }, { reason: "x", paths: ["a"] }]);
    expect(rangesText([[1, 1], [5, 7]])).toBe("1, 5–7");
  });
});

// Answers of a model and reviewed code are shown as text only. This reads the sources because
// the rule is about what must not be written there.
describe("text of unknown origin", () => {
  const src = resolve(import.meta.dirname, "../src");
  const sources = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((f) => /\.(ts|html)$/.test(f)).map((f) => [f, readFileSync(join(src, f), "utf8")] as const);

  it("is never set as HTML", () => {
    expect(sources.length).toBeGreaterThan(5);
    expect(sources.filter(([, text]) => /innerHTML|outerHTML|insertAdjacentHTML|document\.write|bypassSecurityTrust|isTrusted|supportHtml/.test(text)).map(([f]) => f)).toEqual([]);
  });

  it("cannot bring in scripts: the page's policy allows its own only", () => {
    const policy = /Content-Security-Policy"\s+content="([^"]+)"/.exec(readFileSync(join(src, "index.html"), "utf8"))?.[1] ?? "";
    expect(policy).toMatch(/default-src 'self';/);
    expect(policy).toMatch(/script-src 'self';/);
    expect(policy).not.toMatch(/unsafe-eval/);
  });
});
