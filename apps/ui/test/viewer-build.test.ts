import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkViewer } from "../scripts/check-viewer.mjs";

const editor = createRequire(import.meta.url).resolve("monaco-editor/editor");
const dist = dirname(createRequire(editor).resolve("dompurify"));
const installed = join(dist, "purify.es.mjs");
const embedded = join(dirname(editor), "base/browser/dompurify/dompurify.js");
const licence = readFileSync(join(dist, "../LICENSE"), "utf8").replaceAll("\r\n", "\n");
const notices = "\nPackage: dompurify\n" + licence;
const outputs = (...files: string[]) => ({
  viewer: { inputs: Object.fromEntries(files.map(file => [file, { bytesInOutput: 1 }])) },
});

describe("viewer build evidence", () => {
  it("accepts only the installed DOMPurify module, even with multiple build outputs", () => {
    const ok = outputs(installed);
    expect(() => checkViewer(ok, notices)).not.toThrow();
    for (const bad of [outputs(), outputs(embedded), { ...ok, worker: outputs(embedded).viewer }]) {
      expect(() => checkViewer(bad, notices)).toThrow(/installed DOMPurify/);
    }
  });

  it("requires the actual licence under the contributing package's own heading", () => {
    for (const bad of ["", "\nPackage: dompurify\nApache-2.0\nPackage: rxjs\n" + licence]) {
      expect(() => checkViewer(outputs(installed), bad)).toThrow(/Incomplete licence/);
    }
    expect(() => checkViewer(outputs(installed, "node_modules/@example/other/view.js"), notices)).toThrow(/@example\/other/);
  });
});
