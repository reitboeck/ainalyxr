import { EventEmitter } from "node:events";
import { describe, expect, it } from "vitest";
import { END_SIGNALS, stopOnSignal } from "../src/programs.js";

// A host that is ended must end what it started first. The real stopping is tested in
// cancel.test.ts; here it is the order: stop, then end, and no waiting when asked twice.

describe("ending a host on a signal", () => {
  const host = () => {
    const source = new EventEmitter();
    const log: string[] = [];
    let stopped: () => void = () => undefined;
    stopOnSignal(source, (signal) => log.push(`ende ${signal}`), () => log.push("vorher"),
      () => { log.push("stoppen"); return new Promise<void>((done) => { stopped = done; }); }, () => log.push("sofort beenden"));
    return { source, log, stopped: () => stopped() };
  };
  const settled = () => new Promise((r) => setImmediate(r));

  it("stops what runs before it ends, on each signal that asks it to end", async () => {
    for (const signal of END_SIGNALS) {
      const { source, log, stopped } = host();
      source.emit(signal);
      await settled();
      // Not ended yet: the stopping has not finished.
      expect(log).toEqual(["vorher", "stoppen"]);
      stopped();
      await settled();
      expect(log).toEqual(["vorher", "stoppen", `ende ${signal}`]);
    }
  });

  it("ends at once when asked a second time, and ends what still runs instead of leaving it", async () => {
    const { source, log } = host();
    source.emit("SIGTERM");
    source.emit("SIGINT");
    await settled();
    expect(log).toEqual(["vorher", "stoppen", "sofort beenden", "ende SIGINT"]);
  });

  it("still ends when the stopping fails", async () => {
    const source = new EventEmitter();
    const log: string[] = [];
    stopOnSignal(source, (signal) => log.push(`ende ${signal}`), undefined, () => Promise.reject(new Error("kaputt")), () => undefined);
    source.emit("SIGHUP");
    await settled();
    expect(log).toEqual(["ende SIGHUP"]);
  });
});
