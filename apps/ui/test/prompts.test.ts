import { describe, expect, it } from "vitest";
import { pieces, promptOf } from "../src/app/prompts.js";

describe("a prompt as the app shows it", () => {
  it("is cut at its placeholders without losing a character", () => {
    const text = "# Stand\n\n‹Commit›\n\n# Code\n‹Quelltext› und ‹mehr›";
    const cut = pieces(text);
    expect(cut.map((p) => p.text).join("")).toBe(text);
    expect(cut.filter((p) => p.slot).map((p) => p.text)).toEqual(["‹Commit›", "‹Quelltext›", "‹mehr›"]);
    expect(pieces("ohne Platzhalter")).toEqual([{ text: "ohne Platzhalter", slot: false }]);
  });

  it("is the one the call sends: a plan of one part sends the prompt of the overview in one call", () => {
    expect(promptOf("part", 3)).toBe("part");
    expect(promptOf("part", 1)).toBe("overview");
    expect(promptOf("explain", 0)).toBe("explain");
  });
});
