import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { HeldRunView, Job } from "../src/app/api.js";
import { endText } from "../src/app/layout.js";
import { nextNotices } from "../src/app/notices.js";
import { callsWithin, heldRunLines, limitLines, limitText, parseLimit, RUN_LIMIT_MAX } from "../src/app/run-limit.js";

describe("the limit of a run as typed (decision 89)", () => {
  it("takes empty as none, digits with thousands separators as a number, and nothing else", () => {
    expect(parseLimit("")).toBeNull();
    expect(parseLimit("  ")).toBeNull();
    expect(parseLimit("500000")).toBe(500_000);
    expect(parseLimit("500.000")).toBe(500_000);
    expect(parseLimit("1 200 000")).toBe(1_200_000);
    expect(parseLimit("2,000,000")).toBe(2_000_000);
    for (const bad of ["0", "-5", "1.5", "50.00", "viel", "5e5", String(RUN_LIMIT_MAX + 1)]) expect(parseLimit(bad)).toBeUndefined();
    expect(limitText(null)).toBe("");
    expect(limitText(500_000)).toBe("500000");
  });

  it("counts the calls that leave by the estimate, in their order, and none after the first that would not", () => {
    expect(callsWithin(null, [100, 100, 100])).toBe(3);
    expect(callsWithin(250, [100, 100, 100])).toBe(2);
    expect(callsWithin(300, [100, 100, 100])).toBe(3);
    expect(callsWithin(150, [100, 10, 100])).toBe(2);
    expect(callsWithin(50, [100, 10])).toBe(0);
  });

  it("refuses sending for a limit that is no number or below the first call, and says how far it reaches", () => {
    expect(limitLines("viel", [100, 100]).bad).toMatch(/ganze Zahl/);
    expect(limitLines("50", [100, 100]).bad).toMatch(/unter der Schätzung des ersten Aufrufs/);
    expect(limitLines("150", [100, 100])).toEqual({ lines: ["Nach der Schätzung gehen 1 von 2 Aufrufen hinaus, dann hält der Lauf an. Der echte Verbrauch kann davon abweichen."], bad: null });
    expect(limitLines("", [100, 100])).toEqual({ lines: ["Ohne Grenze gehen alle 2 Aufrufe hinaus."], bad: null });
  });

  it("mirrors the largest limit of the service", async () => {
    const core = await readFile(resolve(import.meta.dirname, "../../../packages/core/src/runs.ts"), "utf8");
    expect(core).toContain(`export const RUN_LIMIT_MAX = ${RUN_LIMIT_MAX.toLocaleString("en-US").replace(/,/g, "_")};`);
  });
});

describe("a stopped run on the start page", () => {
  const run: HeldRunView = {
    id: "r1", kind: "part", at: "2026-12-07T10:00:00.000Z", limit: 500_000, targets: 4, done: ["A"], stopped: ["B", "C", "D"],
    spent: { reported: 130_000, estimated: 0 }, choice: { provider: "claude", model: "m", effort: null }, rest: ["B", "C", "D"], changes: [], resumable: true,
  };
  const label = (name: string) => `Teil ${name}`;

  it("says where it stopped, what it spent and what is left", () => {
    const lines = heldRunLines(run, "Claude M", label);
    expect(lines[0]).toMatch(/^Projektüberblicke der Teile: angehalten am .* an der Grenze von 500k Tokens; 1 von 4 Aufrufen gespeichert\.$/);
    expect(lines).toContain("Verbraucht: 130k Tokens, wie die Anbieter sie gemeldet haben.");
    expect(lines).toContain("Nicht gesendet: Teil B, Teil C, Teil D.");
    expect(lines).toContain("Noch ohne aktuellen Projektüberblick: Teil B, Teil C, Teil D.");
  });

  it("names an estimate apart, what changed, and that a summary is started anew", () => {
    expect(heldRunLines({ ...run, spent: { reported: 1000, estimated: 2000 } }, "M", label)[1]).toContain("dazu 2k geschätzt für Aufrufe ohne Meldung");
    expect(heldRunLines({ ...run, changes: ["unbelegt"], resumable: false }, "M", label).at(-1)).toMatch(/keinen Nachweis/);
    expect(heldRunLines({ ...run, changes: ["material"], resumable: false }, "M", label).at(-1)).toMatch(/Prüfmaßstab/);
    expect(heldRunLines({ ...run, changes: ["stand", "prompt"], resumable: false }, "M", label).at(-1)).toBe("Fortsetzen geht nicht, seit dem Lauf hat sich geändert: der Stand der Dateien oder der Umfang, der Prompt. Starte neu.");
    expect(heldRunLines({ ...run, kind: "synthesis", resumable: false }, "M", label).at(-1)).toMatch(/wird nicht fortgesetzt, sondern neu gestartet/);
  });
});

describe("calls the limit kept back", () => {
  const job = (id: string, target: string, status: Job["status"]): Job => ({ id, kind: "part", target, status, startedAt: "2026-12-07T10:00:00.000Z", sent: false, run: "r1" });

  it("share one notice that says nothing was sent, which goes once they are done after all", () => {
    const notices = nextNotices([], [job("1", "B", "stopped"), job("2", "C", "stopped")]);
    expect(notices).toHaveLength(1);
    expect(notices[0]?.text).toMatch(/^Grenze des Laufs erreicht\. Nicht gesendet: .*B.*C.*Angehaltene Läufe/);
    expect(nextNotices(notices, [job("3", "B", "done"), job("4", "C", "done")])).toEqual([]);
  });

  it("are listed as stopped, not as failed or cancelled", () => {
    expect(endText(job("1", "B", "stopped"))).toMatch(/^an der Grenze des Laufs angehalten, nichts gesendet · gestartet um/);
  });
});
