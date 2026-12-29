import { setting } from "./project-edit.js";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Application } from "../src/application.js";
import { runClient } from "../src/client.js";
import { stopAll } from "../src/programs.js";

const none = new URLSearchParams();

describe("the service without a web server", () => {
  it("answers the same calls and refuses the same ones", async () => {
    const home = await mkdtemp(join(tmpdir(), "ainalyxr-app-"));
    // The running client creates and removes lock directories during the second scan.
    // Keep service data outside the input tree, as in a regular review.
    const root = join(home, "project");
    try {
      await mkdir(root);
      await writeFile(join(root, "a.py"), "x = 1\n");
      const env = { AINALYXR_DATA: join(home, "data"), PATH: "", AINALYXR_CLIENT: process.execPath, AINALYXR_CLIENT_ARGS: JSON.stringify(["-e", "setTimeout(() => {}, 1500)", "--"]), AINALYXR_LMSTUDIO: "http://127.0.0.1:9" };
      const app = await Application.create(env);
      expect(await app.call("GET", "/api/project", none, {})).toBeNull();
      await expect(app.call("GET", "/api/overview", none, {})).rejects.toMatchObject({ status: 409 });
      await expect(app.call("POST", "/api/open", none, { path: 7 })).rejects.toMatchObject({ status: 400 });
      await expect(app.call("GET", "/api/irgendwas", none, {})).rejects.toMatchObject({ status: 404 });
      expect(((await app.call("POST", "/api/open", none, { path: root })) as { root: string }).root).toBe(root);
      // Opening keeps the files' hashes; the next opening compares with them (decision 81).
      expect(((await app.call("GET", "/api/project", none, {})) as { visit: { known: boolean } }).visit.known).toBe(false);
      const initial = await app.call("GET", "/api/project", none, {}) as { triage: { token: string } };
      await expect(app.call("POST", "/api/triage", none, { token: initial.triage.token })).rejects.toThrow(/Bedrohungsannahme/);
      await setting(app, "threat", "ki-fehler");
      await setting(app, "environment", { kind: "unknown" });
      const { triage } = await app.call("GET", "/api/project", none, {}) as { triage: { token: string } };
      const job = (await app.call("POST", "/api/triage", none, { token: triage.token })) as { status: string };
      expect(app.running()).toBe(1);
      // Opening another project does not end the call, so quitting still has to ask.
      const again = (await app.call("POST", "/api/open", none, { path: root })) as { visit: { known: boolean; changed: string[] } };
      expect(again.visit).toMatchObject({ known: true });
      expect(app.running()).toBe(1);
      for (let i = 0; i < 200 && job.status === "running"; i++) await new Promise((r) => setTimeout(r, 20));
      expect([job.status, app.running()]).toEqual(["failed", 0]);
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  });

  it("ends started programs when its host ends", async () => {
    const started = Date.now();
    const run = runClient("x", { command: process.execPath, leadingArgs: ["-e", "setTimeout(() => {}, 60000)", "--"], model: "m", timeoutMs: 60000 });
    const ended = expect(run).rejects.toThrow();
    await new Promise((r) => setTimeout(r, 200));
    await stopAll();
    await ended;
    expect(Date.now() - started).toBeLessThan(5000);
  });
});
