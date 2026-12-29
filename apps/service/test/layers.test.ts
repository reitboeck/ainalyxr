import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { Connectors } from "../src/connectors.js";
import { Project, type Job } from "../src/project.js";

const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
async function finished(job: Job): Promise<Job> {
  for (let i = 0; i < 200 && job.status === "running"; i++) await new Promise((r) => setTimeout(r, 50));
  return job;
}

describe("an overview's layers against the imports", () => {
  it("shows the import that contradicts the claim, also after the scope has changed, and nothing for an answer without layers", async () => {
    const root = await mkdtemp(join(tmpdir(), "ainalyxr-layers-"));
    const data = await mkdtemp(join(tmpdir(), "ainalyxr-data-"));
    try {
      await mkdir(join(root, "src/a"), { recursive: true });
      await mkdir(join(root, "src/b"), { recursive: true });
      await writeFile(join(root, "src/a/A.java"), "package a;\nimport b.B;\nclass A {} // BITTE SCHICHTEN\n");
      await writeFile(join(root, "src/b/B.java"), "package b;\n\nimport a.A;\nclass B {}\n");
      const p = await Project.open(root, client, { AINALYXR_DATA: data });
      await p.setThreat("ki-fehler");
      await p.setEnvironment({ kind: "unknown" });
      expect((await finished(p.startOverview())).status).toBe("done");
      const layers = (await p.overview())?.layers;
      expect(layers?.breaks).toEqual([{ from: "src/b/B.java", to: "src/a/A.java", line: 3, fromLayer: "unten", toLayer: "oben" }]);
      expect([layers?.crossing, layers?.unassigned]).toEqual([2, []]);
      await p.setScope({ excludedDirs: ["src/b"], extensions: [".java"] });
      expect((await p.overview())?.layers?.breaks).toHaveLength(1);

      await writeFile(join(root, "src/a/A.java"), "package a;\nimport b.B;\nclass A {}\n");
      const plain = await Project.open(root, client, { AINALYXR_DATA: data });
      await plain.setScope({ excludedDirs: [], extensions: [".java"] });
      expect((await finished(plain.startOverview())).status).toBe("done");
      expect((await plain.overview())?.layers).toBeNull();
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(data, { recursive: true, force: true });
    }
  });
});
