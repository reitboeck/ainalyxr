import { describe, expect, it } from "vitest";
import { whenPieces } from "../src/app/when.js";

describe("a condition with ids that explain themselves (section 58)", () => {
  it("underlines only the ids, each with its own line of the hint", () => {
    expect(whenPieces("gilt, wenn: S2 oder S13", "S2: Nimmt Verbindungen an · S13: Zielumgebung")).toEqual([
      { text: "gilt, wenn: ", tip: "" }, { text: "S2", tip: "S2: Nimmt Verbindungen an" }, { text: " oder ", tip: "" }, { text: "S13", tip: "S13: Zielumgebung" },
    ]);
    // An id without a line in the hint stays plain; words that only contain an S do not count.
    expect(whenPieces("(gilt, wenn: S3, Sicherheit)", "")).toEqual([{ text: "(gilt, wenn: ", tip: "" }, { text: "S3", tip: "" }, { text: ", Sicherheit)", tip: "" }]);
  });
});
