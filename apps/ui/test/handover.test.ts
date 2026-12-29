import { describe, expect, it } from "vitest";
import { firstChosen, inOrder } from "../src/app/handover.js";
import type { FindingView } from "../src/app/api.js";

// Findings for the agent (decision 75): at first, what the check sheet lists; the text follows the list.

const f = (id: string, v: FindingView["v"], earlier = false) => ({ id, v, earlier });

describe("choosing findings for the agent", () => {
  it("ticks at first the latest findings that hold, are open or need a test", () => {
    expect(firstChosen([f("a", "stimmt"), f("b", "offen"), f("c", "test"), f("d", "stimmtnicht"), f("e", "unerheblich"), f("g", "stimmt", true)])).toEqual(["a", "b", "c"]);
  });

  it("keeps the order of the list, not of the clicks", () => {
    expect(inOrder([{ id: "a" }, { id: "b" }, { id: "c" }], new Set(["c", "a"]))).toEqual(["a", "c"]);
  });
});

it("excludes a confirmed correction and includes the finding again when the confirmation expires", () => {
  expect(firstChosen([{ ...f("a", "stimmt"), fixed: true }, { ...f("b", "stimmt"), fixed: false }])).toEqual(["b"]);
});
