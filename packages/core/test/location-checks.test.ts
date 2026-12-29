import { describe, expect, it } from "vitest";
import { locationChecks, locationKey, locationsNotFromParts, offPathLocations } from "../src/index.js";

// Checks without AI beside each single cited place. They say where a quote does not stand or
// where a summary formed a place of its own; they never say that a statement holds.

const texts = new Map([["a.py", "import os\nx = os.environ['HOME']\nprint(x)\n"], ["b.py", "y = 1\n"]]);
const at = (datei: string, zeilen: string, zitat: string) => ({ datei, zeilen, zitat });

describe("the check of each single cited place", () => {
  it("keys a place by file, lines and quote with spaces evened out", () => {
    expect(locationKey(at("a.py", "2 - 3", "  os.environ\n['HOME'] "))).toBe("a.py|2-3|os.environ ['HOME']");
    expect(locationKey({ datei: "a.py" })).toBeNull();
  });

  it("names the check of each place and leaves out places in a file changed since", () => {
    const answer = { L1: { fundstellen: [at("a.py", "2", "os.environ"), at("a.py", "1", "print(x)")] }, L8: [{ fundstellen: [at("c.py", "1", "x"), at("b.py", "1", "y = 1")] }] };
    expect(locationChecks(texts, answer)).toEqual({
      "a.py|2|os.environ": "ok", "a.py|1|print(x)": "quote_within_5_lines", "c.py|1|x": "bad_file", "b.py|1|y = 1": "ok",
    });
    expect(Object.keys(locationChecks(texts, answer, new Set(["a.py"])))).toEqual(["c.py|1|x", "b.py|1|y = 1"]);
  });

  it("finds the places of a summary that stand in no answer to a part, whether or not they stand in the code", () => {
    const parts = [{ L1: { fundstellen: [at("a.py", "2", "os.environ")] } }, { L8: [{ fundstellen: [at("b.py", "1", "y = 1")] }] }];
    const summary = { L1: { fundstellen: [at("a.py", "2", " os.environ ")] }, L4: { fundstellen: [at("a.py", "3", "print(x)"), at("b.py", "1", "y = 1")] } };
    expect(locationsNotFromParts(summary, parts)).toEqual(["a.py|3|print(x)"]);
    expect(locationsNotFromParts(summary, [])).toHaveLength(3);
  });

  it("finds entries of L8 with a place in a file their way does not name, and none without a way", () => {
    const answer = { L8: [
      { weg: ["main.py", "net/send.py"], fundstellen: [at("net/send.py", "4", "post(")] },
      { weg: ["main.py:10", "store.py"], fundstellen: [at("main.py", "10", "run("), at("db/write.py", "2", "open("), at("db/write.py", "5", "close(")] },
      { weg: [], fundstellen: [at("x.py", "1", "a")] },
    ] };
    expect(offPathLocations(answer)).toEqual([{ entry: 1, files: ["db/write.py"] }]);
    expect(offPathLocations({})).toEqual([]);
  });
});
