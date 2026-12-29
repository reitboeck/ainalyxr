import { describe, expect, it } from "vitest";
import { ANSWER_KEYS, overviewAnswerForm, readPartial } from "../src/index.js";

const known = new Set(["src/a.ts", "src/b.ts"]);
const overview = (text: string) => readPartial(text, known, ANSWER_KEYS.overview);

describe("reading an answer that is still being written", () => {
  it("names the part being written and the files named so far", () => {
    expect(overview('{"L1": {"aussage": "x", "L9": 1}, "L5": [{"komponente": "K", "dateien": ["src/a.ts", "src/b.ts", "src/a.ts", "sr'))
      .toEqual({ key: "L5", files: 2, lastFile: "src/a.ts", line: null });
  });
  it("leaves out what is not certain yet", () => {
    expect(overview("")).toEqual({ key: null, files: 0, lastFile: null, line: null });
    expect(overview('{"L1')).toMatchObject({ key: null });
    expect(overview('{"L1"')).toMatchObject({ key: null });
    expect(overview('{"L1": {"datei": "src/a.ts')).toMatchObject({ key: "L1", files: 0 });
  });
  it("knows a key only at the top and only from the fixed form", () => {
    expect(overview('{"L1": {"L2": {"L3": ')).toMatchObject({ key: "L1" });
    expect(overview('{"L1": {}, "erfunden <b>": ')).toMatchObject({ key: null });
  });
  it("is not misled by brackets, quotes and keys inside a string", () => {
    expect(overview('{"L1": {"aussage": "} ] \\" \\\\ \\"L7\\": {"}, "L2": [')).toMatchObject({ key: "L2" });
  });
  it("counts only files of the project", () => {
    expect(overview('{"L1": ["/etc/passwd", "src/c.ts", "src/a.ts"')).toMatchObject({ files: 1, lastFile: "src/a.ts" });
  });
  it("skips what stands before the object", () => {
    expect(overview('```json\n{"L4": {"aussage": "')).toMatchObject({ key: "L4" });
  });
  it("finds how far the explanations of a file have come", () => {
    const explain = (text: string) => readPartial(text, known, ANSWER_KEYS.explain);
    expect(explain('{"datei": {"hinsehen": [{"zeile": 90}]}, "abschnitte": [{"zeilen": "12-80", "ebene": 1}, {"zeilen": "40", "zitat": "')).toMatchObject({ key: "abschnitte", line: 40 });
    expect(explain('{"abschnitte": [{"zeilen": "12-80"}, {"zeilen": "3"}')).toMatchObject({ line: 12 });
    expect(explain('{"abschnitte": [{"zeilen": "vorn"}')).toMatchObject({ line: null });
  });
  it("uses the keys of the form the model is given", () => {
    for (const key of ANSWER_KEYS.overview) expect(overviewAnswerForm).toContain(`"${key}":`);
  });
});
