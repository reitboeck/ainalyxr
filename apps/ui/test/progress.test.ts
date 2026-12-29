import { describe, expect, it } from "vitest";
import type { Job, Progress } from "../src/app/api.js";
import { JobWatch } from "../src/app/notices.js";
import { readFileSync } from "node:fs";
import { detailText, duration, MODEL_CALLS_AT_ONCE, silenceText, stepText } from "../src/app/progress.js";

const start = "2026-12-03T12:00:00.000Z";
const at = (seconds: number) => Date.parse(start) + seconds * 1000;
const job = (progress: Partial<Progress> | null, kind: Job["kind"] = "overview"): Job => ({
  id: "1", kind, target: "/p", status: "running", startedAt: start,
  ...(progress ? { progress: { phase: "antwort", live: true, since: start, chars: 0, key: null, files: 0, lastFile: null, line: null, lines: null, ...progress } } : {}),
});

describe("progress of a running call", () => {
  it("shows the elapsed time, also beyond an hour and never below zero", () => {
    expect([duration(start, at(7)), duration(start, at(131)), duration(start, at(3725)), duration(start, at(-5))]).toEqual(["0:07", "2:11", "1:02:05", "0:00"]);
  });
  it("names the step and the section being written", () => {
    expect(stepText(job({ phase: "begonnen" }))).toBe("Das Modell arbeitet, noch kein Text");
    expect(stepText(job({ key: "L5" }))).toBe("Die Antwort entsteht: Komponenten");
    expect(stepText(job({ key: null }))).toBe("Die Antwort entsteht");
    expect(stepText(job(null))).toBe("Läuft");
  });
  it("says so when the provider reports nothing before the end", () => {
    expect(stepText(job({ phase: "uebergeben", live: false }))).toContain("erst mit der fertigen Antwort");
    expect(silenceText(job({ phase: "uebergeben", live: false }), at(900))).toBe("");
  });
  it("names what was named, and claims no percentage", () => {
    expect(detailText(job({ files: 2, lastFile: "src/a.ts", chars: 1234 }))).toBe("2 Dateien genannt, zuletzt src/a.ts · 1.234 Zeichen");
    expect(detailText(job({ line: 126, lines: 154, chars: 9 }, "explain"))).toBe("bei Zeile 126 von 154 · 9 Zeichen");
    expect(detailText(job({ phase: "begonnen", chars: 5 }))).toBe("");
  });
  it("names a silence, so that the moving bar does not look like work", () => {
    expect(silenceText(job({}), at(19))).toBe("");
    expect(silenceText(job({}), at(75))).toBe("seit 1:15 keine Meldung vom Agenten");
    expect(silenceText(job({ phase: "pruefen" }), at(75))).toBe("");
  });
});

describe("asking for the whole state", () => {
  it("is needed only when a call has ended that was not handled yet", () => {
    const watch = new JobWatch();
    const running = job({});
    watch.begin([running]);
    expect(watch.ended([running])).toBe(false);
    expect(watch.ended([{ ...running, status: "done" }])).toBe(true);
    watch.observe([{ ...running, status: "done" }]);
    expect(watch.ended([{ ...running, status: "done" }])).toBe(false);
  });
});

describe("a call waiting for a free place (section 56)", () => {
  it("says it waits, its place, that nothing is sent yet, and is never called silent", () => {
    expect(stepText(job({ phase: "wartet", queue: 3 }))).toBe("Wartet, bis ein Platz frei ist; noch nichts gesendet (Platz 3 in der Schlange)");
    expect(silenceText(job({ phase: "wartet", queue: 1 }), at(600))).toBe("");
  });

  it("names the same number of calls at once as the service's queue", () => {
    const gate = readFileSync(new URL("../../service/src/gate.ts", import.meta.url), "utf8");
    expect(/MODEL_CALLS_AT_ONCE = (\d+);/.exec(gate)?.[1]).toBe(String(MODEL_CALLS_AT_ONCE));
  });
});
