import { unzip } from "./unzip.js";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { compareStates, emptyReview, readReview, type StoredReview } from "@ainalyxr/core";
import { Connectors } from "../src/connectors.js";
import { Project, type Job } from "../src/project.js";
import { ProjectComments } from "../src/project-comments.js";
import { ProjectJobs } from "../src/project-jobs.js";
import { ProjectStore, projectId } from "../src/store.js";
import { readJournal, historyFile } from "../src/review-store.js";

const fault = vi.hoisted(() => ({ target: "", unreadableOnce: "" }));
vi.mock("node:fs/promises", async (original) => {
  const fs = await original<typeof import("node:fs/promises")>();
  return { ...fs, readFile: (...args: Parameters<typeof fs.readFile>) => {
    if (fault.unreadableOnce && args[0] === fault.unreadableOnce) {
      fault.unreadableOnce = "";
      return Promise.reject(new Error("read interrupted"));
    }
    return fs.readFile(...args);
  }, rename: async (from: string, to: string) => {
    if (fault.target && to.endsWith(fault.target)) throw Object.assign(new Error("disk full"), { code: "ENOSPC" });
    return fs.rename(from, to);
  } };
});

const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
let base: string, root: string, dir: string;
const open = () => Project.open(root, client, { AINALYXR_DATA: join(base, "data") });
const request = async (p: Project, operation: string) => {
  const { project, revision, basis } = await p.states();
  return { operation, revision, basis, project };
};
const close = { decide: { v: "darfnicht", reason: "Noch offen" } };
async function fixed() {
  const p = await open();
  await p.setThreat("ki-fehler");
  await p.setEnvironment({ kind: "unknown" });
  await p.importOverview({
    L1: { aussage: "Ein Lagerbuch." }, L2: [], L3: [], L4: { aussage: "Ein Ordner." }, L5: [{ komponente: "Kern", dateien: ["a.py"] }],
    L6: [], L7: { beziehungen: [], wege: [] }, L8: [], sicherheit: { stufe: "mittel", grund: "x" }, nicht_gesehen: [],
  }, { model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at: "2026-12-04T09:00:00.000Z" });
  for (const [id, value] of [["S10", "normal"], ["S11", "nicht bekannt"]]) await p.changeClassification({ answer: { id, value } });
  await p.changeClassification({ confirm: (await p.summary()).classification!.rows.map((r) => ({ id: r.id })) });
  await p.changeClassification({ fix: true });
  return p;
}

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "ainalyxr-states-"));
  root = join(base, "project");
  dir = join(base, "data", "projects", projectId(root));
  await mkdir(root);
  await writeFile(join(root, "a.py"), "only_in_source = 4078\n");
});
afterEach(async () => {
  fault.target = "";
  fault.unreadableOnce = "";
  await rm(base, { recursive: true, force: true });
});

describe("review states and history", () => {
  it("retains the last saved comparison and its date when the next publication fails", async () => {
    const first = new Date("2026-12-01T10:00:00Z");
    await (await open()).visit(first);
    await writeFile(join(root, "a.py"), "x = 2");
    const second = await open();
    fault.target = "besuch.json";
    await second.visit(new Date("2026-12-02T10:00:00Z"));
    expect((await second.summary()).visit).toMatchObject({ saveFailed: true, before: first.toISOString(), changed: ["a.py"] });
    fault.target = "";
    const third = await open();
    await third.visit();
    expect((await third.summary()).visit).toEqual({ known: true, before: first.toISOString(), changed: ["a.py"], added: [], removed: [] });
  });

  it("does not enter the client when saving the first project language fails", async () => {
    const p = await fixed();
    const before = await p.usage();
    fault.target = "project.json";
    const job = p.startOverview();
    await expect.poll(() => job.status).toBe("failed");
    expect(job).toMatchObject({ sent: false, error: expect.stringMatching(/Projektsprache/) });
    expect(p.boundLanguage).toBeNull();
    expect(await p.usage()).toEqual(before);
  });

  it("keeps the first queued job visible without binding the language during a summary", async () => {
    const p = await fixed();
    const notes = p.notes.bind(p);
    expect(p.boundLanguage).toBeNull();
    const slots = await Promise.all([client.gate.enter(undefined), client.gate.enter(undefined)]);
    let job: Job | undefined;
    vi.spyOn(p, "notes").mockImplementationOnce(async () => {
      job = p.startOverview();
      await expect.poll(() => client.gate.state.waiting).toBe(1);
      expect(JSON.parse(await readFile(join(dir, "project.json"), "utf8"))).not.toHaveProperty("lang");
      return notes();
    });
    try {
      expect((await p.summary()).jobs).toMatchObject([{ kind: "overview", status: "running" }]);
    } finally {
      if (job) p.cancel(job.id);
      slots.forEach((leave) => leave());
      if (job) await expect.poll(() => job?.status).toBe("cancelled");
    }
  });

  it("does not combine an earlier overview with a later withdrawal of classification", async () => {
    const p = await fixed(), q = await open();
    const index = ProjectComments.prototype.index;
    const hook = vi.spyOn(ProjectComments.prototype, "index").mockImplementationOnce(async function (this: ProjectComments, ...args) {
      const current = (await q.overview())!;
      await q.importOverview({ ...(current.answer as object), L1: { aussage: "Neue Aussage" } }, { ...current.run, at: "2026-12-05T12:00:00.000Z" });
      await q.changeClassification({ fix: false });
      return index.apply(this, args);
    });
    try {
      const summary = await p.summary();
      expect(summary.classification?.read.overviewAt).toBe("2026-12-05T12:00:00.000Z");
      expect(summary.classification?.fixed).toBeNull();
      expect(summary.history.basis).toBe((await q.states()).basis);
    } finally { hook.mockRestore(); }
  });

  it("detects withdrawal of classification during report assembly", async () => {
    const p = await fixed(), q = await open();
    const notes = p.notes.bind(p);
    vi.spyOn(p, "notes").mockImplementationOnce(async () => {
      await q.changeClassification({ fix: false });
      return notes();
    });
    const report = await p.report([]);
    expect(report.summary.classification?.fixed).toBeNull();
    expect(report.summary.review?.view).toBeNull();
  });

  it("detects a cycle closing during summary assembly and preserves its selection", async () => {
    const p = await fixed(), q = await open();
    await p.saveState("A");
    await p.changeCycle({ kind: "start", reference: (await p.states()).states[0]!.id });
    const selected = (await p.summary()).cycle!.active.id;
    const notes = p.notes.bind(p);
    vi.spyOn(p, "notes").mockImplementationOnce(async () => {
      await q.changeCycle({ kind: "end", reason: "Später" });
      await q.changeCycle({ kind: "start", reference: (await q.states()).states[0]!.id });
      return notes();
    });
    const view = await p.summary(selected);
    expect(view.cycleReport).toMatchObject({ cycle: { id: selected }, reason: "Später" });
    expect(view.cycle!.active.id).not.toBe(selected);
    expect(view.history.revision).toBe((await q.states()).revision);
  });

  it.each(["summary", "report"])("limits %s to a single rebuild after concurrent changes", async (kind) => {
    const p = await fixed(), q = await open();
    const notes = p.notes.bind(p);
    let writes = 0;
    vi.spyOn(p, "notes").mockImplementation(async () => {
      await q.saveState("Stand " + ++writes);
      return notes();
    });
    await expect(kind === "report" ? p.report([]) : p.summary()).rejects.toThrow(/erneut geändert/);
    expect(writes).toBe(2);
  });

  it("rebuilds with the changed scope of a second window", async () => {
    const p = await fixed(), q = await open();
    const notes = p.notes.bind(p);
    vi.spyOn(p, "notes").mockImplementationOnce(async () => {
      await q.setScope({ excludedDirs: [], extensions: [".java"] });
      return notes();
    });
    const result = await p.report([]);
    expect(result.summary.files.find((f) => f.path === "a.py")?.inScope).toBe(false);
    expect(result.summary.history.basis).toBe((await q.states()).basis);
  });

  it("can start before an overview and keeps a gap distinct from a review with no findings", async () => {
    const p = await open();
    await expect(p.saveState("   ")).rejects.toThrow(/Namen/);
    await p.saveState("  Vorher  ");
    const s = (await (await open()).states()).states[0]!;
    expect(s).toMatchObject({ name: "Vorher", classified: false, overview: false, unjudged: null, blocking: null, revision: 1 });
    const first = (await p.reviewHistory(s.id)).state!;
    expect(first.manifest.files).toMatchObject([{ path: "a.py", readable: true, selected: true }]);
    expect(JSON.stringify(first)).not.toContain("only_in_source");
    await expect(p.reviewHistory("not-a-state")).rejects.toThrow();
    await expect(p.saveState("wrong", { ...await request(p, "r"), project: "other" })).rejects.toThrow();
    expect((await p.states()).revision).toBe(1);
  });

  it("recognises another host's pending check, protects its project and excludes the marker from export", async () => {
    const p = await open();
    const store = new ProjectStore(join(base, "data"));
    const id = projectId(root);
    const check = { id: "0123456789ab", kind: "check", points: ["MA1"], group: "G2" };
    const marker = ".laufend-" + process.ppid + "-" + check.id;
    await writeFile(join(dir, marker), JSON.stringify(check));
    await p.saveState("A");
    expect((await p.states()).states[0]).toMatchObject({ pending: 1, pendingChecks: [{ points: ["MA1"], group: "G2" }] });
    await expect(store.delete(id)).rejects.toThrow();
    expect((await store.export(id)).data.includes(marker)).toBe(false);
    await rm(join(dir, marker));
    await p.saveState("B");
    expect((await p.states()).states.map((s) => s.pending)).toEqual([0, 1]);
  });

  it("distinguishes identical names and file lists, preserves earlier verdicts and the negative decision after withdrawal", async () => {
    const p = await fixed();
    await p.saveState("Abnahme");
    await p.changeReview({ verdict: { id: "MA1", v: "erfuellt" } });
    await p.saveState("Abnahme");
    const cmd = await request(p, "close");
    await Promise.all([p.changeReview(close, cmd), p.changeReview(close, cmd)]);
    await expect(p.changeReview({ decide: { v: "darfnicht", reason: "new" } }, cmd)).rejects.toThrow();
    await p.changeReview({ decide: { v: null } });
    const again = await open();
    const [closed, b, a] = (await again.states()).states;
    expect([closed?.trigger, b?.name, a?.name]).toEqual(["darfnicht", "Abnahme", "Abnahme"]);
    expect(a!.id).not.toBe(b!.id);
    const left = (await again.reviewHistory(a!.id)).state!;
    const right = (await again.reviewHistory(b!.id)).state!;
    const delta = compareStates(left, right)!;
    expect(delta.files.every((f) => f.change === "same")).toBe(true);
    expect(delta.points.find((point) => point.id === "MA1")).toMatchObject({ verdict: true, change: "same" });
    expect((await again.reviewHistory(closed!.id)).state!.result.decision?.reason).toBe("Noch offen");
    expect((await again.summary()).review?.view?.decision).toBeNull();
    expect((await readJournal(dir)).entries.map((e) => e.kind)).toEqual(["manual", "verdict", "manual", "decide", "decide"]);
  });

  it("detects stale display revisions across two project instances and does not lose either unconditional update", async () => {
    const p = await fixed(), q = await open();
    const baseRequest = await request(p, "p");
    const results = await Promise.allSettled([p.saveState("A", baseRequest), q.saveState("B", { ...baseRequest, operation: "q" })]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    await Promise.all([p.changeReview({ verdict: { id: "MA1", v: "nicht" } }), q.changeReview({ verdict: { id: "MI2", v: "erfuellt" } })]);
    expect(Object.keys((await readJournal(dir)).current.verdicts).sort()).toEqual(["MA1", "MI2"]);
    const r = await request(p, "plan");
    await q.setScope({ excludedDirs: ["x"], extensions: [] });
    await expect(p.saveState("Old", r)).rejects.toThrow();
  });

  it("does not mix a failed history read with a successful retry within the same summary", async () => {
    const p = await fixed();
    await p.changeReview({ verdict: { id: "MA1", v: "nicht" } });
    fault.unreadableOnce = join(dir, "review.json");
    const failed = await p.summary();
    expect(failed.history.error).toBeTruthy();
    expect(failed.review?.view).toBeNull();
    expect(failed.review?.error).toBeTruthy();
    const refreshed = await p.summary();
    expect(refreshed.history.error).toBeNull();
    expect(refreshed.review?.view?.points.find((r) => r.id === "MA1")?.verdict).toBe("nicht");
  });

  it("freezes the same pending checks in the closing report and its automatic state", async () => {
    const p = await fixed();
    await p.saveState("A");
    await p.changeCycle({ kind: "start", reference: (await p.states()).states[0]!.id });
    const cycleId = (await p.summary()).cycle!.active.id;
    const job = { id: "0123456789ab", points: ["MA1"], group: "G2", kind: "check", cycleId };
    // A check ends between two reads of the pending list. No later result belongs in this state.
    const pending = vi.spyOn(ProjectJobs.prototype, "pendingReview").mockResolvedValueOnce([job]).mockResolvedValue([]);
    try {
      await p.changeReview(close);
    } finally { pending.mockRestore(); }
    const last = (await readJournal(dir)).entries.at(-1)!;
    expect(last.event?.result?.running).toEqual([{ points: ["MA1"], group: "G2" }]);
    expect(last.state?.pending).toEqual([job]);
    expect((await (await open()).summary()).cycleReport?.result?.running).toEqual(last.event?.result?.running);
  });

  it("keeps a selected closure frozen while a later cycle runs and after it ends", async () => {
    const p = await fixed();
    await p.saveState("A");
    const reference = (await p.states()).states[0]!.id;
    await p.changeCycle({ kind: "start", reference });
    await p.changeReview(close);
    const frozen = (await p.summary()).cycleReport!;
    expect(frozen.end).toBe("darfnicht");
    const other = await open();
    await other.changeCycle({ kind: "start", reference });
    const live = (await p.summary()).cycleReport!;
    expect(live.end).toBeNull();
    expect(live.cycle.id).not.toBe(frozen.cycle.id);
    const past = (await p.report([], frozen.cycle.id)).summary;
    expect(past.cycleReport).toEqual(frozen);
    expect(past.cycle?.active.id).toBe(live.cycle.id);
    expect(past.review?.view?.decision).toBeNull();
    await other.changeCycle({ kind: "end", reason: "Pause" });
    expect((await p.summary()).cycleReport).toMatchObject({ end: "end", reason: "Pause" });
    expect((await p.summary(frozen.cycle.id)).cycleReport).toEqual(frozen);
    await expect(p.report([], "unknown")).rejects.toThrow();
  });

  it("rejects a stale window when the overview claims change with the same timestamp and files", async () => {
    const p = await fixed();
    const previous = await request(p, "before");
    const original = (await p.overview())!;
    await p.importOverview({ ...original.answer as object, L2: [{ funktion: "Bestand anzeigen" }] }, original.run);
    await expect(p.saveState("Old", previous)).rejects.toThrow();
    expect((await p.states()).states).toEqual([]);
    await p.saveState("New", await request(p, "after"));
  });

  it("refuses to capture when the previously saved frame is unreadable or gone", async () => {
    const p = await fixed();
    const path = join(dir, "project.json");
    await writeFile(path, "{");
    await expect(p.saveState("Damaged")).rejects.toThrow(/project.json/);
    await rm(path);
    await expect(p.changeReview(close)).rejects.toThrow(/project.json/);
    expect((await readJournal(dir)).entries).toEqual([]);
  });

  it("refuses a closing decision for bytes or paths that changed since opening", async () => {
    const p = await fixed();
    await writeFile(join(root, "b.py"), "b\n");
    await expect(p.changeReview(close)).rejects.toThrow(/b.py/);
    await rm(join(root, "b.py"));
    await writeFile(join(root, "a.py"), "changed\n");
    await expect(p.saveState("test")).rejects.toThrow(/a.py/);
    expect((await readJournal(dir)).entries).toHaveLength(0);
  });

  it("preserves evidence gaps in a legacy finding instead of binding it to current files", async () => {
    const p = await fixed();
    const old: StoredReview = { ...emptyReview(), nextFinding: 9, findings: [
      { id: "uncertain", n: 8, answerAt: "old", point: "MA1", text: "earlier", v: "stimmt", at: "before",
        places: [{ path: "a.py", lines: [1, 1], quote: "earlier", status: "ok" }] },
    ] };
    await writeFile(join(dir, "review.json"), JSON.stringify(old));
    await p.saveState("A");
    const a = (await p.reviewHistory((await p.states()).states[0]!.id)).state!;
    expect(a.assessment?.findings).toEqual([{ id: "uncertain", stale: true, earlier: true }]);
    expect(a.result.findings[0]?.cited).toBeUndefined();
    expect((await p.reviewHistory()).findings[0]?.kind).toBe("legacy");
  });

  it("writes the legacy basis before replacing a verdict and never reconstructs an older state", async () => {
    const p = await fixed();
    const old: StoredReview = { ...emptyReview(), verdicts: {
      MA1: { at: "old", files: { "a.py": "earlier" }, v: "nicht", reason: "Original", prev: null },
    }, outside: { MA1: { text: "do-not-retain", at: "then" } } };
    const path = join(dir, "review.json");
    await writeFile(path, JSON.stringify(old));
    expect((await p.states()).legacy).toBe(true);
    expect(JSON.parse(await readFile(path, "utf8"))).toEqual(old);
    await p.changeReview({ verdict: { id: "MA1", v: "erfuellt" } });
    await p.saveState("A");
    await p.changeReview({ outside: { id: "MA1", text: null } });
    await p.saveState("B");
    const { entries } = await readJournal(dir);
    expect(entries[0]).toMatchObject({ kind: "legacy", verdicts: { MA1: { v: "nicht", at: "old" } } });
    expect(entries[0]!.state).toBeUndefined();
    expect(JSON.stringify(entries)).not.toContain("do-not-retain");
    expect(entries.at(-1)?.state?.result.evidenceVersions["MA1"]).toEqual({ present: false, revision: 4 });
    const envelope = JSON.parse(await readFile(path, "utf8"));
    expect(() => readReview(envelope)).toThrow();
  });

  it("keeps a stale verdict stale across identical captures", async () => {
    const p = await fixed();
    await p.changeReview({ verdict: { id: "MI2", v: "erfuellt" } });
    await writeFile(join(root, "a.py"), "changed\n");
    const q = await open();
    await q.saveState("A");
    await q.saveState("B");
    const states = (await readJournal(dir)).entries.flatMap((e) => e.state ? [e.state] : []);
    expect(compareStates(states[0]!, states[1]!)!.points.find((p) => p.id === "MI2")).toMatchObject({
      change: "same", reasons: [{ kind: "file", path: "a.py" }],
    });
  });

  it("keeps a failed extension out of both the published history and the explicit ZIP", async () => {
    const p = await open();
    await p.saveState("before");
    const path = join(dir, "review.json"), before = await readFile(path, "utf8");
    const req = await request(p, "adopt");
    const change = { kind: "statement", id: "s", version: 1, subject: "use", certainty: "known",
      text: "PRIVATE_ORPHAN", origin: "operations" } as const;
    fault.target = "review.json";
    await expect(p.recordSupport(change, req)).rejects.toThrow(/disk full/);
    fault.target = "";
    expect(await readFile(path, "utf8")).toEqual(before);
    const reopened = await open();
    expect((await reopened.supportDetails(req)).records).toEqual([]);
    const zip = unzip((await new ProjectStore(join(base, "data")).export(projectId(root))).data);
    expect([...zip.values()].some(bytes => bytes.includes(change.text))).toBe(false);
    await reopened.recordSupport(change, req);
    expect((await p.states()).revision).toBe(req.revision + 1);
  });

  it("checks a new sharing hold before the first handover and language binding", async () => {
    const p = await fixed(), second = await open();
    const before = await p.usage();
    await second.recordSupport({ kind: "restriction", id: "hold", version: 1, recipient: null, materials: null,
      state: "unknown", reason: "pending" }, await request(second, "restrict"));
    const job = p.startOverview();
    await expect.poll(() => job.status).toBe("failed");
    expect(job).toMatchObject({ sent: false, error: expect.stringMatching(/Weitergabe/) });
    expect(p.boundLanguage).toBeNull();
    expect(await p.usage()).toEqual(before);
  });

  it("leaves neither a partial decision nor a visible orphan when publication fails", async () => {
    const p = await fixed();
    await p.saveState("before");
    const path = join(dir, "review.json");
    const before = await readFile(path, "utf8");
    fault.target = "review.json";
    await expect(p.changeReview(close)).rejects.toThrow(/disk full/);
    fault.target = "";
    expect(await readFile(path, "utf8")).toEqual(before);
    const reopened = await open();
    expect((await reopened.states()).states).toHaveLength(1);
    expect((await reopened.summary()).review?.view?.decision).toBeNull();
    await reopened.changeReview(close);
    expect((await p.states()).states).toHaveLength(2);
  });

  it("refuses an unknown journal format instead of treating it as a new project", async () => {
    const p = await open();
    const path = join(dir, "review.json");
    const data = JSON.stringify({ schema: 99, current: emptyReview(), history: [] });
    await writeFile(path, data);
    await expect(p.saveState("New")).rejects.toThrow();
    expect((await p.summary()).history.error).toBeTruthy();
    expect(await readFile(path, "utf8")).toEqual(data);
  });

  it("rejects corruption, leaves it intact and refuses a misleading export", async () => {
    const p = await fixed();
    await p.saveState("saved");
    const { history } = await readJournal(dir);
    const path = join(dir, historyFile(history[0]!.hash));
    await writeFile(path, "{}");
    await expect(p.changeReview(close)).rejects.toThrow(/Prüfverlauf/);
    expect((await p.summary()).history.error).toMatch(/Prüfverlauf/);
    expect(await readFile(path, "utf8")).toBe("{}");
    await expect(new ProjectStore(join(base, "data")).export(projectId(root))).rejects.toThrow();
    await rm(path);
    await expect(p.saveState("B")).rejects.toThrow();
  });
});

it("starts exactly once on an incomplete state and rejects stale windows, including after a restart", async () => {
  const p = await open();
  await p.saveState("A");
  const reference = (await p.states()).states[0]!.id;
  const r = await request(p, "start");
  await expect(p.changeCycle({ kind: "start", reference: "unknown" }, r)).rejects.toThrow();
  await p.changeCycle({ kind: "start", reference }, r);
  const q = await open();
  await q.changeCycle({ kind: "start", reference }, r);
  expect((await q.summary()).cycle).toMatchObject({ active: { reference }, coverage: null });
  expect((await q.states()).revision).toBe(r.revision + 1);
  await expect(q.changeCycle({ kind: "end", reason: "Pause" }, { ...r, operation: "end" })).rejects.toThrow();
  await q.changeCycle({ kind: "end", reason: "Pause" }, await request(q, "end"));
  expect((await p.summary()).cycles.at(-1)).toMatchObject({ action: { kind: "end", reason: "Pause" }, outstanding: ["?"] });
});

it("retains pending checks at closing and surfaces a missing history object everywhere", async () => {
  const p = await fixed(), store = new ProjectStore(join(base, "data"));
  await p.saveState("A");
  const reference = (await p.states()).states[0]!.id;
  await p.changeCycle({ kind: "start", reference });
  const cycleId = (await p.summary()).cycle!.active.id;
  const job = { id: "0123456789ab", points: ["MA1"], group: "G2", kind: "check", cycleId };
  const path = join(dir, ".laufend-" + process.ppid + "-" + job.id);
  await writeFile(path, JSON.stringify(job));
  await p.changeCycle({ kind: "end", reason: "Zeit" });
  await rm(path);
  const old = (await p.report([])).summary.cycleReport!;
  expect(old.result!.running).toEqual([{ points: ["MA1"], group: "G2" }]);
  const { history } = await readJournal(dir);
  await rm(join(dir, historyFile(history.at(-1)!.hash)));
  const report = await p.report([]);
  expect(report.summary.history.error).toBeTruthy();
  expect(report.summary.cycleReport).toBeNull();
  expect((await store.describe(projectId(root))).archive).toBeNull();
  await expect(store.export(projectId(root))).rejects.toThrow();
  await expect(p.changeCycle({ kind: "start", reference })).rejects.toThrow();
});
