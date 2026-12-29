import { describe, expect, it } from "vitest";
import { dirLabel, excludedText, ROOT_DIR } from "../src/app/api.js";

describe("names of folders in the scope", () => {
  it("shows the root's own files without a slash, because they are no folder", () => {
    expect([dirLabel("src"), dirLabel(ROOT_DIR)]).toEqual(["src/", "(Wurzel)"]);
  });

  it("spells out in a sentence what is kept from a model", () => {
    expect(excludedText([])).toBe("keine Ordner");
    expect(excludedText(["docs", ROOT_DIR])).toBe("docs, die Dateien direkt im Wurzelverzeichnis");
  });
});
