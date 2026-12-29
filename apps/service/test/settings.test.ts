import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { language, setLanguage } from "@ainalyxr/core";
import { afterEach, describe, expect, it } from "vitest";
import { Application } from "../src/application.js";
import { SettingsStore } from "../src/settings.js";

const none = new URLSearchParams();

async function inTemp(run: (dir: string) => Promise<void>): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), "ainalyxr-settings-"));
  try {
    await run(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

describe("the colour scheme in ainalyxr's settings", () => {
  afterEach(() => setLanguage("de"));

  it("starts with petrol as the system says, and keeps the language of a file from before schemes", async () => {
    await inTemp(async (dir) => {
      const path = join(dir, "settings.json");
      expect(await new SettingsStore(path).load()).toMatchObject({ lang: "de", scheme: "petrol", mode: "system", problem: null });
      await writeFile(path, `{ "lang": "en" }\n`);
      expect(await new SettingsStore(path).load()).toMatchObject({ lang: "en", scheme: "petrol", mode: "system", problem: null });
    });
  });

  it("stores a scheme without touching the language, and a language without touching the scheme", async () => {
    await inTemp(async (dir) => {
      const path = join(dir, "settings.json");
      const store = new SettingsStore(path);
      await store.choose({ lang: "en" });
      expect(await store.choose({ scheme: "violett", mode: "dunkel" })).toMatchObject({ lang: "en", scheme: "violett", mode: "dunkel" });
      // The store only stores; which language is in force is the application's (decision 47).
      expect(language()).toBe("de");
      await store.choose({ lang: "de" });
      expect(JSON.parse(await readFile(path, "utf8"))).toEqual({ lang: "de", scheme: "violett", mode: "dunkel", runLimit: null });
    });
  });

  it("names an unknown scheme as a problem, falls back for it alone and repairs nothing", async () => {
    await inTemp(async (dir) => {
      const path = join(dir, "settings.json");
      const text = `{ "lang": "en", "scheme": "orange", "mode": "hell" }\n`;
      await writeFile(path, text);
      expect(await new SettingsStore(path).load()).toMatchObject({ lang: "en", scheme: "petrol", mode: "hell", problem: "malformed" });
      expect(await readFile(path, "utf8")).toBe(text);
    });
  });

  it("refuses an unknown scheme or mode and an empty change at the service", async () => {
    await inTemp(async (dir) => {
      const app = await Application.create({ AINALYXR_DATA: join(dir, "data"), PATH: "", AINALYXR_CLIENT: process.execPath, AINALYXR_LMSTUDIO: "http://127.0.0.1:9" });
      await expect(app.call("POST", "/api/settings", none, { scheme: "orange" })).rejects.toThrow("Unbekanntes Farbschema.");
      await expect(app.call("POST", "/api/settings", none, { mode: "grau" })).rejects.toThrow("Unbekanntes Farbschema.");
      await expect(app.call("POST", "/api/settings", none, {})).rejects.toThrow("Unbekannte Sprache.");
      expect(await app.call("POST", "/api/settings", none, { scheme: "klassisch", mode: "hell" })).toMatchObject({ lang: "de", scheme: "klassisch", mode: "hell" });
      expect(await app.call("GET", "/api/settings", none, {})).toMatchObject({ scheme: "klassisch", mode: "hell" });
    });
  });
});

describe("the limit per run in ainalyxr's settings (decision 89)", () => {
  it("has none at first, stores a whole number, clears it with null, and refuses anything else", async () => {
    await inTemp(async (dir) => {
      const app = await Application.create({ AINALYXR_DATA: join(dir, "data"), PATH: "", AINALYXR_CLIENT: process.execPath, AINALYXR_LMSTUDIO: "http://127.0.0.1:9" });
      expect(await app.call("GET", "/api/settings", none, {})).toMatchObject({ runLimit: null });
      expect(await app.call("POST", "/api/settings", none, { runLimit: 500_000 })).toMatchObject({ runLimit: 500_000, scheme: "petrol" });
      await expect(app.call("POST", "/api/settings", none, { runLimit: 0 })).rejects.toThrow(/ganze Zahl von Tokens/);
      await expect(app.call("POST", "/api/settings", none, { runLimit: "viel" })).rejects.toThrow(/ganze Zahl von Tokens/);
      expect(await app.call("GET", "/api/settings", none, {})).toMatchObject({ runLimit: 500_000 });
      expect(await app.call("POST", "/api/settings", none, { runLimit: null })).toMatchObject({ runLimit: null });
    });
  });

  it("takes a stored limit that is no whole number as a problem and falls back to none", async () => {
    await inTemp(async (dir) => {
      const path = join(dir, "settings.json");
      await writeFile(path, `{ "lang": "de", "runLimit": -5 }\n`);
      expect(await new SettingsStore(path).load()).toMatchObject({ runLimit: null, problem: "malformed" });
    });
  });
});
