import { describe, expect, it } from "vitest";
import { readCodexQuota, readQuota, silentQuota, storedQuota } from "../src/index.js";

const at = "2026-12-03T22:20:20.577Z";

// The first three are what the client wrote on 2026-12-03 against a local placeholder.
describe("what the client says about the allowance", () => {
  it("reads both windows of 2.1.335", () => {
    expect(readQuota({ status: "allowed", resetsAt: 1796422819, rateLimitType: "five_hour", isUsingOverage: false, unifiedWindows: {
      five_hour: { utilization: 0.31, resetsAt: 1796422819, status: "allowed" }, seven_day: { utilization: 0.42, resetsAt: 1796422819, status: "allowed" } } }, at))
      .toEqual({ at, status: "allowed", overage: false, windows: [
        { id: "five_hour", used: 0.31, resetsAt: "2026-12-04T22:20:19.000Z" }, { id: "seven_day", used: 0.42, resetsAt: "2026-12-04T22:20:19.000Z" }] });
  });
  it("does not invent a share that 2.1.216 leaves out", () => {
    expect(readQuota({ status: "allowed", resetsAt: 1796422820, rateLimitType: "five_hour", isUsingOverage: false }, at)?.windows)
      .toEqual([{ id: "five_hour", used: null, resetsAt: "2026-12-04T22:20:20.000Z" }]);
  });
  it("takes the share 2.1.216 names when it warns", () => {
    const quota = readQuota({ status: "allowed_warning", resetsAt: 1796422820, rateLimitType: "seven_day", utilization: 0.93 }, at);
    expect([quota?.status, quota?.windows[0]?.used]).toEqual(["warning", 0.93]);
  });
  it("keeps a word it does not know as unknown, and drops values that cannot be", () => {
    const quota = readQuota({ status: "neu", unifiedWindows: { five_hour: { utilization: "0.3", resetsAt: -1 }, "<b>": { utilization: 0.1 }, seven_day: { utilization: -0.1, resetsAt: 1e15 }, monat: null } }, at);
    expect(quota?.status).toBe("unknown");
    expect(quota?.windows).toEqual([{ id: "five_hour", used: null, resetsAt: null }, { id: "seven_day", used: null, resetsAt: null }, { id: "monat", used: null, resetsAt: null }]);
  });
  it("reads nothing from something else", () => {
    for (const value of [null, undefined, "x", 1, [], {}, { unifiedWindows: {} }]) expect(readQuota(value, at)).toBeNull();
  });
});

describe("a stored word", () => {
  it("comes back as it was", () => {
    for (const quota of [silentQuota(at), readQuota({ status: "rejected", isUsingOverage: true, unifiedWindows: { seven_day: { utilization: 1, resetsAt: 1796422819 } } }, at)]) {
      expect(storedQuota(JSON.parse(JSON.stringify(quota)))).toEqual(quota);
    }
  });
  it("counts as none when it is damaged", () => {
    for (const value of [null, {}, { at: "x", status: "allowed", windows: [] }, { at, status: "neu", windows: [] }, { at, status: "allowed" }]) expect(storedQuota(value)).toBeNull();
  });
});

describe("the allowance as Codex's app server says it (section 61)", () => {
  it("names windows by their length, as shares, and a reached limit as refused", () => {
    // The shape Codex 0.173 answered with on 2026-12-05.
    const answer = { rateLimits: { primary: { usedPercent: 86, windowDurationMins: 10080, resetsAt: 1796909823 }, secondary: null, rateLimitReachedType: null, planType: "prolite" } };
    expect(readCodexQuota(answer, "2026-12-05T18:00:00Z")).toEqual({
      at: "2026-12-05T18:00:00Z", status: "allowed", overage: false, windows: [{ id: "seven_day", used: 0.86, resetsAt: "2026-12-10T13:37:03.000Z" }],
    });
    const both = readCodexQuota({ rateLimits: { primary: { usedPercent: 10, windowDurationMins: 300, resetsAt: null }, secondary: { usedPercent: 3, windowDurationMins: 43200 }, rateLimitReachedType: "rate_limit_reached" } }, "x");
    expect([both?.status, both?.windows.map((w) => [w.id, w.used, w.resetsAt])]).toEqual(["rejected", [["five_hour", 0.1, null], ["window_43200m", 0.03, null]]]);
    expect([readCodexQuota({}, "x"), readCodexQuota(null, "x")]).toEqual([null, null]);
  });
});
