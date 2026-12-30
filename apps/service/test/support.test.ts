import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyReview, type ReportSection, type ReviewBasis, type SupportChange } from "@ainalyxr/core";
import { Application } from "../src/application.js";
import { Project } from "../src/project.js";
import { Connectors } from "../src/connectors.js";
import { readJournal, historyFile } from "../src/review-store.js";
import { projectId, ProjectStore } from "../src/store.js";
import { unzip } from "./unzip.js";

const client = new Connectors({ client: { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 } });
const statement = { kind: "statement", id: "a1", version: 1, text: "PRIVATE_INFORMATION", subject: "use", certainty: "assumed", origin: "operations" } satisfies SupportChange;
const question = { kind: "question", id: "q1", version: 1, text: "PRIVATE_QUESTION", occasion: "reason", expertise: "operations",
  expected: "protocol", targets: [{ key: "key", kind: "classification", id: "S5", decisive: true }] } satisfies SupportChange;
const release = { kind: "release", question: { id: "q1", version: 1 }, wording: "PUBLIC_WORDING" } satisfies SupportChange;
const none = new URLSearchParams();
let base: string, dir: string, root: string, path: string, app: Application, p: Project;
const basis = async (): Promise<ReviewBasis> => {
  const { project, revision, basis } = await p.states();
  return { project, revision, basis };
};
const add = async (change: SupportChange, operation: string) => p.recordSupport(change, { ...await basis(), operation });
const report = () => app.call("GET", "/api/report", none, {}) as Promise<ReportSection>;

const environment = () => ({ AINALYXR_DATA: join(base, "data"), PATH: "", AINALYXR_CLIENT: process.execPath, AINALYXR_LMSTUDIO: "http://127.0.0.1:9" });

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "ainalyxr-support-"));
  root = join(base, "sample");
  await mkdir(root);
  await writeFile(join(root, "a.py"), "only_in_source = 4078\n");
  const env = environment();
  app = await Application.create(env);
  await app.call("POST", "/api/open", none, { path: root });
  p = await Project.open(root, client, env);
  dir = join(base, "data", "projects", projectId(root));
  path = join(dir, "review.json");
});
afterEach(async () => { await rm(base, { recursive: true, force: true }); });

describe("journal extensions across local hosts", () => {
  it("reads legacy and schema 2 without rewriting and migrates only a confirmed change", async () => {
    const legacy = JSON.stringify(emptyReview());
    await writeFile(path, legacy);
    expect((await p.states()).legacy).toBe(true);
    expect(await readFile(path, "utf8")).toBe(legacy);
    await p.saveState("before");
    const previous = await readFile(path, "utf8");
    expect(JSON.parse(previous).schema).toBe(2);
    const old = await readJournal(dir);
    expect(old.entries.map(e => e.kind)).toEqual(["legacy", "manual"]);
    await expect(p.recordSupport(statement, { ...await basis(), operation: "op", basis: "wrong" })).rejects.toThrow();
    expect(await readFile(path, "utf8")).toBe(previous);
    await add(statement, "ok");
    await p.saveState("after");
    expect(JSON.parse(await readFile(path, "utf8")).schema).toBe(3);
    const next = await readJournal(dir);
    expect(next.history.slice(0, 2)).toEqual(old.history);
    expect(next.entries.map(e => e.kind)).toEqual(["legacy", "manual", "support", "manual"]);
    expect(JSON.stringify(next)).not.toContain("PRIVATE");
    expect((await p.summary()).support?.statements).toBe(1);
  });

  it("handles identical retries, conflicts and independent updates before classification", async () => {
    const req = { ...await basis(), operation: "request" };
    await Promise.all([p.recordSupport(statement, req), p.recordSupport(statement, req)]);
    await expect(p.recordSupport(question, req)).rejects.toThrow();
    await expect(p.recordSupport(question, { ...req, operation: "changed" })).rejects.toThrow();
    await add(question, "other");
    await p.recordSupport(statement, req);
    expect((await basis()).revision).toBe(2);
    await expect(app.call("POST", "/api/support/details", none, req)).rejects.toThrow();
    await expect(app.call("POST", "/api/support/details", none, { ...await basis(), project: "other" })).rejects.toThrow();
    const details = await app.call("POST", "/api/support/details", none, { ...await basis() });
    expect(details).toMatchObject({ records: [{ change: statement }, { change: question }] });
    await expect(app.call("POST", "/api/support", none, { ...req, change: statement })).rejects.toThrow();
    await expect(add({ ...statement, version: 3 }, "bad")).rejects.toThrow();
    expect((await basis()).revision).toBe(2);
  });

  it("keeps texts out of summaries, histories and prompts, includes published details only in ZIP", async () => {
    await p.saveState("before");
    await add(statement, "statement");
    await add(question, "question");
    await add(release, "release");
    await p.saveState("after");
    const s = await p.summary();
    expect(s.support).toMatchObject({ questions: 1, statements: 1, open: 1, decisive: 1 });
    expect(JSON.stringify(s)).not.toMatch(/PRIVATE|PUBLIC_WORDING/);
    const [later, earlier] = s.history.states;
    expect((await p.reviewHistory(earlier!.id)).effects).toBeUndefined();
    expect((await p.reviewHistory(later!.id)).effects?.[0]?.targets[0]?.id).toBe("S5");
    expect(JSON.stringify(await p.reviewHistory())).not.toMatch(/PRIVATE|PUBLIC_WORDING/);
    const result = await report();
    expect(result.questions.current[0]?.wording).toBe(release.wording);
    expect(JSON.stringify(result)).not.toMatch(/PRIVATE|only_in_source/);
    expect(JSON.stringify(result.prompts)).not.toContain("PUBLIC_WORDING");
    await writeFile(join(dir, historyFile("a".repeat(64))), "UNPUBLISHED");
    await writeFile(join(dir, "review.json.neu"), "DRAFT");
    const zip = unzip((await new ProjectStore(join(base, "data")).export(projectId(root))).data);
    const content = [...zip.values()].map(b => b.toString("utf8")).join("");
    expect(content).toContain(statement.text);
    expect(content).toContain(question.text);
    expect(content).not.toMatch(/DRAFT|UNPUBLISHED|only_in_source/);
  });

  it("keeps statements, private questions and approved summaries out of an actual stand-in prompt", async () => {
    await p.setThreat("ki-fehler");
    await p.setEnvironment({ kind: "unknown" });
    await add(statement, "statement");
    await add(question, "question");
    await add(release, "release");
    const run = vi.spyOn(client, "run");
    try {
      const job = p.startOverview();
      await expect.poll(() => job.status, { timeout: 10000 }).toBe("done");
      expect(run).toHaveBeenCalledOnce();
      const prompt = run.mock.calls[0]![0];
      expect(prompt).toContain("only_in_source");
      expect(prompt).not.toMatch(/PRIVATE|PUBLIC_WORDING/);
    } finally { run.mockRestore(); }
  });

  it("admits only one of two different changes based on the same legacy revision", async () => {
    await writeFile(path, JSON.stringify(emptyReview()));
    const other = await Project.open(root, client, { AINALYXR_DATA: join(base, "data") });
    const h = await basis();
    const results = await Promise.allSettled([
      p.recordSupport(statement, { ...h, operation: "one" }),
      other.recordSupport(question, { ...h, operation: "two" }),
    ]);
    expect(results.filter(result => result.status === "fulfilled")).toHaveLength(1);
    expect((await readJournal(dir)).entries.map(e => e.kind)).toEqual(["legacy", "support"]);
    expect((await p.supportDetails(await basis())).records).toHaveLength(1);
  });

  it("requires a fresh print request even if a concurrent note edit leaves the journal revision unchanged", async () => {
    const h = await basis();
    const notes = Project.prototype.notes;
    const hook = vi.spyOn(Project.prototype, "notes").mockImplementationOnce(async function (this: Project) {
      await p.changeNotes({ add: { anchor: { kind: "project" }, text: "Added during report preparation" } });
      return notes.call(this);
    });
    try {
      const rebuilt = await report();
      expect(rebuilt.summary.rebuiltFrom).toEqual(h);
      expect(rebuilt.summary.history).toMatchObject(h);
      expect(rebuilt.printCheck).toBeNull();
      const fresh = await report();
      expect(fresh.printCheck).toBeTruthy();
      await expect(app.call("POST", "/api/report/check", none, { ...fresh.printCheck })).resolves.toEqual({ root });
    } finally { hook.mockRestore(); }
  });

  it("checks a new report against the exact selection and the latest release before printing", async () => {
    await add(question, "question");
    await add(release, "release");
    const { printCheck } = await report();
    const check = (args: object | null) => app.call("POST", "/api/report/check", none, { ...args });
    await expect(check(printCheck)).resolves.toEqual({ root });
    await expect(check({ ...printCheck, files: ["a.py"] })).rejects.toThrow();
    await expect(check({ ...printCheck, cycle: "other" })).rejects.toThrow();
    await expect(check({ ...printCheck, token: "" })).rejects.toThrow();
    const h = await basis();
    await add({ ...release, wording: null }, "withdraw");
    await expect(check(printCheck)).rejects.toThrow();
    await expect(app.call("POST", "/api/support/output", none, { ...h, cycle: null })).rejects.toThrow();
    const latest = await report();
    expect(latest.questions.current[0]).toMatchObject({ wording: null, targets: [{ id: "S5" }] });
    expect(JSON.stringify(latest)).not.toContain("PUBLIC_WORDING");
    await expect(check(latest.printCheck)).resolves.toEqual({ root });
  });

  it("retains the old cycle's effects and checks today's release when the question has changed", async () => {
    await add(question, "question");
    await p.saveState("base");
    await p.changeCycle({ kind: "start", reference: (await p.states()).states[0]!.id });
    const cycle = (await p.summary()).cycle!.active.id;
    await p.changeCycle({ kind: "end", reason: "finished" });
    await add(release, "release");
    await add({ ...question, version: 2, text: "PRIVATE_NEW" }, "replacement");
    const output = await p.questionOutput(await basis(), cycle);
    expect(output.current[0]?.wording).toBeNull();
    expect(output.cycle[0]?.wording).toBe("PUBLIC_WORDING");
    await add({ ...release, wording: null }, "withdraw");
    const result = await p.report([], cycle);
    expect(result.questions.cycle[0]?.wording).toBeNull();
    expect(JSON.stringify(result)).not.toMatch(/PRIVATE|PUBLIC_WORDING/);
  });

  it("never treats an unreadable support object as empty or overwrites it", async () => {
    await add(question, "question");
    const before = await readFile(path, "utf8"), req = { ...await basis(), operation: "later" };
    const object = join(dir, historyFile((await readJournal(dir)).history[0]!.hash));
    await writeFile(object, "{}");
    const s = await p.summary();
    expect(s.history.error).toBeTruthy();
    expect((await report()).questions.error).toBeTruthy();
    await expect(p.recordSupport(statement, req)).rejects.toThrow();
    await expect(p.supportDetails(req)).rejects.toThrow();
    await expect(new ProjectStore(join(base, "data")).export(projectId(root))).rejects.toThrow();
    expect(await readFile(path, "utf8")).toBe(before);
  });
});

describe("reviewer actions and their consequences", () => {
  const adopt = async (change: unknown) => app.call("POST", "/api/support", none,
    { change, request: { ...await basis(), operation: crypto.randomUUID() } });
  const ask = (id: string, kind = "point", decisive = true) => ({ ...question, targets: [{ id, kind, decisive }] });
  const resolveTarget = (target: string) => ({ kind: "clarification", question: release.question, target,
    status: "resolved", reason: "checked", source: "operations", scope: { mode: "external", files: [], statements: [] } });
  async function fixed(environmentText?: string) {
    await p.setThreat("ki-fehler");
    if (environmentText) {
      await mkdir(join(base, "data/kataloge"), { recursive: true });
      await writeFile(join(base, "data/kataloge/demo.json"), JSON.stringify({
        ainalyxr_katalog: 1, name: "Internal site", fassung: 1, betreiber: "Local", beschreibung: "Private diagram",
        pflicht: [], punkte: [{ id: "EN4", text: environmentText, pflicht: true }],
      }));
      await p.setEnvironment({ kind: "catalogue", key: "demo", position: null });
    } else await p.setEnvironment({ kind: "unknown" });
    await p.importOverview({
      L1: { aussage: "Ein Lagerbuch." }, L2: [], L3: [], L4: { aussage: "Ein Ordner." }, L5: [{ komponente: "Kern", dateien: ["a.py"] }],
      L6: [], L7: { beziehungen: [], wege: [] }, L8: [], sicherheit: { stufe: "mittel", grund: "x" }, nicht_gesehen: [],
    }, { model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at: "2026-12-04T09:00:00.000Z" });
    for (const [id, value] of [["S10", "normal"], ["S11", "nicht bekannt"]]) await p.changeClassification({ answer: { id, value } });
    await p.changeClassification({ confirm: (await p.summary()).classification!.rows.map(r => ({ id: r.id })) });
    await p.changeClassification({ fix: true });
    for (const point of (await p.summary()).review!.view!.points.filter(x => x.must)) {
      await p.changeReview({ verdict: { id: point.id, v: "risiko", reason: "accepted" } });
    }
    await p.summary();
    await app.call("GET", "/api/project", none, {});
  }
  it("replays older guidance holds until lifted while keeping new choices separate", async () => {
    await fixed("A local environment requirement");
    const hold = { kind: "restriction", id: "old", version: 1, recipient: null, materials: ["guidance"],
      state: "denied", reason: "local" } satisfies SupportChange;
    await add(hold, "before");
    const before = await readFile(path, "utf8");
    p = await Project.open(root, client, environment());
    expect((await p.summary()).support?.sharing?.claude).toEqual(["guidance", "environment"]);
    const details = await p.supportDetails(await basis());
    expect(details.records.at(-1)?.change).toEqual(hold);
    expect(details.extendedGuidance).toEqual(["old"]);
    expect(await readFile(path, "utf8")).toEqual(before);
    const check = await p.startCheck(["EN4"]);
    if (Array.isArray(check)) throw new Error("Expected one check");
    await expect.poll(() => check.status).toBe("failed");
    expect(check).toMatchObject({ sent: false, error: expect.stringMatching(/Weitergabe/) });
    const rule = { kind: "restriction", provider: null, materials: ["guidance"], state: "denied", reason: "local" };
    await expect(adopt({ ...rule, id: "new", version: 1, materialVersion: 2 })).rejects.toThrow();
    await adopt({ ...rule, id: "new", version: 1 });
    await adopt({ ...rule, id: "old", version: 2, state: "lifted", reason: "replaced" });
    p = await Project.open(root, client, environment());
    expect((await p.summary()).support?.sharing?.claude).toEqual(["guidance"]);
    expect((await p.supportDetails(await basis())).extendedGuidance).toEqual([]);
    const allowed = await p.startCheck(["EN4"]);
    if (Array.isArray(allowed)) throw new Error("Expected one check");
    await expect.poll(() => allowed.status).toBe("done");
  });

  it("checks possible secrets in the selected environment requirement before starting a check", async () => {
    await fixed("Only local " + "sk-" + "ERFUNDEN".repeat(4));
    const pending = p.startCheck(["EN4"]);
    await expect(pending).rejects.toMatchObject({ hits: [expect.objectContaining({ file: "EN4" })] });
    const key = await pending.then(() => null, (err: { key: string }) => err.key);
    expect(key).toBeTruthy();
    await adopt({ kind: "restriction", id: "env", version: 1, provider: null,
      materials: ["environment"], state: "unknown", reason: "unclear" });
    const retry = await p.startCheck(["EN4"], undefined, key);
    if (Array.isArray(retry)) throw new Error("Expected one check");
    await expect.poll(() => retry.status).toBe("failed");
    expect(retry).toMatchObject({ sent: false, error: expect.stringMatching(/Weitergabe/) });
  });

  it("shows environment wording and honours an environment-only hold on each route", { timeout: 20_000 }, async () => {
    const text = "Local requirement for this site";
    await fixed(text);
    const first = await p.startCheck(["EN4"]);
    if (Array.isArray(first)) throw new Error("Expected one check");
    await expect.poll(() => first.status, { timeout: 5000 }).toBe("done");
    const finding = (await p.summary()).review!.view!.findings[0]!.id;
    const anchor = { kind: "befund", finding };
    const follow = await p.followUpAsk(anchor, "Why?");
    const challenge = await p.challengeAsk(finding);
    expect(follow.subject.join(" ")).toContain(text);
    expect(challenge.environment).toEqual({ id: "EN4", text });
    expect(follow.environment).toEqual(challenge.environment);
    expect(JSON.stringify(challenge)).not.toContain("Private diagram");
    await adopt({ kind: "restriction", id: "env", version: 1, provider: null,
      materials: ["environment"], state: "denied", reason: "local" });
    expect((await p.summary()).support?.sharing?.claude).toEqual(["environment"]);
    const blocked = async (job: typeof first) => {
      await expect.poll(() => job.status).toBe("failed");
      expect(job).toMatchObject({ sent: false, error: expect.stringMatching(/Weitergabe/) });
    };
    const check = await p.startCheck(["EN4"]);
    if (Array.isArray(check)) throw new Error("Expected one check");
    await blocked(check);
    await blocked(await p.startChallenge(finding, (await p.challengeAsk(finding)).token));
    await blocked(await p.startFollowUp(anchor, "Why?", undefined, null, follow.token));
    const overview = p.startOverview();
    await expect.poll(() => overview.status, { timeout: 5000 }).toBe("done");
  });

  it("protects the first setting even from a second host and requires deliberate confirmation after clarification", async () => {
    await adopt(ask("environment", "frame"));
    await expect(p.setEnvironment({ kind: "unknown" })).rejects.toThrow(/Sachfrage/);
    await p.setThreat("ki-fehler");
    await app.call("GET", "/api/project", none, {});
    await adopt(resolveTarget("frame-environment"));
    await p.setEnvironment({ kind: "unknown" });
    await app.call("GET", "/api/project", none, {});
    expect((await p.summary()).support?.attention?.[0]?.status).toBe("confirm");
    await adopt({ kind: "confirmation", question: release.question, target: "frame-environment" });
    expect((await p.summary()).support?.open).toBe(0);
  });

  it("blocks single and bulk met, keeps the old verdict stale after resolution and leaves unrelated verdicts current", async () => {
    await fixed();
    const met = { verdict: { id: "MI2", v: "erfuellt" } };
    expect((await p.summary()).review!.view!.points.find(x => x.id === "MI2")?.unremarkable).toBe(true);
    await adopt(ask("MI2"));
    await expect(p.changeReview(met)).rejects.toThrow(/Sachfrage/);
    await expect(p.changeReview({ bulk: ["MI2"] })).rejects.toThrow();
    await adopt(resolveTarget("point-MI2"));
    await p.changeReview(met);
    await p.changeReview({ verdict: { id: "MI3", v: "erfuellt" } });
    await p.changeReview({ decide: { v: "darf", reason: "review" } });
    await adopt({ ...ask("MI2"), id: "q2" });
    await adopt({ ...resolveTarget("point-MI2"), question: { id: "q2", version: 1 } });
    const view = (await p.summary()).review!.view!;
    expect(view.points.find(x => x.id === "MI2")?.stale.join()).toContain("Sachfrage");
    expect(view.points.find(x => x.id === "MI3")?.stale).toEqual([]);
    expect(view.rule.holds).toBe(true);
    expect(view.decision?.stale.length).toBeGreaterThan(0);
    await p.changeReview(met);
    expect((await p.summary()).review!.view!.points.find(x => x.id === "MI2")?.stale).toEqual([]);
  });

  it("retains a fixed plan while a decisive S5 question blocks release until the saved row is reconfirmed", async () => {
    await fixed();
    const allow = { decide: { v: "darf", reason: "review" } };
    await p.changeReview(allow);
    await adopt(ask("S5", "classification"));
    const s = await p.summary();
    expect(s.classification?.fixed).toBeTruthy();
    expect(s.review?.view?.rule.blocking).toContain("S5");
    await expect(p.changeReview(allow)).rejects.toThrow();
    await expect(adopt({ kind: "confirmation", question: release.question, target: "row-S5" })).rejects.toThrow();
    await adopt(resolveTarget("row-S5"));
    await expect(p.changeReview(allow)).rejects.toThrow();
    await adopt({ kind: "confirmation", question: release.question, target: "row-S5" });
    await p.changeReview(allow);
    expect((await p.summary()).review?.view?.decision?.stale).toEqual([]);
  });

  it("keeps a changed S5 answer open for explicit confirmation after ordinary reclassification", async () => {
    await fixed();
    await adopt(ask("S5", "classification"));
    await p.changeClassification({ fix: false });
    await p.changeClassification({ answer: { id: "S5", value: true } });
    await expect(p.changeClassification({ confirm: [{ id: "S5", reason: "persistent" }] })).rejects.toThrow(/Sachfrage/);
    await adopt(resolveTarget("row-S5"));
    await p.changeClassification({ confirm: [{ id: "S5", reason: "persistent" }] });
    await p.changeClassification({ fix: true });
    const view = (await p.summary()).review!.view!;
    expect(view.points.some(x => x.id === "DS3")).toBe(true);
    expect(view.rule.blocking).toContain("S5");
    await adopt({ kind: "confirmation", question: release.question, target: "row-S5" });
    expect((await p.summary()).review?.view?.rule.blocking).not.toContain("S5");
  });

  it("isolates file and statement dependencies, rejects client-computed bases and keeps snapshots frozen", async () => {
    await fixed();
    await adopt(statement);
    await adopt({ ...ask("MI3"), targets: [...ask("MI3").targets, ...ask("MI2", "point", false).targets] });
    const command = { ...resolveTarget("point-MI3"), scope: { mode: "files", files: ["a.py"], statements: ["a1"] } };
    await expect(adopt({ ...command, basis: "client" })).rejects.toThrow();
    await expect(adopt({ ...command, scope: { ...command.scope, files: ["missing"] } })).rejects.toThrow();
    await adopt(command);
    await p.saveState("before");
    const id = (await p.states()).states[0]!.id;
    await adopt({ ...statement, id: "other" });
    expect((await p.summary()).support?.decisive).toBe(0);
    await adopt({ ...statement, version: 2, text: "different" });
    expect((await p.summary()).support?.attention).toContainEqual({ kind: "point", id: "MI3", decisive: true, status: "stale" });
    expect((await p.reviewHistory(id)).effects?.[0]?.targets.map(t => t.id)).toEqual(["MI2"]);
    await adopt(command);
    await writeFile(join(root, "a.py"), "different\n");
    const reopened = await Project.open(root, client, { AINALYXR_DATA: join(base, "data") });
    expect((await reopened.summary()).support?.decisive).toBe(1);
  });

  it("requires explicit reassignment of a lost reference and keeps the original version", async () => {
    await fixed();
    await add({ ...question, targets: [{ kind: "point", id: "MI2", key: "old", decisive: true }] }, "legacy");
    expect((await p.supportDetails(await basis())).detached).toContain("old");
    const next = { ...ask("MI2"), version: 2 };
    await expect(adopt(next)).rejects.toThrow();
    await adopt({ ...next, targets: [{ ...next.targets[0], replaces: "old" }] });
    const details = await p.supportDetails(await basis());
    expect(details.detached).toEqual([]);
    expect(details.records.map(r => r.change.kind)).toEqual(["question", "question"]);
    expect(details.effects?.[0]).toMatchObject({ target: "point-MI2", status: "open" });
  });

  it("reopens every link on a new version and refuses silent removal or demotion", async () => {
    const first = ask("S5", "classification");
    await adopt(first);
    await adopt(release);
    await adopt(resolveTarget("row-S5"));
    const next = { ...first, version: 2, text: "new" };
    const extra = ask("threat", "frame", false).targets;
    await expect(adopt({ ...next, targets: extra })).rejects.toThrow();
    await expect(adopt({ ...next, targets: ask("S5", "classification", false).targets })).rejects.toThrow();
    await adopt({ ...next, targets: [...first.targets, ...extra] });
    expect((await p.questionOutput(await basis(), null)).current).toEqual([{ wording: null, targets: [
      { kind: "classification", id: "S5", decisive: true, status: "open" },
      { kind: "frame", id: "threat", decisive: false, status: "open" },
    ] }]);
    await expect(adopt(resolveTarget("row-S5"))).rejects.toThrow();
  });

  it("rechecks a queued call against a hold from a different host before sending", async () => {
    await p.setThreat("ki-fehler");
    await p.setEnvironment({ kind: "unknown" });
    await app.call("GET", "/api/project", none, {});
    const slots = await Promise.all([client.gate.enter(undefined), client.gate.enter(undefined)]);
    const job = p.startOverview();
    try {
      await expect.poll(() => client.gate.state.waiting).toBe(1);
      await adopt({ kind: "restriction", id: "r", version: 1, provider: null, materials: ["source"], state: "unknown", reason: "check" });
    } finally { slots.forEach(leave => leave()); }
    await expect.poll(() => job.status).toBe("failed");
    expect(job.sent).toBe(false);
  });

  const test = { id: "run", version: 1 };
  const shared = { kind: "test", ...test, state: "BUILD_PRIVATE", source: "SOURCE_PRIVATE" };
  const result = { kind: "result", id: "A", version: 1, test, target: "TE3", area: "AREA_PRIVATE",
    limits: "LIMITS_PRIVATE", result: "RESULT_PRIVATE", paths: ["a.py"], outcome: "passed", matched: true, sufficient: true };
  const met = { verdict: { id: "TE3", v: "erfuellt", covered: true } };
  it("binds a test to an exact report and a question, freezes only effects and never publishes test prose", async () => {
    await fixed();
    await adopt(shared);
    for (const bad of [{ matched: false }, { paths: ["missing"] }, { outcome: "failed" }, { limits: "" }, { basis: "client" }]) {
      await expect(adopt({ ...result, ...bad })).rejects.toThrow();
    }
    await adopt(result);
    await adopt(ask("TE3"));
    const clear = { ...resolveTarget("point-TE3"), proof: { id: "A", version: 1 } };
    await expect(adopt({ ...clear, proof: { id: "missing", version: 1 } })).rejects.toThrow();
    await adopt(clear);
    await expect(p.changeReview({ verdict: { id: "TE3", v: "erfuellt" } })).rejects.toThrow(/Testbeleg/);
    await p.changeReview(met);
    await p.changeReview({ decide: { v: "darf", reason: "ok" } });
    const details = await p.supportDetails(await basis());
    expect(details.tests?.results[0]?.result).toBe("RESULT_PRIVATE");
    const journal = await readJournal(dir);
    expect(journal.entries.at(-1)?.state?.assessment?.points.find(t => t.id === "TE3")?.tests?.covered).toBe(true);
    expect(JSON.stringify([journal.entries, await report(), await p.summary()])).not.toContain("_PRIVATE");
    await adopt({ ...shared, version: 2, state: "different" });
    const summary = await p.summary();
    expect(summary.support?.attention?.[0]?.status).toBe("stale");
    expect(summary.review?.view?.decision?.stale.join()).toContain("TE3");
    await expect(p.changeReview(met)).rejects.toThrow();
    await expect(adopt(clear)).rejects.toThrow();
    await adopt({ ...result, version: 2, result: "REVISED_PRIVATE", test: { ...test, version: 2 } });
    const archive = unzip((await new ProjectStore(join(base, "data")).export(projectId(root))).data);
    const content = [...archive.values()].map(b => b.toString("utf8")).join("");
    expect(content).toContain("REVISED_PRIVATE");
    expect(content).not.toMatch(/RESULT_PRIVATE|BUILD_PRIVATE/);
    await adopt({ ...clear, proof: { id: "A", version: 2 } });
    expect((await p.summary()).review?.view?.rule.blocking).toContain("TE3");
    await p.changeReview(met);
    expect((await p.summary()).review?.view?.rule.holds).toBe(true);
    expect((await p.summary()).review?.view?.decision?.stale.length).toBeGreaterThan(0);
  });

  it("keeps conflicting results blocking until removed with reasons, including across restart", async () => {
    await fixed();
    await adopt(shared);
    await adopt(result);
    await adopt({ ...result, id: "B", outcome: "contradiction", sufficient: false });
    await expect(p.changeReview(met)).rejects.toThrow();
    const retire = { kind: "retire", id: "B", version: 2, reason: "wrong environment" };
    await expect(adopt({ ...retire, reason: " " })).rejects.toThrow();
    await adopt(retire);
    expect((await p.summary()).support?.results).toBe(1);
    const reopened = await Project.open(root, client, { AINALYXR_DATA: join(base, "data") });
    await reopened.changeReview(met);
    expect((await reopened.summary()).review?.view?.rule.holds).toBe(true);
    await adopt({ ...retire, id: "A" });
    await expect(reopened.changeReview(met)).rejects.toThrow();
    expect((await reopened.summary()).review?.view?.rule.blocking).toContain("TE3");
  });

  it("stops a triage with a listed build excerpt before handing anything to the client", async () => {
    await writeFile(join(root, "pom.xml"), "<project/>");
    p = await Project.open(root, client, environment());
    await app.call("POST", "/api/open", none, { path: root });
    await p.setThreat("ki-fehler");
    await p.setEnvironment({ kind: "unknown" });
    await app.call("GET", "/api/project", none, {});
    await adopt({ kind: "restriction", id: "b", version: 1, provider: "claude", materials: ["build"], state: "unknown", reason: "pending" });
    const { triage } = await p.summary();
    expect(triage.excerpts).toEqual([{ path: "pom.xml", kind: "build", cut: false }]);
    const job = p.startTriage(undefined, null, triage.token);
    await expect.poll(() => job.status).toBe("failed");
    expect(job.sent).toBe(false);
  });

  it("keeps a structure-only triage independent of a source hold", async () => {
    await p.setThreat("ki-fehler");
    await p.setEnvironment({ kind: "unknown" });
    await app.call("GET", "/api/project", none, {});
    const hold = { kind: "restriction", id: "r", version: 1, provider: "claude", materials: ["source"], state: "denied", reason: "internal" };
    await adopt(hold);
    const denied = p.startOverview();
    await expect.poll(() => denied.status).toBe("failed");
    expect(denied.sent).toBe(false);
    const triage = p.startTriage();
    await expect.poll(() => triage.status, { timeout: 10000 }).toBe("done");
    await adopt({ ...hold, version: 2, state: "lifted", reason: "approved" });
    expect((await p.summary()).support?.restrictions).toBe(0);
  });
});
