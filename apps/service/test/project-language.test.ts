import { setting } from "./project-edit.js";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { language, setLanguage } from "@ainalyxr/core";
import { afterEach, describe, expect, it } from "vitest";
import { Application } from "../src/application.js";
import { earliestRunLanguage } from "../src/project.js";

// decision 47: the language is switched only while no project is open, a project is
// bound to the language of its first call to a model, and an opened project is shown in it.

const none = new URLSearchParams();

async function inTemp(run: (dir: string) => Promise<void>): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), "ainalyxr-lang-"));
  try {
    await run(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function finished(app: Application, id: string): Promise<{ status: string }> {
  for (let i = 0; i < 200; i++) {
    const job = (await app.call("GET", "/api/job", new URLSearchParams({ id }), {})) as { status: string };
    if (job.status !== "running") return job;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error("the call did not end");
}

const environment = (dir: string) => ({
  AINALYXR_DATA: join(dir, "data"), PATH: "", AINALYXR_CLIENT: process.execPath,
  AINALYXR_CLIENT_ARGS: JSON.stringify([resolve(import.meta.dirname, "stand-in.mjs")]), AINALYXR_LMSTUDIO: "http://127.0.0.1:9",
});

describe("the language of a project", () => {
  afterEach(() => setLanguage("de"));

  it("switches only without an open project, binds with the first call and shows the project in its language", async () => {
    await inTemp(async (dir) => {
      const root = join(dir, "projekt");
      await mkdir(join(root, "src"), { recursive: true });
      await writeFile(join(root, "src", "A.java"), "class A {}\n");
      const app = await Application.create(environment(dir));

      // Without a project the switch is free.
      expect(await app.call("POST", "/api/settings", none, { lang: "en" })).toMatchObject({ lang: "en", chosen: "en", projectLang: null, projectOpen: false });
      const opened = (await app.call("POST", "/api/open", none, { path: root })) as { lang: { shown: string; bound: string | null } };
      // Nothing has been sent yet: the project is not bound and is shown in the chosen language.
      expect(opened.lang).toEqual({ shown: "en", bound: null });
      await expect(app.call("POST", "/api/settings", none, { lang: "de" })).rejects.toMatchObject({ status: 409 });
      // A colour scheme may still be changed; the language stays.
      expect(await app.call("POST", "/api/settings", none, { scheme: "blau" })).toMatchObject({ lang: "en", scheme: "blau", projectOpen: true });

      await setting(app, "threat", "ki-fehler");
      await setting(app, "environment", { kind: "unknown" });
      const { triage } = await app.call("GET", "/api/project", none, {}) as { triage: { token: string } };
      const job = (await app.call("POST", "/api/triage", none, { token: triage.token })) as { id: string };
      expect((await finished(app, job.id)).status).toBe("done");
      const [id] = await readdir(join(dir, "data", "projects"));
      expect(JSON.parse(await readFile(join(dir, "data", "projects", id ?? "", "project.json"), "utf8"))).toMatchObject({ lang: "en" });

      // Closing returns to the chosen language.
      expect(await app.call("POST", "/api/close", none, {})).toEqual({ closed: true, lang: "en" });
      expect(await app.call("GET", "/api/project", none, {})).toBeNull();
      await app.call("POST", "/api/settings", none, { lang: "de" });
      expect(language()).toBe("de");

      // Opened again, the project is shown in English although German is chosen; the settings say both.
      const again = (await app.call("POST", "/api/open", none, { path: root })) as { lang: { shown: string; bound: string | null } };
      expect(again.lang).toEqual({ shown: "en", bound: "en" });
      expect(language()).toBe("en");
      expect(await app.call("GET", "/api/settings", none, {})).toMatchObject({ lang: "en", chosen: "de", projectLang: "en", projectOpen: true });

      await app.call("POST", "/api/close", none, {});
      expect(language()).toBe("de");
    });
  });

  it("refuses to close while a call runs", async () => {
    await inTemp(async (dir) => {
      const root = join(dir, "projekt");
      await mkdir(root);
      await writeFile(join(root, "a.py"), "x = 1\n");
      const app = await Application.create({ ...environment(dir), AINALYXR_CLIENT_ARGS: JSON.stringify(["-e", "setTimeout(() => {}, 1500)", "--"]) });
      await app.call("POST", "/api/open", none, { path: root });
      await setting(app, "threat", "ki-fehler");
      await setting(app, "environment", { kind: "unknown" });
      const { triage } = await app.call("GET", "/api/project", none, {}) as { triage: { token: string } };
      const job = (await app.call("POST", "/api/triage", none, { token: triage.token })) as { id: string };
      await expect(app.call("POST", "/api/close", none, {})).rejects.toMatchObject({ status: 409 });
      await app.call("POST", "/api/cancel", none, { id: job.id });
      await finished(app, job.id);
      expect(await app.call("POST", "/api/close", none, {})).toMatchObject({ closed: true });
    });
  });

  it("binds a project stored before the binding to the language of its earliest call", async () => {
    await inTemp(async (dir) => {
      expect(await earliestRunLanguage(dir)).toBeNull();
      const run = (at: string, lang?: string) => ({ model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at, ...(lang ? { lang } : {}) });
      await mkdir(join(dir, "files"));
      await writeFile(join(dir, "plan.json"), JSON.stringify({ answer: {}, run: run("2026-12-02T10:00:00Z", "en") }));
      // Older and without a language: German, as everything before languages existed.
      await writeFile(join(dir, "files", "x.json"), JSON.stringify({ path: "a", run: run("2026-12-01T10:00:00Z") }));
      await writeFile(join(dir, "kaputt.json"), "{");
      expect(await earliestRunLanguage(dir)).toBe("de");
      await rm(join(dir, "files", "x.json"));
      expect(await earliestRunLanguage(dir)).toBe("en");
    });
  });
});
