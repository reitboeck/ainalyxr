import { describe, expect, it } from "vitest";
import type { Quota } from "../src/app/api.js";
import { quotaLine, quotaText, quotaTitle, quotaWarning, windowStates } from "../src/app/quota.js";

const now = Date.parse("2026-12-03T22:00:00Z");
const later = "2026-12-05T10:00:00Z";
const before = "2026-12-03T21:00:00Z";
const quota = (windows: Quota["windows"], more: Partial<Quota> = {}): Quota => ({ at: "2026-12-03T20:00:00Z", status: "allowed", windows, overage: false, ...more });
const week = (used: number | null, resetsAt: string | null = later) => ({ id: "seven_day", used, resetsAt });

describe("the rest of the allowance", () => {
  it("is rounded down, never up and never below nothing", () => {
    expect([0.42, 0.9, 0.994, 1, 1.07].map((used) => windowStates(quota([week(used)]), now)[0]?.left)).toEqual([58, 10, 0, 0, 0]);
  });
  it("is shown for each window", () => {
    const both = quota([{ id: "five_hour", used: 0.31, resetsAt: later }, week(0.42)]);
    // decision 79: the cell without the time, its title with it.
    expect(quotaText(both, now)).toBe("Kontingent: 5 Stunden: noch 69 % · Woche: noch 58 %");
    expect(quotaTitle(both, now)).toMatch(/^Kontingent: 5 Stunden: noch 69 % · Woche: noch 58 % \(Stand .+ Uhr\)$/);
  });
  it("is no value any more once the window has ended", () => {
    const old = quota([week(0.95, before)]);
    expect(quotaTitle(old, now)).toContain("Kontingent: Woche: seither zurückgesetzt (Stand");
    expect(quotaWarning(old, now)).toBeNull();
    expect(quotaLine("claude", old, now)).not.toContain("5 %");
  });
  it("is not made up when the client does not name it", () => {
    expect(quotaTitle(quota([week(null)]), now)).toContain("Kontingent: Woche: Anteil nicht genannt (Stand");
    expect(quotaWarning(quota([week(null)]), now)).toBeNull();
    for (const none of [null, quota([]), quota([], { status: "silent" })]) expect([quotaText(none, now), quotaTitle(none, now)]).toEqual(["Kontingent: unbekannt", "Kontingent: unbekannt"]);
  });
});

describe("the warning before a call", () => {
  it("begins at 20 percent", () => {
    expect(quotaWarning(quota([week(0.79)]), now)).toBeNull();
    expect(quotaWarning(quota([week(0.8)]), now)).toContain("Woche: nur noch 20 % übrig");
    expect(quotaWarning(quota([week(1)]), now)).toContain("Woche: nichts mehr übrig");
  });
  it("passes on what the client said, as long as one window of it lasts", () => {
    const refused = (w: Quota["windows"]) => quota(w, { status: "rejected" });
    expect(quotaWarning(refused([{ id: "five_hour", used: 0.1, resetsAt: before }, week(0.5)]), now)).toContain("abgelehnt");
    expect(quotaWarning(refused([week(1, before)]), now)).toBeNull();
    expect(quotaWarning(quota([week(null)], { status: "warning" }), now)).toContain("gewarnt");
    expect(quotaWarning(quota([week(0.1)], { overage: true }), now)).toContain("über das Kontingent hinaus");
  });
});

describe("the line in the question", () => {
  it("names the state with its time and says that tokens do not convert", () => {
    const line = quotaLine("claude", quota([week(0.42)]), now);
    expect(line).toContain("Woche: noch 58 % (neu ab");
    expect(line).toContain("lässt sich aus Token nicht errechnen");
  });
  it("says what is not known, and nothing where there is no allowance", () => {
    expect(quotaLine("claude", null, now)).toContain("noch nicht bekannt");
    expect(quotaLine("claude", quota([], { status: "silent" }), now)).toContain("nichts gemeldet");
    expect(quotaLine("claude", quota([]), now)).toContain("kein Fenster");
    // Codex is asked since section 61: its word is shown like Claude's, and its absence says how it is asked.
    expect(quotaLine("codex", quota([week(0.42)]), now)).toContain("noch 58 %");
    expect(quotaLine("codex", null, now)).toContain("fragt Codex bei „Neu suchen“");
    expect(quotaLine("lmstudio", quota([week(0.42)]), now)).toBeNull();
  });
});
