import { describe, expect, it } from "vitest";
import {
  classify, emptyClassification, frameOf, POINTS, pointsFor, proposalsOf, readCatalogue, readEnvChoice, resolveEnv, SITUATIONS, situationFile,
  type CatalogueFile, type Conditions, type EnvChoice, type Proposal, type Readings,
} from "../src/index.js";

// The frame says what a review is held for. An environment that could untick an answer, or
// that ainalyxr proposed itself, would switch off check points nobody decided to drop.

const readings = (over: Partial<Readings> = {}): Readings => ({
  effects: [], signals: [], links: [], guidance: [], packages: [], packageFiles: [], unreadablePackageFiles: [], notReadPackageFiles: [], tests: [], known: new Set(["a.py"]), ...over,
});
const by = (proposals: readonly Proposal[], id: string) => proposals.find((p) => p.id === id)!;
const simple = (key: string): EnvChoice => ({ kind: "simple", key });
const listening = readings({ signals: [{ file: "a.py", line: 4, kind: "Eingang" }] });
const online = readings({ effects: [{ file: "a.py", line: 9, kind: "Netz" }] });
const none: Conditions = { S2: false, S3: false, S4: false, S5: false, S7: false, S8: false, tests: false, trennung: false, ausschluss: false };

describe("the simple situations", () => {
  it("only tighten: they name points of the fixed catalogue and bring points of their own, each with a rule", () => {
    const fixed = new Set(POINTS.map((p) => p.id));
    expect(SITUATIONS.map((s) => s.key)).toEqual(["einzel", "einzel-internet", "mobil", "platz", "dienst", "internet"]);
    for (const s of SITUATIONS) {
      expect(s.catalogue.tighten.every((t) => fixed.has(t.id) && t.why !== "")).toBe(true);
      expect(s.catalogue.own.every((p) => /^SN\d$/.test(p.id) && p.must && p.rule !== null)).toBe(true);
      expect(s.catalogue.picture).toBeNull();
    }
    // A point of the same number is the same point in every situation.
    const texts = new Map<string, Set<string>>();
    for (const p of SITUATIONS.flatMap((s) => s.catalogue.own)) texts.set(p.id, (texts.get(p.id) ?? new Set()).add(p.text));
    expect([...texts.values()].every((t) => t.size === 1)).toBe(true);
  });

  it("make a wider reach stricter, never looser", () => {
    const must = (key: string) => pointsFor({ ...none, S2: true, S3: true, S8: true }, false, false, SITUATIONS.find((s) => s.key === key)!.catalogue).filter((p) => p.must).map((p) => p.id);
    const base = pointsFor({ ...none, S2: true, S3: true, S8: true }, false, false).filter((p) => p.must).map((p) => p.id);
    for (const s of SITUATIONS) expect(must(s.key)).toEqual(expect.arrayContaining(base));
    expect(must("dienst")).toEqual(expect.arrayContaining(["RE1", "RE4", "SN3"]));
    // Reaches the internet, takes no connections: the user's choice of points (2026-12-04).
    expect(must("einzel-internet")).toEqual(expect.arrayContaining(["RE1", "SN2", "SN5"]));
    expect(must("einzel-internet")).not.toContain("SN3");
    // A tablet or smartphone: the user's choice of points (2026-12-05). DS2 and DF2 apply only with secrets and stored data.
    expect(must("mobil")).toEqual(expect.arrayContaining(["RE1", "SN2", "SN5"]));
    expect(must("mobil")).not.toEqual(expect.arrayContaining(["DS2"]));
    const withSecrets = pointsFor({ ...none, S3: true, S4: true, S5: true }, false, false, SITUATIONS.find((s) => s.key === "mobil")!.catalogue).filter((p) => p.must).map((p) => p.id);
    expect(withSecrets).toEqual(expect.arrayContaining(["RE1", "DS2", "DF2", "SN2", "SN5"]));
    expect(must("internet")).toEqual(expect.arrayContaining([...must("dienst").filter((id) => id !== "SN3"), "SE2", "DF1", "SC2", "SN4", "SN5"]));
  });
});

describe("a choice as it comes from outside", () => {
  it("is taken in its three forms and refused in every other", () => {
    expect(readEnvChoice({ kind: "unknown" })).toEqual({ kind: "unknown" });
    expect(readEnvChoice({ kind: "simple", key: "dienst" })).toEqual({ kind: "simple", key: "dienst" });
    expect(readEnvChoice({ kind: "catalogue", key: "lager" })).toEqual({ kind: "catalogue", key: "lager", position: null });
    expect(readEnvChoice({ kind: "catalogue", key: "lager", position: { node: "app", service: null } })).toEqual({ kind: "catalogue", key: "lager", position: { node: "app", service: null } });
    for (const bad of [null, "dienst", {}, { kind: "simple", key: "wolke" }, { kind: "simple" }, { kind: "catalogue", key: "" }, { kind: "catalogue", key: "lager", position: { node: 1, service: null } }, { kind: "catalogue", key: "lager", position: { node: "app" } }]) {
      expect(readEnvChoice(bad)).toBeNull();
    }
  });
});

describe("what the environment pre-sets", () => {
  it("ticks S2 where the project is a service there, although nothing was read, and says so", () => {
    const s2 = by(proposalsOf(readings(), {}, null, resolveEnv(simple("dienst"), [])), "S2");
    expect(s2).toMatchObject({ pre: true, found: true });
    expect(s2.look).toMatch(/^Die Zielumgebung sagt, dass das Projekt Verbindungen annimmt; ainalyxr hat keinen lauschenden Eingang gefunden\. Vorgekreuzt ist „ja“/);
    expect(s2.evidence.at(-1)).toEqual({ kind: "zu", text: "Zielumgebung „Dienst im Intranet“: Das Projekt nimmt dort Verbindungen an.", places: [] });
    expect(classify(proposalsOf(readings(), {}, null, resolveEnv(simple("dienst"), [])), emptyClassification()).points.find((p) => p.id === "SE1")).toMatchObject({ applies: true, must: true });
  });

  it("never unticks: a place read stays a yes, and the difference to the environment is named", () => {
    const s2 = by(proposalsOf(listening, { L8: [{ art: "Netz", gegenstelle: "Server" }] }, null, resolveEnv(simple("einzel"), [])), "S2");
    expect(s2).toMatchObject({ pre: true, found: true });
    expect(s2.look).toMatch(/^Widerspruch zur Zielumgebung: Dort nimmt das Projekt keine Verbindungen an, ainalyxr hat aber einen lauschenden Eingang gelesen\. Vorgekreuzt bleibt „ja“/);
    const s3 = by(proposalsOf(online, { L8: [{ art: "Netz", gegenstelle: "Server" }] }, null, resolveEnv(simple("einzel"), [])), "S3");
    expect(s3).toMatchObject({ pre: true });
    expect(s3.look).toMatch(/^Widerspruch zur Zielumgebung: Dort ist kein anderer Rechner erreichbar, ainalyxr hat aber einen Netzzugriff gelesen/);
    // Where nothing was read, "no net there" does not make the "no" a finding either.
    expect(by(proposalsOf(readings(), {}, null, resolveEnv(simple("einzel"), [])), "S3")).toMatchObject({ pre: false, found: false, look: null });
  });

  it("does not read a net that can be reached as a net that is used", () => {
    const s3 = by(proposalsOf(readings(), {}, null, resolveEnv(simple("dienst"), [])), "S3");
    expect([s3.pre, s3.look, s3.evidence.map((e) => e.kind)]).toEqual([false, null, ["fact", "ai"]]);
  });

  it("opens S2, S3, S9 and S13 again when the environment changes, and nothing else", () => {
    const basis = (choice: EnvChoice) => new Map(proposalsOf(listening, { L1: { aussage: "Ein Lagerbuch." } }, "ki-fehler", resolveEnv(choice, [])).map((p) => [p.id, p.basis]));
    const a = basis(simple("dienst")), b = basis(simple("einzel"));
    expect([...a.keys()].filter((id) => a.get(id) !== b.get(id))).toEqual(["S2", "S3", "S9", "S13"]);
    const c = basis({ kind: "unknown" });
    expect([...a.keys()].filter((id) => a.get(id) !== c.get(id))).toEqual(["S2", "S9", "S13"]);
  });

  it("names a built-in situation as built in, with its version, at S13 and at S9", () => {
    const proposals = proposalsOf(readings(), {}, null, resolveEnv(simple("internet"), []));
    expect(by(proposals, "S13")).toMatchObject({ value: "Dienst, aus dem Internet erreichbar", options: ["Dienst, aus dem Internet erreichbar"] });
    expect(by(proposals, "S13").evidence[1]?.text).toMatch(/in ainalyxr eingebaut \(Fassung 3\)\.$/);
    expect(by(proposals, "S9").value).toMatch(/^Dienst, aus dem Internet erreichbar: Das Programm läuft als Dienst/);
  });
});

describe("the frame as shown", () => {
  const source = JSON.stringify({ ainalyxr_katalog: 1, name: "Arbeitsplatz Lager", fassung: 3, betreiber: "Betrieb Lager", beschreibung: "Windows, ohne Internet.", pflicht: [{ punkt: "RE4", grund: "Geteilte Maschine." }],
    punkte: [{ id: "EN1", text: "Keine ausgehenden Verbindungen", pflicht: true, regel: { verboten: "Netz" } }, { id: "EN3", text: "Läuft ohne Administratorrechte", pflicht: true }] });
  const read = readCatalogue(source, new Set(POINTS.map((p) => p.id)));
  if ("error" in read) throw new Error(read.error);
  const files: CatalogueFile[] = [
    { key: "lager", file: "/data/kataloge/lager.json", hash: "h1", modified: "2026-12-02T08:00:00Z", catalogue: read.catalogue, error: null },
    { key: "kaputt", file: "/data/kataloge/kaputt.json", hash: "h9", modified: "", catalogue: null, error: "Die Datei ist kein gültiges JSON." },
  ];
  const r = readings({ effects: [{ file: "a.py", line: 9, kind: "Netz" }], signals: [{ file: "b.py", line: 4, kind: "Eingang" }, { file: "b.py", line: 7, kind: "Schreiben" }] });

  it("offers every situation and every readable catalogue, and proposes none", () => {
    const frame = frameOf(null, files, r, null);
    expect([frame.choice, frame.label, frame.environment, frame.problem]).toEqual([null, null, null, "Die Zielumgebung ist nicht festgelegt."]);
    expect(frame.options.map((o) => [o.kind, o.key])).toEqual([["simple", "einzel"], ["simple", "einzel-internet"], ["simple", "mobil"], ["simple", "platz"], ["simple", "dienst"], ["simple", "internet"], ["catalogue", "lager"]]);
    expect(frame.broken).toEqual([{ file: "/data/kataloge/kaputt.json", error: "Die Datei ist kein gültiges JSON." }]);
    expect(frame.read).toEqual({ listening: 1, net: 1, writing: 1, programs: 0 });
  });

  it("says beside each what was read against it, and counts only a rule that forbids", () => {
    const options = new Map(frameOf(null, files, r, null).options.map((o) => [o.key, o]));
    // "Einzelplatz ohne Netz" forbids both; the others only show the places, which is no hit.
    expect([options.get("einzel")?.rules, options.get("einzel")?.against]).toEqual([2, 2]);
    // Not a bare count: which point, what was read, and where.
    expect(options.get("einzel")?.hits).toEqual([
      { id: "SN1", text: "Geht nicht ins Netz", result: "ainalyxr hat einen Netzzugriff gelesen: eine Stelle in einer Datei.", places: [{ path: "a.py", line: 9 }] },
      { id: "SN2", text: "Nimmt keine Verbindungen an", result: "ainalyxr hat einen lauschenden Eingang gelesen: eine Stelle in einer Datei.", places: [{ path: "b.py", line: 4 }] },
    ]);
    expect(options.get("dienst")?.hits).toEqual([]);
    expect([options.get("einzel-internet")?.against, options.get("mobil")?.against, options.get("platz")?.against, options.get("dienst")?.against, options.get("internet")?.against]).toEqual([1, 1, 1, 0, 0]);
    expect(options.get("lager")).toMatchObject({ name: "Arbeitsplatz Lager", say: "Fassung 3 · von Betrieb Lager", tighten: 1, own: 2, rules: 1, against: 1, picture: false, needsPosition: false });
    expect(frameOf(null, files, readings(), null).options.every((o) => o.against === 0)).toBe(true);
  });

  it("shows the chosen environment before a classification exists, and leaves open what its points will do", () => {
    const frame = frameOf(simple("internet"), files, r, null);
    expect([frame.label, frame.problem]).toEqual(["Dienst, aus dem Internet erreichbar", null]);
    expect(frame.environment).toMatchObject({ key: "lage/internet", builtIn: true, hits: 0, file: "", changes: [] });
    expect(frame.environment?.tighten.map((t) => [t.id, t.effect])).toEqual([["RE4", "later"], ["RE1", "later"], ["SE2", "later"], ["DF1", "later"], ["SC2", "later"]]);
    expect(frame.environment?.tighten[0]).toMatchObject({ text: "Größen, Verbindungen, Dauern begrenzt", when: "S2" });
    expect(frame.environment?.own.map((p) => [p.id, p.state])).toEqual([["SN4", "shown"], ["SN5", "shown"]]);
    expect(situationFile(SITUATIONS.find((s) => s.key === "internet")!).hash).toBe("eingebaut:internet:Vorschlag 3");
  });

  it("takes the environment of the classification once there is one", () => {
    const resolved = resolveEnv(simple("dienst"), files);
    const view = classify(proposalsOf(r, {}, "ki-fehler", resolved), emptyClassification(), { resolved, readings: r });
    const frame = frameOf(simple("dienst"), files, r, view);
    expect(frame.environment).toBe(view.environment);
    // S2 is yes, read and said: RE4 applies and becomes mandatory through the situation alone.
    expect(frame.environment?.tighten.map((t) => [t.id, t.effect])).toEqual([["RE4", "becomes"], ["RE1", "becomes"]]);
  });

  it("says what is lost when the chosen catalogue is gone", () => {
    const frame = frameOf({ kind: "catalogue", key: "weg", position: null }, files, r, null);
    expect([frame.label, frame.environment]).toEqual([null, null]);
    expect(frame.problem).toMatch(/^Der gewählte Katalog „weg“ liegt nicht mehr vor oder ist nicht mehr lesbar\. Seine Punkte zählen nicht mit\./);
    expect(frameOf({ kind: "unknown" }, files, r, null)).toMatchObject({ label: "noch nicht bekannt", problem: null, environment: null });
  });
});
