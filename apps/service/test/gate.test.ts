import { describe, expect, it } from "vitest";
import { Gate, MODEL_CALLS_AT_ONCE } from "../src/gate.js";

const settle = () => new Promise((r) => setTimeout(r, 0));

describe("the queue of calls to a model (section 56)", () => {
  it("lets two go at once, keeps the rest in their order, and tells each its place", async () => {
    expect(MODEL_CALLS_AT_ONCE).toBe(2);
    const gate = new Gate();
    const places: Record<string, number[]> = { a: [], b: [], c: [], d: [] };
    const went: string[] = [];
    const enter = (name: string) => gate.enter(undefined, (n) => places[name]?.push(n)).then((leave) => { went.push(name); return leave; });
    const a = enter("a"); const b = enter("b"); const c = enter("c"); const d = enter("d");
    await settle();
    expect([went, gate.state]).toEqual([["a", "b"], { running: 2, waiting: 2 }]);
    expect([places.c, places.d]).toEqual([[1], [2]]);
    (await a)();
    await settle();
    expect([went, places.c, places.d]).toEqual([["a", "b", "c"], [1, 0], [2, 1]]);
    const leaveB = await b;
    leaveB(); leaveB(); // giving a place back twice frees only one
    await settle();
    expect(went).toEqual(["a", "b", "c", "d"]);
    expect(gate.state).toEqual({ running: 2, waiting: 0 });
    (await c)(); (await d)();
    expect(gate.state).toEqual({ running: 0, waiting: 0 });
  });

  it("drops a call cancelled while waiting, before anything is sent, and moves the others up", async () => {
    const gate = new Gate(1);
    const first = await gate.enter(undefined);
    const abort = new AbortController();
    const places: number[] = [];
    const waiting = gate.enter(abort.signal);
    const behind = gate.enter(undefined, (n) => places.push(n));
    abort.abort(new Error("abgebrochen"));
    await expect(waiting).rejects.toThrow("abgebrochen");
    expect(places).toEqual([2, 1]);
    first();
    const leave = await behind;
    expect(gate.state).toEqual({ running: 1, waiting: 0 });
    leave();
    // Already cancelled: it never enters.
    await expect(gate.enter(abort.signal)).rejects.toThrow("abgebrochen");
    expect(gate.state).toEqual({ running: 0, waiting: 0 });
  });
});
