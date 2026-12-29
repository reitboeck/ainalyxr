/** Run explicitly with a separately built pre-history version of the service. */
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const previous = process.argv[2];
if (!previous) throw new Error("Pass the root of the separately built checkout.");
const temp = await mkdtemp(join(tmpdir(), "ainalyxr-upgrade-"));
const root = join(temp, "project");
const env = { AINALYXR_DATA: join(temp, "data") };
async function open(base: string) {
  const dist = resolve(base, "apps/service/dist");
  const { Project } = await import(pathToFileURL(join(dist, "project.js")).href) as typeof import("../src/project.js");
  const { Connectors } = await import(pathToFileURL(join(dist, "connectors.js")).href) as typeof import("../src/connectors.js");
  const client = new Connectors({ client: { command: process.execPath,
    leadingArgs: [resolve(base, "apps/service/test/stand-in.mjs")], model: "m", timeoutMs: 20000 } });
  return Project.open(root, client, env);
}

const current = resolve(import.meta.dirname, "../../..");
try {
  await mkdir(root);
  await writeFile(join(root, "a.py"), "invented = 1\n");
  const old = await open(previous);
  await old.setThreat("ki-fehler");
  await old.setEnvironment({ kind: "unknown" });
  await old.importOverview({
    L1: { aussage: "Lager" }, L2: [], L3: [], L4: { aussage: "Ein Ordner" }, L5: [{ komponente: "Kern", dateien: ["a.py"] }],
    L6: [], L7: { beziehungen: [], wege: [] }, L8: [], sicherheit: { stufe: "mittel", grund: "x" }, nicht_gesehen: [],
  }, { model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at: "2026-12-04T09:00:00.000Z" });
  for (const [id, value] of [["S10", "normal"], ["S11", "nicht bekannt"]]) await old.changeClassification({ answer: { id, value } });
  await old.changeClassification({ confirm: (await old.summary()).classification!.rows.map(({ id }) => ({ id })) });
  await old.changeClassification({ fix: true });
  const job = await old.startCheck(["MA1"]);
  assert(!Array.isArray(job), "the small fixture must fit in one call");
  for (let i = 0; i < 400 && job.status === "running"; i++) await new Promise((done) => setTimeout(done, 50));
  assert.equal(job.status, "done");
  const first = (await old.summary()).review!.view!.findings[0]!;
  await old.changeReview({ finding: { id: first.id, v: "stimmt" } });
  await old.changeReview({ decide: { v: "darfnicht", reason: "A" } });
  const modern = await open(current);
  const state = await modern.states();
  const file = join(env.AINALYXR_DATA, "projects", state.project, "review.json");
  const before = await readFile(file, "utf8");
  assert.equal(state.legacy, true);
  assert.equal((await modern.summary()).review!.view!.decision?.reason, "A");
  assert.equal(await readFile(file, "utf8"), before);
  await modern.saveState("B");
  const after = await readFile(file, "utf8");
  assert.deepEqual((await modern.challengeAsk(first.id)).files, ["a.py"]);
  const migrated = await modern.reviewHistory();
  assert.equal(migrated.findings[0]?.kind, "legacy");
  assert.equal(migrated.findings[0]?.finding.id, first.id);
  assert.equal(migrated.findings[0]?.finding.v, "stimmt");
  for (const older of [old, await open(previous)]) {
    assert.ok((await older.summary()).review?.error);
    await assert.rejects(older.changeReview({ decide: { v: null } }));
    assert.equal(await readFile(file, "utf8"), after);
  }
  const again = await open(current);
  assert.equal((await again.states()).states[0]?.revision, 2);
  assert.equal((await again.summary()).review!.view!.decision?.reason, "A");
  console.log("Upgrade, preserved finding and judgement, old writer refusal and reopening passed");
} finally {
  await rm(temp, { recursive: true, force: true });
}
