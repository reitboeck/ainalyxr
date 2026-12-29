import { judgeMet } from "./test-report.js";
import { setting } from "./project-edit.js";
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Application } from "../src/application.js";
import { Connectors } from "../src/connectors.js";
import { Project } from "../src/project.js";
import { ProjectStore } from "../src/store.js";

// The classification rests on what was read and on the overview. What the user confirmed must
// survive a restart, and must not go on counting when what it rested on has changed.

const client = new Connectors({ client: { command: "does-not-exist", model: "m", timeoutMs: 1000 } });
const run = { model: "m", inputTokens: 1, outputTokens: 1, seconds: 1, at: "2026-12-04T09:00:00.000Z" };
const answer = (over: object = {}) => ({
  L1: { aussage: "Ein Lagerbuch." }, L2: [], L3: [], L4: { aussage: "Zwei Ordner." }, L5: [{ komponente: "Kern", dateien: ["kern/abgleich.py", "kern/speicher.py"] }],
  L6: [], L7: { beziehungen: [], wege: [] }, L8: [], sicherheit: { stufe: "mittel", grund: "x" }, nicht_gesehen: [], ...over,
});
let base = "";
let root = "";
const open = () => Project.open(root, client, { AINALYXR_DATA: join(base, "data") });
const view = async (p: Project) => (await p.summary()).classification!;
const row = async (p: Project, id: string) => (await view(p)).rows.find((r) => r.id === id)!;
const frame = async (p: Project) => (await p.summary()).frame;

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "ainalyxr-class-"));
  root = join(base, "project");
  await mkdir(join(root, "kern"), { recursive: true });
  await mkdir(join(root, "tests"));
  await mkdir(join(root, "alt"));
  await writeFile(join(root, "README.md"), "# Lager\nLäuft unter Windows.\nDer Kern darf nicht ins Netz.\n");
  await writeFile(join(root, "pyproject.toml"), '[project]\nname = "lager"\ndependencies = [\n  "requests",\n]\n');
  await writeFile(join(root, "kern/abgleich.py"), "import requests\nrequests.get(url)\n");
  await writeFile(join(root, "kern/speicher.py"), "open(pfad, 'w').write(daten)\n");
  await writeFile(join(root, "tests/test_kern.py"), "def test_x(): pass\n");
  await writeFile(join(root, "alt/lager.prg"), "FUNCTION Main()\nRETURN NIL\n");
});
afterEach(() => rm(base, { recursive: true, force: true }));

describe("the classification of a project", () => {
  it("is not there without an overview, and refuses a change", async () => {
    const p = await open();
    expect((await p.summary()).classification).toBeNull();
    await expect(p.changeClassification({ confirm: [{ id: "S2" }] })).rejects.toThrow(/noch keines/);
    await expect(p.changeClassification({ irgendwas: 1 })).rejects.toThrow(/Unbekannte Änderung/);
  });

  it("distinguishes a changed file from added files even when their names are object properties", async () => {
    const first = await open();
    await first.setScope({ excludedDirs: [], extensions: [".py", ""] });
    await first.importOverview(answer(), run);
    await writeFile(join(root, "kern/abgleich.py"), "print(2)\n");
    for (const name of ["constructor", "toString"]) await writeFile(join(root, name), "new");
    const next = await open();
    const overview = await next.overview();
    expect(overview?.staleFiles).toEqual(["kern/abgleich.py"]);
    expect(overview?.uncovered.sort()).toEqual(["constructor", "toString"]);
    for (const summary of [await next.summary(), (await next.report([])).summary]) {
      expect(summary.overview).toMatchObject({ stale: 1, uncovered: 2 });
      expect(summary.classification?.read).toMatchObject({ stale: 1, uncovered: 2 });
    }
  });

  it("keeps independent confirmations made concurrently in two open instances", async () => {
    const first = await open();
    await first.importOverview(answer(), run);
    const second = await open();
    await Promise.all([
      first.changeClassification({ confirm: [{ id: "S2" }] }),
      second.changeClassification({ confirm: [{ id: "S3" }] }),
    ]);
    const result = await view(await open());
    expect(result.rows.filter((r) => r.status === "confirmed").map((r) => r.id)).toEqual(["S2", "S3"]);
  });

  it("discards all confirmations when one stored answer is malformed without rewriting the file", async () => {
    const p = await open();
    await p.importOverview(answer(), run);
    await p.changeClassification({ confirm: [{ id: "S2" }] });
    const path = join(base, "data/projects", (await p.states()).project, "classification.json");
    const saved = JSON.parse(await readFile(path, "utf8"));
    const projects = new ProjectStore(join(base, "data"));
    for (const invalid of [null, { reason: 7 }, { value: "false" }, { confirmed: { basis: "old" } }]) {
      const broken = JSON.stringify({ ...saved, answers: { ...saved.answers, S3: invalid } });
      await writeFile(path, broken);
      expect(await view(p)).toMatchObject({ confirmed: 0, fixed: null, wasFixed: null });
      expect((await projects.list())[0]?.classification).toBe("keine");
      expect(await readFile(path, "utf8")).toBe(broken);
    }
  });

  it("pre-sets from what was read and from the overview, and keeps the two apart", async () => {
    const p = await open();
    await p.setThreat("ki-fehler");
    await p.importOverview(answer(), run);
    const c = await view(p);
    expect([c.total, c.confirmed, c.fixed, c.read.overviewAt, c.read.stale]).toEqual([16, 0, null, run.at, 0]);
    expect(await row(p, "S3")).toMatchObject({ pre: true, found: true, evidence: [{ kind: "fact", places: [{ path: "kern/abgleich.py", line: 2 }] }, { kind: "ai" }] });
    expect((await row(p, "S3")).look).toMatch(/widersprechen sich/);
    expect(await row(p, "S5")).toMatchObject({ pre: true, evidence: [{ kind: "fact", places: [{ path: "kern/speicher.py", line: 1 }] }, { kind: "ai" }] });
    expect((await row(p, "S8")).evidence[0]).toMatchObject({ kind: "fact", text: "Die Projektdatei nennt ein Fremdpaket: requests.", places: [{ path: "pyproject.toml", line: 4 }] });
    expect(await row(p, "S9")).toMatchObject({ value: "in der Vorgabe genannt: Windows", evidence: [{ kind: "vg", places: [{ path: "README.md", line: 2 }] }] });
    expect(await row(p, "tests")).toMatchObject({ pre: true, evidence: [{ kind: "fact", places: [{ path: "tests/test_kern.py", line: 1 }] }, { kind: "ai" }] });
    expect(await row(p, "ausschluss")).toMatchObject({ pre: true, evidence: [{ kind: "vg", places: [{ path: "README.md", line: 3 }] }] });
    expect(await row(p, "S2")).toMatchObject({ pre: false, found: false, look: null });
    expect(await row(p, "S12")).toMatchObject({ value: "nur KI-Fehler", status: "open" });
    // The environment is set in the frame; until then S13 has no answer and none is proposed.
    expect(await row(p, "S13")).toMatchObject({ value: null, needs: "pick", options: [] });
    expect(c.points.filter((x) => x.must).map((x) => x.id)).toEqual(["CX2", "DF3", "SC1", "SC3", "TE3", "UB2", "UB3"]);
  });

  it("names project files it did not read: out of scope, or too deep (decision 74)", async () => {
    await writeFile(join(root, "alt/package.json"), '{ "dependencies": { "left-pad": "1" } }\n');
    await mkdir(join(root, "kern/a/b"), { recursive: true });
    await writeFile(join(root, "kern/a/b/pom.xml"), "<project/>\n");
    const p = await open();
    await p.setScope({ excludedDirs: ["alt"], extensions: [".py"] });
    await p.importOverview(answer(), run);
    const s8 = (await row(p, "S8")).evidence;
    expect(s8[0]).toMatchObject({ text: "Die Projektdatei nennt ein Fremdpaket: requests." });
    expect(s8.at(-1)).toMatchObject({ kind: "fact", text: "Nicht gelesen, weil der Umfang sie ausschließt: alt/package.json. Nicht gelesen, weil sie tiefer als zwei Ordner liegen: kern/a/b/pom.xml. Fremdpakete darin sind hier nicht mitgezählt.",
      places: [{ path: "alt/package.json", line: 1 }, { path: "kern/a/b/pom.xml", line: 1 }] });
    // Taken back in, the file is read and no longer named as not read; the scope never changes by itself.
    await p.setScope({ excludedDirs: [], extensions: [".py"] });
    expect((await row(p, "S8")).evidence.map((e) => e.text).join(" ")).not.toMatch(/alt\/package\.json\. /);
    expect((await row(p, "S8")).evidence[0]?.text).toMatch(/2 Projektdateien nennen 2 Fremdpakete: left-pad, requests/);
  });

  it("names the extensions in scope its name lists were not written for", async () => {
    const p = await open();
    await p.importOverview(answer(), run);
    expect((await view(p)).read.blind).toEqual([]);
    await p.setScope({ excludedDirs: [], extensions: [".py", ".prg"] });
    expect((await view(p)).read).toMatchObject({ blind: [{ ext: ".prg", files: 1 }], codeFiles: 4, guidanceFiles: ["README.md"] });
  });

  it("keeps what was confirmed across a restart, and reopens what a changed file takes the ground from", async () => {
    let p = await open();
    await p.setThreat("ki-fehler");
    await p.importOverview(answer(), run);
    await expect(p.changeClassification({ fix: true })).rejects.toThrow(/Offen: S1/);
    await p.setEnvironment({ kind: "unknown" });
    for (const [id, value] of [["S10", "normal"], ["S11", "nicht bekannt"]]) await p.changeClassification({ answer: { id, value } });
    await p.changeClassification({ confirm: (await view(p)).rows.map((r) => ({ id: r.id })) });
    await p.changeClassification({ fix: true });
    p = await open();
    expect(await view(p)).toMatchObject({ confirmed: 16, need: "normal", fixed: { overviewAt: run.at }, reopened: [] });
    await expect(p.changeClassification({ answer: { id: "S2", value: true } })).rejects.toThrow(/festgelegt/);

    // The network access is gone from the code: S3 no longer rests on what was confirmed.
    await writeFile(join(root, "kern/abgleich.py"), "import requests\n");
    p = await open();
    const c = await view(p);
    expect([c.reopened, c.fixed, c.wasFixed?.overviewAt, c.confirmed, c.read.stale]).toEqual([["S3"], null, run.at, 15, 1]);
    await p.changeClassification({ confirm: [{ id: "S3" }] });
    await expect(p.changeClassification({ fix: true })).rejects.toThrow(/Lagebild ist veraltet/);
  });

  it("changes the project's threat assumption from its row, and takes nothing from a damaged file", async () => {
    const p = await open();
    await p.setThreat("ki-fehler");
    await p.importOverview(answer(), run);
    await p.changeClassification({ confirm: [{ id: "S12" }] });
    await p.changeClassification({ answer: { id: "S12", value: "feindliche Quelle" } });
    expect((await p.summary()).threat).toBe("feindliche-quelle");
    expect(await view(p)).toMatchObject({ hostile: true, confirmed: 0 });
    await expect(p.changeClassification({ answer: { id: "S12", value: "harmlos" } })).rejects.toThrow(/Unbekannte Bedrohungsannahme/);
    const [id] = await readdir(join(base, "data/projects"));
    await writeFile(join(base, "data/projects", id ?? "", "classification.json"), '{"answers": [1, 2], "fixed": {"at": "x"}}');
    expect(await view(p)).toMatchObject({ confirmed: 0, fixed: null, wasFixed: null });
  });
});

describe("the catalogue of a target environment", () => {
  const catalogue = (over: object = {}) => JSON.stringify({
    ainalyxr_katalog: 1, name: "Arbeitsplatz Lager", fassung: 3, betreiber: "Betrieb Lager", beschreibung: "Windows, ohne Internet.",
    pflicht: [{ punkt: "SC2", grund: "Fester Paketstand." }],
    punkte: [{ id: "EN1", text: "Keine ausgehenden Verbindungen", pflicht: true, regel: { verboten: "Netz" } }, { id: "EN2", text: "Nur freigegebene Pakete", pflicht: true, regel: { erlaubte_pakete: ["requests"] } }], ...over,
  });
  const dir = () => join(base, "data/kataloge");
  const ready = async () => {
    const p = await open();
    await p.setThreat("ki-fehler");
    await p.importOverview(answer(), run);
    return p;
  };

  it("detects an edit of the selected catalogue during summary assembly", async () => {
    const p = await ready();
    const path = join(dir(), "lager.json");
    await writeFile(path, catalogue());
    await p.setEnvironment({ kind: "catalogue", key: "lager", position: null });
    const notes = p.notes.bind(p);
    vi.spyOn(p, "notes").mockImplementationOnce(async () => {
      await writeFile(path, catalogue({ fassung: 4, abdeckung: 95 }));
      return notes();
    });
    expect((await p.summary()).history.basis).toBe((await p.states()).basis);
  });

  it("requires a fresh verdict for a changed catalogue rule and a higher coverage target", async () => {
    const p = await ready();
    const path = join(dir(), "lager.json");
    const initial = catalogue().replace('["requests"]', '["requests","httpx"]');
    await writeFile(path, initial);
    await p.setEnvironment({ kind: "catalogue", key: "lager", position: null });
    for (const [id, value] of [["S10", "hoch"], ["S11", "nicht bekannt"]]) await p.changeClassification({ answer: { id, value } });
    const fix = async () => {
      await p.changeClassification({ confirm: (await view(p)).rows.filter((r) => r.status !== "confirmed").map((r) => ({ id: r.id })) });
      await p.changeClassification({ fix: true });
    };
    await fix();
    for (const id of ["EN1", "EN2", "TE4"]) await judgeMet(p, id);
    await p.saveState("Original catalogue");
    expect((await p.summary()).review!.view!.rule.stale).toEqual([]);
    await writeFile(path, initial.replace('"fassung":3', '"fassung":4'));
    expect((await view(p)).fixed).toBeNull();
    await fix();
    expect((await p.summary()).review!.view!.rule.stale).toEqual([]);
    // Package comparison ignores case and list order. Neither changes the effective rule.
    await writeFile(path, initial.replace('["requests","httpx"]', '["HTTPX","requests"]'));
    await fix();
    expect((await p.summary()).review!.view!.rule.stale).toEqual([]);
    await writeFile(path, initial.replace('"fassung":3', '"fassung":5,"abdeckung":95').replace('"verboten":"Netz"', '"verboten":"Schreiben"'));
    expect((await view(p)).fixed).toBeNull();
    await fix();
    const v = (await (await open()).summary()).review!.view!;
    expect(v.points.find((x) => x.id === "TE4")?.met).toContain("95");
    expect(v.rule.stale).toEqual(expect.arrayContaining(["TE4", "EN1"]));
    const h = await p.states();
    const diff = await p.compare({ ...h, left: h.states[0]!.id, right: null });
    expect(diff.standards.changed).toEqual(expect.arrayContaining(["coverage", "catalogue"]));
    expect(diff.standards.rows).toContain("S13");
    expect(diff.standards.after.coverage).toBe(95);
    expect(diff.points.filter((x) => x.criterion).map((x) => x.id)).toEqual(["EN1", "TE4"]);
    expect(diff.points.find((x) => x.id === "EN2")).toMatchObject({ reasons: [], retained: true });
    expect(v.points.find((x) => x.id === "EN2")?.stale).toEqual([]);
  });

  it("lies with ainalyxr's data, and only a readable file can be chosen", async () => {
    const p = await ready();
    expect((await frame(p)).catalogueDir).toBe(dir());
    expect((await frame(p)).options.filter((o) => o.kind === "catalogue")).toEqual([]);
    await writeFile(join(dir(), "lager.json"), catalogue());
    await writeFile(join(dir(), "kaputt.json"), "{ kein json");
    await writeFile(join(dir(), "notiz.txt"), "kein Katalog");
    await writeFile(join(base, "fremd.json"), catalogue({ name: "Über eine Verknüpfung" }));
    await symlink(join(base, "fremd.json"), join(dir(), "link.json"));
    const f = await frame(p);
    expect(f.options.filter((o) => o.kind === "catalogue").map((o) => [o.key, o.name, o.say, o.against])).toEqual([["lager", "Arbeitsplatz Lager", "Fassung 3 · von Betrieb Lager", 1]]);
    expect(f.broken.map((b) => `${b.file}. ${b.error}`)).toEqual([
      expect.stringMatching(/kaputt\.json\. Die Datei ist kein gültiges JSON\.$/),
      expect.stringMatching(/link\.json\. Verknüpfung, ihr Ziel wird nicht gelesen\.$/),
    ]);
    await expect(p.setEnvironment({ kind: "catalogue", key: "link" })).rejects.toThrow(/nicht lesbar und steht deshalb nicht zur Wahl\. Verknüpfung/);
    await expect(p.setEnvironment({ kind: "catalogue", key: "fehlt" })).rejects.toThrow(/gibt es bei ainalyxr nicht/);
    await expect(p.setEnvironment({ kind: "simple", key: "wolke" })).rejects.toThrow(/Unbekannte Zielumgebung/);
    await expect(p.setEnvironment({ kind: "catalogue", key: "lager", position: { node: "platz", service: null } })).rejects.toThrow(/hat kein Bild der Umgebung/);
    // S13 only confirms what the frame says; the classification cannot choose another.
    await expect(p.changeClassification({ answer: { id: "S13", value: "lager" } })).rejects.toThrow(/unter „Einsatz und Risiken“/);
    expect((await frame(p)).choice).toBeNull();
  });

  it("adds its points once set, compares its rules with what was read, and reopens S13 when the file changes", async () => {
    const p = await ready();
    await writeFile(join(dir(), "lager.json"), catalogue());
    await p.setEnvironment({ kind: "catalogue", key: "lager", position: null });
    let c = await view(p);
    expect(c.points).toHaveLength(43);
    expect(c.points.find((x) => x.id === "SC2")).toMatchObject({ must: true, why: "durch die Zielumgebung" });
    expect(c.environment).toMatchObject({ name: "Arbeitsplatz Lager", hits: 1, own: [{ id: "EN1", state: "hit", places: [{ path: "kern/abgleich.py", line: 2 }] }, { id: "EN2", state: "covered" }] });
    expect(c.environment?.file).toBe(join(dir(), "lager.json"));
    expect(await frame(p)).toMatchObject({ label: "Arbeitsplatz Lager · Fassung 3", problem: null, environment: { name: "Arbeitsplatz Lager" } });
    await p.changeClassification({ confirm: [{ id: "S13" }] });
    expect(await row(p, "S13")).toMatchObject({ status: "confirmed", value: "Arbeitsplatz Lager · Fassung 3" });

    // A new version of the catalogue is published; what was confirmed rested on the old one.
    await writeFile(join(dir(), "lager.json"), catalogue({ fassung: 4, pflicht: [{ punkt: "SC2", grund: "Fester Paketstand." }, { punkt: "SE2", grund: "Eigene Zone." }] }));
    const again = await open();
    c = await view(again);
    expect([c.reopened, c.environment?.version, c.environment?.changes]).toEqual([["S13"], "4", ["Fassung 3 → 4.", "SE2 wird neu zur Pflicht gemacht."]]);

    // The file is taken away: its points no longer count, and the environment has to be set anew.
    await rm(join(dir(), "lager.json"));
    c = await view(again);
    expect([c.environment, c.points.length, c.rows.find((x) => x.id === "S13")?.needs]).toEqual([null, 41, "pick"]);
    expect(await frame(again)).toMatchObject({ label: null, environment: null, problem: expect.stringMatching(/^Der gewählte Katalog „lager“ liegt nicht mehr vor/) });
  });

  it("shows the environment before there is an overview, and takes a simple situation without a file", async () => {
    const p = await open();
    await p.setEnvironment({ kind: "simple", key: "einzel" });
    const f = await frame(p);
    expect((await p.summary()).classification).toBeNull();
    expect(f).toMatchObject({ label: "Einzelplatz ohne Netz", problem: null, read: { listening: 0, net: 1, writing: 1, programs: 0 } });
    expect(f.environment).toMatchObject({ builtIn: true, hits: 1, own: [{ id: "SN1", state: "hit", places: [{ path: "kern/abgleich.py", line: 2 }] }, { id: "SN2", state: "none" }] });
    expect(await readdir(dir())).toEqual([]);
    // With the overview the situation's points count, and S3 says where code and environment differ.
    await p.setThreat("ki-fehler");
    await p.importOverview(answer(), run);
    expect((await view(p)).points.filter((x) => x.source === "zielumgebung").map((x) => [x.id, x.must])).toEqual([["SN1", true], ["SN2", true]]);
    expect((await row(p, "S3")).look).toMatch(/^Widerspruch zur Zielumgebung: Dort ist kein anderer Rechner erreichbar/);
    expect(await row(p, "S13")).toMatchObject({ value: "Einzelplatz ohne Netz", needs: null });
    expect((await view(await open())).environment?.key).toBe("lage/einzel");
  });

  it("opens what rested on the environment when it changes, and a classification laid down no longer holds", async () => {
    const p = await ready();
    await p.setEnvironment({ kind: "simple", key: "platz" });
    for (const [id, value] of [["S10", "normal"], ["S11", "nicht bekannt"]]) await p.changeClassification({ answer: { id, value } });
    await p.changeClassification({ confirm: (await view(p)).rows.map((r) => ({ id: r.id })) });
    await p.changeClassification({ fix: true });
    expect(await view(p)).toMatchObject({ confirmed: 16, fixed: { overviewAt: run.at } });
    await p.setEnvironment({ kind: "simple", key: "internet" });
    const c = await view(p);
    expect([c.reopened, c.fixed, c.wasFixed?.overviewAt]).toEqual([["S2", "S9", "S13"], null, run.at]);
    // The service ticks S2 although nothing listening was read, and with it the points that hang on it.
    expect(c.rows.find((x) => x.id === "S2")).toMatchObject({ pre: true, value: true });
    expect(c.points.filter((x) => x.why === "durch die Zielumgebung").map((x) => x.id)).toEqual(["DF1", "RE1", "RE4", "SE2", "SC2"]);
  });

  it("does not read a file that is too large", async () => {
    const p = await ready();
    await writeFile(join(dir(), "gross.json"), catalogue({ beschreibung: "x".repeat(300_000) }));
    expect((await frame(p)).broken).toEqual([{ file: expect.stringMatching(/gross\.json$/), error: "Größer als 256.000 Byte." }]);
  });

  it("is described in the app: a new catalogue is a file of its own, and a picture is saved only over the file it was opened from", async () => {
    const p = await ready();
    expect(await p.createCatalogue({ name: "Standort Lager", owner: "Betrieb Lager", about: "Lager mit Büro." })).toBe("standort-lager");
    await expect(p.createCatalogue({ name: "Standort Lager", owner: "x", about: "y" })).rejects.toThrow(/standort-lager\.json gibt es schon/);
    await expect(p.createCatalogue({ name: "…", owner: "x", about: "y" })).rejects.toThrow(/kein Dateiname bilden/);
    await expect(p.createCatalogue({ name: "Neu", owner: " ", about: "y" })).rejects.toThrow(/Katalog\.betreiber: Hier wird ein Text erwartet/);
    expect(await readdir(dir())).toEqual(["standort-lager.json"]);
    // Whoever creates one in the frame means it: it is the environment of this project, with no position yet.
    expect(await frame(p)).toMatchObject({ choice: { kind: "catalogue", key: "standort-lager", position: null }, label: "Standort Lager · Fassung 1" });
    let e = (await view(p)).environment!;
    expect(e.picture).toMatchObject({ zones: [], nodes: [], position: null });

    const service = { id: "d1", name: "API", protocol: "HTTPS", port: 443 };
    const picture = { zones: ["Internet", "Intranet"], ways: [{ from: "platz", to: "d1" }], nodes: [
      { id: "dienst", zone: "Internet", name: "Dienst", kind: "Fremder Dienst", foreign: true, names: [], services: [service] },
      { id: "platz", zone: "Intranet", name: "Arbeitsplatz", kind: "Drucker", foreign: false, names: [], services: [] },
    ] };
    await expect(p.saveCataloguePicture({ key: "standort-lager", hash: "anders", picture })).rejects.toThrow(/hat sich geändert, seit das Bild geöffnet wurde/);
    await expect(p.saveCataloguePicture({ key: "standort-lager", hash: e.hash, picture: { ...picture, ways: [{ from: "platz", to: "nirgends" }] } })).rejects.toThrow(/„nirgends“ ist kein Dienst dieses Bildes/);
    await expect(p.saveCataloguePicture({ key: "standort-lager", hash: e.hash, picture: "kein Bild" })).rejects.toThrow(/keine bekannte Form/);
    await expect(p.saveCataloguePicture({ key: "../project/README", hash: e.hash, picture })).rejects.toThrow(/gibt es im Ordner nicht/);
    expect((await view(p)).environment!.hash).toBe(e.hash);
    await p.saveCataloguePicture({ key: "standort-lager", hash: e.hash, version: "2", picture });
    // Nothing is left beside the catalogue.
    expect(await readdir(dir())).toEqual(["standort-lager.json"]);
    e = (await view(p)).environment!;
    expect([e.version, e.picture!.nodes.map((n) => n.kind), e.picture!.ways]).toEqual(["2", ["Fremder Dienst", "Drucker"], [{ from: "platz", to: "d1" }]]);

    // The project is set by the user, in the frame; what was read is then compared with the ways.
    expect((await row(p, "S13")).look).toMatch(/auf keinen Knoten gesetzt/);
    expect((await frame(p)).problem).toBe("Das Projekt ist im Bild der Umgebung auf keinen Knoten gesetzt.");
    await expect(p.setEnvironment({ kind: "catalogue", key: "standort-lager", position: { node: "nirgends", service: null } })).rejects.toThrow(/gibt es im Bild der Umgebung nicht/);
    await p.setEnvironment({ kind: "catalogue", key: "standort-lager", position: { node: "platz", service: null } });
    e = (await view(p)).environment!;
    expect(e.picture!.out.map((r) => [r.protocol, r.target, r.state, r.places])).toEqual([["HTTP oder HTTPS", null, "proto", [{ path: "kern/abgleich.py", line: 2 }]]]);
    expect(e.picture!.wayKinds).toEqual(["fact"]);
    expect((await view(await open())).environment!.picture!.position).toEqual({ node: "platz", service: null });
    expect((await frame(p)).problem).toBeNull();

    // S13 was confirmed with this picture and this position: a new picture opens it again.
    await p.changeClassification({ confirm: [{ id: "S13" }] });
    expect((await row(p, "S13")).status).toBe("confirmed");
    await p.saveCataloguePicture({ key: "standort-lager", hash: e.hash, picture: { zones: ["Internet"], nodes: [picture.nodes[0]], ways: [] } });
    const s13 = await row(p, "S13");
    expect([s13.status, s13.look]).toEqual(["reopened", expect.stringMatching(/Die gesetzte Position gibt es im Bild nicht mehr/)]);
    expect((await frame(p)).problem).toBe("Die gesetzte Position gibt es im Bild nicht mehr. Setz das Projekt neu.");
    expect((await view(p)).environment!.changes).toEqual([expect.stringMatching(/^Das Bild der Umgebung ist geändert: war 2 Zonen, 2 Knoten, 1 Dienst, 1 Weg; ist 1 Zone, 1 Knoten, 1 Dienst, 0 Wege\. Entfallen: Arbeitsplatz\.$/)]);
  });

  it("does not write over a file it cannot read, and not through a link", async () => {
    const p = await ready();
    await writeFile(join(dir(), "kaputt.json"), "{ kein json");
    await writeFile(join(base, "fremd.json"), catalogue());
    await symlink(join(base, "fremd.json"), join(dir(), "link.json"));
    const picture = { zones: [], nodes: [], ways: [] };
    await expect(p.saveCataloguePicture({ key: "kaputt", hash: "", picture })).rejects.toThrow(/nicht lesbar und wird nicht überschrieben/);
    await expect(p.saveCataloguePicture({ key: "link", hash: "", picture })).rejects.toThrow(/nicht lesbar und wird nicht überschrieben\. Verknüpfung/);
    expect(JSON.parse(await readFile(join(base, "fremd.json"), "utf8")).ainalyxr_katalog).toBe(1);
  });
});

describe("the classification through the service", () => {
  it("answers a change with the project's state and refuses one without an overview", async () => {
    const env = { AINALYXR_DATA: join(base, "data"), PATH: "", AINALYXR_CLIENT: process.execPath, AINALYXR_CLIENT_ARGS: JSON.stringify([resolve(import.meta.dirname, "stand-in.mjs")]), AINALYXR_LMSTUDIO: "http://127.0.0.1:9" };
    const app = await Application.create(env);
    const none = new URLSearchParams();
    await app.call("POST", "/api/open", none, { path: root });
    await expect(app.call("POST", "/api/classification", none, { confirm: [{ id: "S2" }] })).rejects.toThrow(/noch keines/);
    await setting(app, "threat", "ki-fehler");
    // Without the environment nothing goes to a model; "not known yet" is an answer.
    await expect(app.call("POST", "/api/overview", none, { token: (await app.call("GET", "/api/project", none, {}) as { dispatch: { overview: string } }).dispatch.overview })).rejects.toThrow(/ist die Zielumgebung festzulegen/);
    await expect(setting(app, "environment", { kind: "wolke" })).rejects.toThrow(/Unbekannte Zielumgebung/);
    const framed = (await setting(app, "environment", { kind: "unknown" })) as { frame: { label: string | null } };
    expect(framed.frame.label).toBe("noch nicht bekannt");
    const job = (await app.call("POST", "/api/overview", none, { token: (await app.call("GET", "/api/project", none, {}) as { dispatch: { overview: string } }).dispatch.overview })) as { status: string };
    for (let i = 0; i < 200 && job.status === "running"; i++) await new Promise((r) => setTimeout(r, 50));
    expect(job.status).toBe("done");
    const after = (await app.call("POST", "/api/classification", none, { confirm: [{ id: "S2" }] })) as { classification: { confirmed: number; rows: { id: string; status: string }[] } };
    expect([after.classification.confirmed, after.classification.rows.find((r) => r.id === "S2")?.status]).toEqual([1, "confirmed"]);
  });
});
