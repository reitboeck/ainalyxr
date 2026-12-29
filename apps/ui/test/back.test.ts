import { describe, expect, it } from "vitest";
import { pageAfterClose } from "../src/app/back.js";

const all = { overview: true, classification: true, environment: true, review: true };

describe("closing the last open file", () => {
  it("leads back to the page the file was opened from", () => {
    expect(pageAfterClose("review", all)).toBe("review");
    expect(pageAfterClose("close", all)).toBe("close");
    expect(pageAfterClose("classify", all)).toBe("classify");
    expect(pageAfterClose("env", all)).toBe("env");
    expect(pageAfterClose("frame", all)).toBe("frame");
    // The page "where you stand" can always be shown (decision 81).
    expect(pageAfterClose("status", all)).toBe("status");
    expect(pageAfterClose("start", all)).toBe("start");
  });
  it("falls back to the overview, or the start page, when that page cannot be shown any more", () => {
    expect(pageAfterClose("review", { ...all, review: false })).toBe("overview");
    expect(pageAfterClose("env", { ...all, environment: false, overview: false })).toBe("start");
    expect(pageAfterClose("overview", { ...all, overview: false })).toBe("start");
    expect(pageAfterClose(null, all)).toBe("overview");
  });
});
