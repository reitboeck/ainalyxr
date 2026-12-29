import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setLanguage } from "@ainalyxr/core";
import { afterEach, describe, expect, it } from "vitest";
import { Application } from "../src/application.js";
import { gitState } from "../src/git.js";

const none = new URLSearchParams();

describe("the service's texts in English", () => {
  afterEach(() => setLanguage("de"));

  it("reports an empty overview scope in the selected language before starting a job", async () => {
    const base = await mkdtemp(join(tmpdir(), "ainalyxr-empty-"));
    try {
      const path = join(base, "empty");
      await mkdir(path);
      const app = await Application.create({ AINALYXR_DATA: join(base, "data"), PATH: "", AINALYXR_CLIENT: process.execPath });
      await app.call("POST", "/api/settings", none, { lang: "en" });
      await app.call("POST", "/api/open", none, { path });
      await expect(app.call("POST", "/api/overview", none, { token: (await app.call("GET", "/api/project", none, {}) as { dispatch: { overview: string } }).dispatch.overview })).rejects.toThrow("There is no source file in scope.");
      expect(await app.call("GET", "/api/jobs", none, {})).toMatchObject({ jobs: [] });
    } finally { await rm(base, { recursive: true, force: true }); }
  });

  it("says refusals, gaps and the state in the language chosen, and reads them when asked", async () => {
    const root = await mkdtemp(join(tmpdir(), "ainalyxr-i18n-"));
    try {
      await writeFile(join(root, "a.py"), "x = 1\n");
      await mkdir(join(root, "node_modules"));
      const env = { AINALYXR_DATA: join(root, "data"), PATH: "", AINALYXR_CLIENT: process.execPath, AINALYXR_LMSTUDIO: "http://127.0.0.1:9" };
      const app = await Application.create(env);
      await expect(app.call("GET", "/api/overview", none, {})).rejects.toThrow("Es ist kein Projekt geöffnet.");
      expect(await app.call("POST", "/api/settings", none, { lang: "en" })).toMatchObject({ lang: "en" });
      await expect(app.call("GET", "/api/overview", none, {})).rejects.toThrow("No project is open.");
      await expect(app.call("POST", "/api/settings", none, { lang: "fr" })).rejects.toThrow("Unknown language.");
      const opened = (await app.call("POST", "/api/open", none, { path: join(root, "a.py") }).catch((error: Error) => error.message)) as string;
      expect(opened).toBe(`Not a directory: ${join(root, "a.py")}`);
      const summary = (await app.call("POST", "/api/open", none, { path: root })) as { state: string; gaps: { path: string; reason: string }[] };
      expect(summary.state).toBe("no Git state");
      expect(summary.gaps).toEqual([{ path: "node_modules/", reason: "folder is not read without a Git state" }]);
      const { triage } = await app.call("GET", "/api/project", none, {}) as { triage: { token: string } };
      await expect(app.call("POST", "/api/triage", none, { token: triage.token })).rejects.toThrow("The threat assumption has to be set before the first question to an AI.");
      // The language is switched only without an open project (decision 47). Nothing
      // was sent, so the project is bound to no language and is said in the one set now.
      await expect(app.call("POST", "/api/settings", none, { lang: "de" })).rejects.toThrow("The language can be switched only while no project is open. Please close the project first.");
      await app.call("POST", "/api/close", none, {});
      await app.call("POST", "/api/settings", none, { lang: "de" });
      await app.call("POST", "/api/open", none, { path: root });
      const again = (await app.call("GET", "/api/project", none, {})) as { state: string; gaps: { reason: string }[] };
      expect([again.state, again.gaps[0]?.reason]).toEqual(["kein Git-Stand", "Ordner wird ohne Git-Stand nicht gelesen"]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("says a git state with its values, not a stored sentence", () => {
    setLanguage("en");
    expect(gitState({ head: "abc1234", copy: "changed" })).toBe("Commit abc1234, working copy with changes");
    setLanguage("de");
    expect(gitState({ head: "abc1234", copy: "clean" })).toBe("Commit abc1234, Arbeitskopie sauber");
  });
});
