/** Optional acceptance run with invented records. Timings are observations, never test thresholds. */
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { emptyReview, type StoredFinding } from "@ainalyxr/core";
import { Project } from "../dist/project.js";
import { Connectors } from "../dist/connectors.js";
import { projectId } from "../dist/store.js";

const temp = await mkdtemp(join(tmpdir(), "ainalyxr-volume-"));
const root = join(temp, "project");
const data = join(temp, "data");
const open = () => Project.open(root, new Connectors({ client: { command: process.execPath, leadingArgs: [join(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } }), { AINALYXR_DATA: data });
const entries = 3000;
const states = 16;
try {
  await mkdir(root);
  await writeFile(join(root, "a.py"), "example = 1\n");
  const p = await open();
  await p.setThreat("ki-fehler");
  await p.setEnvironment({ kind: "unknown" });
  const at = "2026-12-04T09:00:00.000Z";
  await p.importOverview({
    L1: { aussage: "Lager" }, L2: [], L3: [], L4: { aussage: "Ein Ordner" }, L5: [{ komponente: "Kern", dateien: ["a.py"] }],
    L6: [], L7: { beziehungen: [], wege: [] }, L8: [], sicherheit: { stufe: "mittel", grund: "x" }, nicht_gesehen: [],
  }, { model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at });
  for (const [id, value] of [["S10", "normal"], ["S11", "nicht bekannt"]]) await p.changeClassification({ answer: { id, value } });
  await p.changeClassification({ confirm: (await p.summary()).classification!.rows.map(({ id }) => ({ id })) });
  await p.changeClassification({ fix: true });
  const findings = Array.from({ length: entries }, (_, n): StoredFinding => ({
    id: "f" + n, point: "MA1", n: n + 1, v: "stimmt", at, answerAt: at, text: "Hinweis",
    places: [{ path: "a.py", lines: [1, 1], quote: "example = 1", status: "ok" }],
  }));
  await writeFile(join(data, "projects", projectId(root), "review.json"),
    JSON.stringify({ ...emptyReview(), findings, nextFinding: entries + 1 }));
  for (let n = 0; n < states; n++) await p.saveState("Stand " + n);
  const h = await p.states();
  assert.equal(h.states.length, states);
  const reference = h.states.at(-1)!.id;
  await p.changeCycle({ kind: "start", reference });
  const other = await open();
  const elapsed: number[] = [];
  for (let n = 0; n < 3; n++) {
    const start = performance.now();
    const result = await other.summary();
    elapsed.push(Math.round(performance.now() - start));
    assert.deepEqual(result.cycleReport?.result?.counts, { previous: entries, fresh: 0, pending: 0, observations: entries });
    assert.equal(result.cycle?.findings.length, entries);
  }
  await other.changeCycle({ kind: "end", reason: "Test" });
  const report = await p.report([]);
  assert.equal(report.summary.cycleReport?.result?.findings.at(-1)?.n, entries);
  assert.equal((await p.reviewHistory(reference)).findings.length, entries);
  console.log({ states, entries, summaryMs: elapsed, peakMiB: Math.round(process.resourceUsage().maxRSS / 1024) });
} finally {
  await rm(temp, { recursive: true, force: true });
}
