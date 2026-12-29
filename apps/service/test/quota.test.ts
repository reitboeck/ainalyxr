import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Connectors } from "../src/connectors.js";
import { QuotaStore } from "../src/quota.js";

const choice = { provider: "claude", model: "m", effort: null } as const;
let data = "";
let store: QuotaStore;
let connectors: Connectors;
const call = (prompt: string) => connectors.run(prompt, choice, 1);

beforeEach(async () => {
  data = await mkdtemp(join(tmpdir(), "ainalyxr-quota-"));
  store = QuotaStore.in({ AINALYXR_DATA: data });
  connectors = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } }, store);
});
afterEach(() => rm(data, { recursive: true, force: true }));

describe("the allowance is picked up with a call", () => {
  it("is unknown before the first one", async () => {
    expect(await store.get()).toBeNull();
  });
  it("is kept for the next start, without anything about the account", async () => {
    await call("BITTE KONTINGENT");
    const quota = await store.get();
    expect(quota).toMatchObject({ status: "allowed", windows: [{ id: "seven_day", used: 0.42 }] });
    expect(await QuotaStore.in({ AINALYXR_DATA: data }).get()).toEqual(quota);
    expect(Object.keys(JSON.parse(await readFile(join(data, "quota.json"), "utf8")).claude).sort()).toEqual(["at", "overage", "status", "windows"]);
  });
  it("comes from a refused call as well, and the call still fails", async () => {
    await expect(call("BITTE KONTINGENT BITTE SCHEITERN")).rejects.toThrow(/gescheitert/);
    expect(await store.get()).toMatchObject({ status: "rejected", windows: [{ used: 1 }] });
  });
  it("is unknown again after an answer that says nothing about it", async () => {
    await call("BITTE KONTINGENT");
    await call("ohne");
    expect(await store.get()).toMatchObject({ status: "silent", windows: [] });
  });
  it("stays as it was when a call fails without a word", async () => {
    await call("BITTE KONTINGENT");
    await expect(call("BITTE SCHEITERN")).rejects.toThrow();
    expect(await store.get()).toMatchObject({ status: "allowed" });
  });
  it("counts a damaged file as none", async () => {
    await writeFile(join(data, "quota.json"), "{");
    expect(await store.get()).toBeNull();
  });
  it("does not fail a call when it cannot be written", async () => {
    await writeFile(join(data, "datei"), "");
    const broken = new Connectors(connectors.targets, new QuotaStore(join(data, "datei", "quota.json")));
    expect((await broken.run("BITTE KONTINGENT", choice, 1)).text).toContain("args");
    expect(await broken.quota?.get()).toMatchObject({ status: "allowed" });
  });
});

describe("one allowance per client (section 61)", () => {
  it("keeps Claude's and Codex's apart, also across two processes sharing the file", async () => {
    const codex = { at: "2026-12-05T18:00:00.000Z", status: "allowed" as const, windows: [{ id: "seven_day", used: 0.86, resetsAt: null }], overage: false };
    const claude = { at: "2026-12-05T17:00:00.000Z", status: "allowed" as const, windows: [{ id: "five_hour", used: 0.1, resetsAt: null }], overage: false };
    store.note(codex, "codex");
    await store.get("codex"); // the write is done once the store says so
    const other = QuotaStore.in({ AINALYXR_DATA: data });
    expect(await other.get("codex")).toEqual(codex);
    other.note(claude);
    await other.get("claude");
    expect([await store.get("claude"), await store.get("codex")]).toEqual([claude, codex]);
    const file = JSON.parse(await readFile(join(data, "quota.json"), "utf8")) as Record<string, unknown>;
    expect(Object.keys(file).sort()).toEqual(["claude", "codex"]);
  });
});
