import { describe, expect, it } from "vitest";
import {
  catalogueChanges, changedClassification, classify, comparePoint, emptyClassification, POINTS, pointsFor, proposalsOf, readCatalogue, resolveEnv,
  type Catalogue, type CatalogueFile, type Conditions, type EnvChoice, type Readings, type StoredClassification,
} from "../src/index.js";

// A catalogue of a target environment makes points mandatory and sets rules. Read wrongly, or
// compared so that "nothing found" looks like "complied with", it would release software into
// an environment whose catalogue forbade exactly that.

const fixedIds = new Set(POINTS.map((p) => p.id));
const raw = (over: object = {}) => ({
  ainalyxr_katalog: 1, name: "Arbeitsplatz Lager", fassung: 3, betreiber: "Betrieb Lager", beschreibung: "Windows, ohne Internet.",
  pflicht: [{ punkt: "SC2", grund: "Fester Paketstand." }, { punkt: "RE4", grund: "Geteilte Maschine." }],
  punkte: [
    { id: "EN1", text: "Keine ausgehenden Verbindungen", pflicht: true, regel: { verboten: "Netz" } },
    { id: "EN2", text: "Nur freigegebene Pakete", pflicht: true, regel: { erlaubte_pakete: ["Requests", "openpyxl"] } },
    { id: "EN3", text: "Läuft ohne Administratorrechte", pflicht: true },
    { id: "EN4", text: "Schreibt nur unter dem Benutzerprofil", pflicht: false, regel: { zeigen: "Schreiben" } },
  ], ...over,
});
const read = (value: object) => readCatalogue(JSON.stringify(value), fixedIds);
const catalogue = (over: object = {}): Catalogue => { const r = read(raw(over)); if ("error" in r) throw new Error(r.error); return r.catalogue; };
const error = (value: object) => { const r = read(value); return "error" in r ? r.error : "gelesen"; };
const readings = (over: Partial<Readings> = {}): Readings => ({
  effects: [], signals: [], links: [], guidance: [], packages: [], packageFiles: [], unreadablePackageFiles: [], notReadPackageFiles: [], tests: [], known: new Set(["a.py"]), ...over,
});
const file = (key: string, c: Catalogue | null, hash = "h1", err: string | null = null): CatalogueFile => ({ key, file: `/data/kataloge/${key}.json`, hash, modified: "2026-12-02T08:00:00Z", catalogue: c, error: err });
const none: Conditions = { S2: false, S3: false, S4: false, S5: false, S7: false, S8: false, tests: false, trennung: false, ausschluss: false };
const bound = { state: "abc", overviewAt: "2026-12-04T09:00:00Z" };

describe("a catalogue file", () => {
  it("is read whole, with its three kinds of entries", () => {
    const c = catalogue();
    expect([c.name, c.version, c.owner, c.tighten.map((t) => t.id)]).toEqual(["Arbeitsplatz Lager", "3", "Betrieb Lager", ["SC2", "RE4"]]);
    expect(c.own.map((p) => [p.id, p.must, p.rule])).toEqual([
      ["EN1", true, { forbid: "Netz" }], ["EN2", true, { allow: ["Requests", "openpyxl"] }], ["EN3", true, null], ["EN4", false, { show: "Schreiben" }],
    ]);
  });

  it("is refused whole where a key is unknown, so that a mistyped rule is not dropped in silence", () => {
    expect(error(raw({ punkte: [{ id: "EN1", text: "x", pflicht: true, regel: { verbotn: "Netz" } }] }))).toMatch(/punkte\[0\]\.regel: unbekannter Schlüssel „verbotn“/);
    expect(error({ ...raw(), abschalten: ["CX1"] })).toMatch(/unbekannter Schlüssel „abschalten“/);
    expect(error(raw({ punkte: [{ id: "EN1", text: "x", pflicht: true, regel: { verboten: "Netz", zeigen: "Netz" } }] }))).toMatch(/genau einen der Schlüssel/);
    expect(error(raw({ punkte: [{ id: "EN1", text: "x", pflicht: true, regel: { verboten: "Geheimnis" } }] }))).toMatch(/unbekannte Art\. ainalyxr liest: Netz, Programme/);
    expect(error(raw({ punkte: [{ id: "EN1", text: "x", pflicht: "ja" }] }))).toMatch(/pflicht: Erwartet wird true oder false/);
  });

  it("can only name points of the fixed catalogue and points of its own form, each once", () => {
    expect(error(raw({ pflicht: [{ punkt: "XX9", grund: "x" }] }))).toMatch(/„XX9“ ist kein Punkt des festen Katalogs/);
    expect(error(raw({ pflicht: [{ punkt: "SC2", grund: "x" }, { punkt: "SC2", grund: "y" }] }))).toMatch(/„SC2“ steht doppelt/);
    expect(error(raw({ punkte: [{ id: "CX1", text: "x", pflicht: true }] }))).toMatch(/hat nicht die Form EN/);
    expect(error(raw({ punkte: [{ id: "EN1", text: "x", pflicht: true }, { id: "EN1", text: "y", pflicht: true }] }))).toMatch(/„EN1“ steht doppelt/);
  });

  it("is refused when it is no JSON, of another form, too long or empty", () => {
    expect(readCatalogue("{ name: ", fixedIds)).toEqual({ error: "Die Datei ist kein gültiges JSON." });
    expect(error({ ...raw(), ainalyxr_katalog: 3 })).toMatch(/Erwartet wird die Zahl 1 oder 2/);
    expect(error(raw({ name: "x".repeat(121) }))).toMatch(/Katalog\.name: länger als 120 Zeichen/);
    expect(error(raw({ pflicht: [], punkte: [] }))).toMatch(/macht keinen Punkt zur Pflicht, bringt keinen eigenen mit und hat kein Bild/);
    expect(error([1, 2])).toMatch(/Hier wird ein Objekt erwartet/);
  });
});

describe("a rule against what was read", () => {
  const [net, packages, text, write] = catalogue().own;

  it("names the place where a forbidden kind was read, and calls it a place to look at", () => {
    const r = comparePoint(net!, readings({ effects: [{ file: "b.py", line: 9, kind: "Netz" }, { file: "a.py", line: 22, kind: "Netz" }] }));
    expect(r).toMatchObject({ state: "hit", places: [{ path: "a.py", line: 22 }, { path: "b.py", line: 9 }], result: "ainalyxr hat einen Netzzugriff gelesen: 2 Stellen in 2 Dateien." });
    expect(r.look).toMatch(/entscheidest du am Prüfpunkt/);
  });

  it("does not call nothing found complied with", () => {
    const r = comparePoint(net!, readings());
    expect(r).toMatchObject({ state: "none", look: null, places: [] });
    expect(r.limit).toMatch(/^Nichts gefunden heißt nicht eingehalten/);
  });

  it("compares package names with the list, and says what it did not compare", () => {
    const pkg = (name: string) => ({ file: "pyproject.toml", line: 9, name });
    const covered = comparePoint(packages!, readings({ packageFiles: ["pyproject.toml"], packages: [pkg("requests")] }));
    expect(covered).toMatchObject({ state: "covered", result: "Alle gelesenen Fremdpakete stehen auf der Liste (requests)." });
    expect(covered.limit).toMatch(/nicht die Version/);
    expect(comparePoint(packages!, readings({ packageFiles: ["pyproject.toml"], packages: [pkg("requests"), pkg("paramiko")] })))
      .toMatchObject({ state: "hit", result: "Nicht auf der Liste: paramiko.", places: [{ path: "pyproject.toml", line: 9 }] });
    // No project file read: nothing was compared, and that is not "all on the list".
    expect(comparePoint(packages!, readings())).toMatchObject({ state: "none", result: "Keine Projektdatei gefunden, aus der ainalyxr Fremdpakete liest." });
    expect(comparePoint(packages!, readings({ packageFiles: ["package.json"], unreadablePackageFiles: ["pom.xml"] })).limit).toMatch(/Nicht lesbar und nicht verglichen: pom\.xml/);
    // Not read because out of scope: also said, without changing the outcome (decision 74).
    const out = comparePoint(packages!, readings({ packageFiles: ["package.json"], notReadPackageFiles: [{ path: "web/package.json", why: "scope" }] }));
    expect(out.state).toBe("none");
    expect(out.limit).toMatch(/Nicht gelesen, weil der Umfang sie ausschließt: web\/package\.json\./);
  });

  it("shows places it cannot decide, and leaves a point without a rule to the reviewer", () => {
    expect(comparePoint(write!, readings({ signals: [{ file: "a.py", line: 3, kind: "Schreiben" }] }))).toMatchObject({ state: "shown", look: null, places: [{ path: "a.py", line: 3 }] });
    expect(comparePoint(text!, readings({ effects: [{ file: "a.py", line: 1, kind: "Netz" }] }))).toMatchObject({ state: "text", places: [], rule: "nur Text" });
  });
});

describe("the check points with a target environment", () => {
  it("only tightens: makes applying points mandatory, adds its own, takes none away", () => {
    const base = pointsFor({ ...none, S8: true }, false, false);
    const with_ = pointsFor({ ...none, S8: true }, false, false, catalogue());
    expect(with_.slice(0, 41).map((p) => [p.id, p.applies])).toEqual(base.map((p) => [p.id, p.applies]));
    expect(base.every((p, i) => !p.must || with_[i]?.must)).toBe(true);
    expect(with_.find((p) => p.id === "SC2")).toMatchObject({ must: true, why: "durch die Zielumgebung", source: "katalog" });
    // RE4 applies only with S2: the environment cannot make a point mandatory that does not apply.
    expect(with_.find((p) => p.id === "RE4")).toMatchObject({ applies: false, must: false, why: "" });
    expect(with_.slice(41).map((p) => [p.id, p.must, p.source])).toEqual([["EN1", true, "zielumgebung"], ["EN2", true, "zielumgebung"], ["EN3", true, "zielumgebung"], ["EN4", false, "zielumgebung"]]);
    // SC1 is mandatory anyway; the environment is then not the reason.
    expect(pointsFor({ ...none, S8: true }, false, false, catalogue({ pflicht: [{ punkt: "SC1", grund: "x" }] })).find((p) => p.id === "SC1")).toMatchObject({ must: true, why: "" });
  });
});

describe("S13 of the classification", () => {
  const r = readings({ effects: [{ file: "a.py", line: 22, kind: "Netz" }] });
  const files = [file("lager", catalogue()), file("kaputt", null, "h9", "Katalog.name: Hier wird ein Text erwartet.")];
  const lager: EnvChoice = { kind: "catalogue", key: "lager", position: null };
  // The environment is set in the frame; the classification only confirms it.
  const state = (stored: StoredClassification, choice: EnvChoice | null, catalogues: readonly CatalogueFile[] = files) => {
    const resolved = resolveEnv(choice, catalogues);
    const proposals = proposalsOf(r, {}, "ki-fehler", resolved);
    const f = resolved.file;
    return { resolved, proposals, view: classify(proposals, stored, { resolved, readings: r }), snapshot: f ? { key: f.key, hash: f.hash, catalogue: f.catalogue } : null };
  };
  const step = (stored: StoredClassification, change: Parameters<typeof changedClassification>[2], choice: EnvChoice | null, catalogues: readonly CatalogueFile[] = files) => {
    const s = state(stored, choice, catalogues);
    return changedClassification(stored, s.proposals, change, "2026-12-04T10:00:00Z", { ...bound, environment: s.snapshot });
  };
  const s13 = (stored: StoredClassification, choice: EnvChoice | null, catalogues: readonly CatalogueFile[] = files) => state(stored, choice, catalogues).view.rows.find((row) => row.id === "S13")!;

  it("has no answer before the frame is set, and takes none in the classification", () => {
    const row = s13(emptyClassification(), null);
    expect([row.options, row.value, row.needs, row.look]).toEqual([[], null, "pick", null]);
    expect(row.evidence).toMatchObject([{ kind: "you", text: expect.stringMatching(/^Die Zielumgebung ist nicht festgelegt\..*ainalyxr schlägt keine vor/) }]);
    expect(() => step(emptyClassification(), { confirm: [{ id: "S13" }] }, null)).toThrow(/erst eine Antwort wählen/);
    for (const choice of [null, lager]) expect(() => step(emptyClassification(), { answer: { id: "S13", value: "lager" } }, choice)).toThrow(/unter „Einsatz und Risiken“/);
    expect(state(emptyClassification(), null).view).toMatchObject({ environment: null });
    expect(state(emptyClassification(), null).view.points).toHaveLength(41);
    // A file that cannot be read is no environment: it counts as gone, not as empty.
    expect(resolveEnv({ kind: "catalogue", key: "kaputt", position: null }, files)).toMatchObject({ file: null, gone: true, label: null });
  });

  it("counts the environment's points from the moment it is set, and names a rule that stands against a place read", () => {
    const { view } = state(emptyClassification(), lager);
    expect(view.points).toHaveLength(45);
    expect(view.environment).toMatchObject({ key: "lager", name: "Arbeitsplatz Lager", builtIn: false, hits: 1, changes: [], tighten: [{ id: "SC2", effect: "off" }, { id: "RE4", effect: "off" }] });
    const row = s13(emptyClassification(), lager);
    expect([row.value, row.options, row.status]).toEqual(["Arbeitsplatz Lager · Fassung 3", ["Arbeitsplatz Lager · Fassung 3"], "open"]);
    expect(row.look).toMatch(/^Eine Regel der Zielumgebung steht gegen das, was ainalyxr gelesen hat\. Das hindert die Einstufung nicht/);
    expect(row.evidence.map((e) => e.kind)).toEqual(["you", "zu", "zu", "fact"]);
    expect(row.evidence[3]).toMatchObject({ text: "Zu EN1 „Keine ausgehenden Verbindungen“: ainalyxr hat einen Netzzugriff gelesen: eine Stelle in einer Datei.", places: [{ path: "a.py", line: 22 }] });
    // S9 describes what the review is held for in the catalogue's words, and says whose they are.
    expect(view.rows.find((x) => x.id === "S9")).toMatchObject({ value: "Arbeitsplatz Lager: Windows, ohne Internet.", evidence: [{ kind: "you", text: expect.stringMatching(/aus deinem Katalog/) }, { kind: "vg" }] });
  });

  it("with an environment not known yet says what the result then does not say", () => {
    const row = s13(emptyClassification(), { kind: "unknown" });
    expect([row.value, row.look, row.needs, row.evidence[0]?.kind]).toEqual(["noch nicht bekannt", null, null, "you"]);
    expect(row.evidence[0]?.text).toMatch(/sagt dann nichts darüber, ob die Software in eine bestimmte Umgebung darf/);
    expect(state(emptyClassification(), { kind: "unknown" }).view.rows.find((x) => x.id === "S9")?.value).toBe("noch nicht bekannt; in der Vorgabe nicht genannt");
  });

  it("binds the confirmation to the catalogue's content: a changed file reopens S13 and says what changed", () => {
    let stored = step(emptyClassification(), { confirm: [{ id: "S13" }] }, lager);
    expect([s13(stored, lager).status, stored.environment?.hash]).toEqual(["confirmed", "h1"]);
    const newer = [file("lager", catalogue({ fassung: 4, punkte: [...raw().punkte.slice(0, 1), { id: "EN2", text: "Nur freigegebene Pakete", pflicht: true, regel: { erlaubte_pakete: ["openpyxl"] } }, { id: "EN6", text: "Protokolliert jede Anmeldung", pflicht: false }] }), "h2")];
    expect(s13(stored, lager, newer).status).toBe("reopened");
    expect(state(stored, lager, newer).view.environment?.changes).toEqual([
      "Fassung 3 → 4.",
      "EN2 geändert: war „Nur freigegebene Pakete“, Pflicht, Regel: erlaubt sind die Pakete Requests, openpyxl; ist „Nur freigegebene Pakete“, Pflicht, Regel: erlaubt sind die Pakete openpyxl.",
      "EN6 neu: „Protokolliert jede Anmeldung“, informiert, nur Text.", "EN3 entfällt: „Läuft ohne Administratorrechte“.", "EN4 entfällt: „Schreibt nur unter dem Benutzerprofil“.",
    ]);
    // Confirmed again, it rests on the new content and nothing is called changed any more.
    stored = step(stored, { confirm: [{ id: "S13" }] }, lager, newer);
    expect([s13(stored, lager, newer).status, stored.environment?.hash, state(stored, lager, newer).view.environment?.changes]).toEqual(["confirmed", "h2", []]);
    // Another environment in the frame opens the answer again; confirmed, it forgets what the old one rested on.
    expect(s13(stored, { kind: "unknown" }, newer).status).toBe("reopened");
    expect(step(stored, { confirm: [{ id: "S13" }] }, { kind: "unknown" }, newer).environment).toBeUndefined();
  });

  it("does not go on counting a catalogue that is gone or no longer readable", () => {
    const stored = step(emptyClassification(), { confirm: [{ id: "S13" }] }, lager);
    for (const gone of [[], [file("lager", null, "h3", "Die Datei ist kein gültiges JSON.")]]) {
      const { view } = state(stored, lager, gone);
      const row = view.rows.find((x) => x.id === "S13")!;
      expect([row.value, row.status, row.needs, view.environment, view.points.length]).toEqual([null, "reopened", "pick", null, 41]);
      expect(row.look).toMatch(/^Der gewählte Katalog „lager“ liegt nicht mehr vor oder ist nicht mehr lesbar\. Seine Punkte zählen nicht mit/);
      expect(() => step(stored, { confirm: [{ id: "S13" }] }, lager, gone)).toThrow(/erst eine Antwort wählen/);
    }
  });
});

describe("what changed between two versions of a catalogue", () => {
  it("names version, description, tightened points and reasons", () => {
    expect(catalogueChanges(catalogue(), catalogue())).toEqual([]);
    expect(catalogueChanges(catalogue(), catalogue({ beschreibung: "Linux.", pflicht: [{ punkt: "SC2", grund: "Anderer Grund." }, { punkt: "SE2", grund: "Eigene Zone." }] })))
      .toEqual(["Die Beschreibung der Umgebung ist geändert.", "SC2: Die Begründung ist geändert.", "SE2 wird neu zur Pflicht gemacht.", "RE4 wird nicht mehr zur Pflicht gemacht."]);
  });
});

describe("the coverage target of TE4 (decision 87)", () => {
  it("is raised by a catalogue, never lowered, and a lower one refuses the whole file", () => {
    expect(catalogue({ abdeckung: 90 }).coverage).toBe(90);
    expect(catalogue().coverage).toBeUndefined();
    expect(error(raw({ abdeckung: 70 }))).toMatch(/abdeckung: eine ganze Zahl von 80 bis 100/);
    expect(error(raw({ abdeckung: 85.5 }))).toMatch(/ganze Zahl/);
    // A catalogue that does nothing but raise the target is not empty.
    expect(error({ ...raw({ abdeckung: 95 }), pflicht: [], punkte: [] })).toBe("gelesen");
    expect(catalogueChanges(catalogue(), catalogue({ abdeckung: 90 }))).toContain("Ziel der Abdeckung 80 % → 90 %.");
  });
});
