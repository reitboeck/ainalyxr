import { describe, expect, it } from "vitest";
import {
  changedClassification, classify, emptyClassification, guidanceHitsOf, isTestPath, packagesOf, POINTS, pointsFor, proposalsOf, QUESTIONS, readChange, readClassification, resolveEnv, signalsOf,
  type Change, type Conditions, type Proposal, type Readings, type StoredClassification,
} from "../src/index.js";

// The classification decides which check points become mandatory. A wrong pre-set answer that
// nobody sees, or a "no" that only means "not found", would switch a mandatory point off unsaid.

const readings = (over: Partial<Readings> = {}): Readings => ({
  effects: [], signals: [], links: [], guidance: [], packages: [], packageFiles: [], unreadablePackageFiles: [], notReadPackageFiles: [], tests: [], known: new Set(["a.py", "b.py"]), ...over,
});
const by = (proposals: readonly Proposal[], id: string) => proposals.find((p) => p.id === id)!;
const all: Conditions = { S2: true, S3: true, S4: true, S5: true, S7: true, S8: true, tests: true, trennung: true, ausschluss: true };
const none: Conditions = { S2: false, S3: false, S4: false, S5: false, S7: false, S8: false, tests: false, trennung: false, ausschluss: false };
const bound = { state: "abc", overviewAt: "2026-12-04T09:00:00Z" };
const apply = (stored: StoredClassification, proposals: readonly Proposal[], change: Change, now = "2026-12-04T10:00:00Z") => changedClassification(stored, proposals, change, now, bound);

describe("the table of check points", () => {
  it("has the 41 points and the counts the decisions name", () => {
    expect(POINTS).toHaveLength(41);
    expect(new Set(POINTS.map((p) => p.id)).size).toBe(41);
    expect(pointsFor(all, false, false).filter((p) => p.must)).toHaveLength(11);
    // TE4 to TE6 (decision 87) and DO1, DO2 (decision 88) are mandatory at high need only.
    expect(pointsFor(all, true, false).filter((p) => p.must)).toHaveLength(31);
    expect(pointsFor(all, true, true).filter((p) => !p.must)).toHaveLength(9);
  });

  it("makes no point mandatory that does not apply", () => {
    const points = pointsFor(none, true, true);
    expect(points.filter((p) => !p.applies).map((p) => p.id)).toEqual(["CX2", "MA2", "LY1", "DS1", "DS2", "DS3", "DF2", "DF3", "RE1", "RE3", "RE4", "SE1", "SE3", "SC1", "SC2", "SC3", "TE2", "TE4", "TE5", "TE6", "UB3"]);
    expect(points.filter((p) => !p.applies && p.must)).toEqual([]);
  });

  it("adds three points under the assumption of a hostile source and says why", () => {
    const added = pointsFor(none, false, true).filter((p) => p.why !== "");
    expect(added.map((p) => [p.id, p.must])).toEqual([["NA3", true], ["SE4", true]]);
    expect(pointsFor({ ...none, S8: true }, false, true).find((p) => p.id === "SC2")).toMatchObject({ must: true, why: "wegen „feindliche Quelle“" });
    // At high need SE4 and SC2 are mandatory anyway; the reason is then not the assumption.
    expect(pointsFor(all, true, true).filter((p) => p.why !== "").map((p) => p.id)).toEqual(["NA3"]);
  });
});

describe("hints read without AI", () => {
  it("finds a listening entry, writing, concurrency and names of secrets, each with its line", () => {
    const text = ["import socket", "srv.bind((host, 80))", "# server.listen(5)", "open(path, 'w').write(x)", "open(path)", "threading.Thread(target=f).start()", "api_key = load()", "token = next_token()"].join("\n");
    expect(signalsOf("a.py", text).map((s) => [s.kind, s.line])).toEqual([["Eingang", 2], ["Schreiben", 4], ["Nebenläufig", 6], ["Geheimnis", 7]]);
  });

  it("reads words of the guidance as hints and keeps the line", () => {
    const hits = guidanceHitsOf("README.md", "# Lager\n- Läuft unter Windows.\nDer Kern darf nicht ins Netz.\nDas Kennwort steht nie im Log.");
    expect(hits.map((h) => [h.kind, h.line, h.word])).toEqual([["Umgebung", 2, "Windows"], ["Ausschluss", 3, "darf nicht"], ["Geheimnis", 4, "Kennwort"]]);
    expect(hits[0]?.quote).toBe("Läuft unter Windows.");
  });

  it("reads third-party packages from project files and leaves the project's own out", () => {
    expect(packagesOf("package.json", '{\n "dependencies": {\n  "left": "1.0.0",\n  "@own/core": "workspace:*"\n },\n "devDependencies": { "vitest": "5.0.0" }\n}')).toEqual([
      { file: "package.json", line: 3, name: "left" }, { file: "package.json", line: 6, name: "vitest" }]);
    expect(packagesOf("pyproject.toml", '[project]\nname = "x"\ndependencies = [\n  "requests[security]>=2; extra == \'dev\'",\n  "httpx",\n]\n[tool.other]\ndependencies = ["nope"]')?.map((p) => [p.name, p.line])).toEqual([["requests", 4], ["httpx", 5]]);
    expect(packagesOf("sub/requirements.txt", "# x\nrequests==2.0\n-r other.txt\n\nPyYAML")?.map((p) => p.name)).toEqual(["requests", "PyYAML"]);
    expect(packagesOf("pom.xml", "<project><artifactId>mine</artifactId>\n<dependency>\n<artifactId>guava</artifactId>\n</dependency></project>")?.map((p) => p.name)).toEqual(["guava"]);
    expect(packagesOf("go.mod", "module x\nrequire (\n\tgithub.com/a/b v1.2.3\n)\nrequire golang.org/x/net v0.1.0")?.map((p) => p.name)).toEqual(["github.com/a/b", "golang.org/x/net"]);
    expect(packagesOf("Cargo.toml", '[package]\nname = "x"\n[dependencies]\nserde = "1"\nmine = { path = "../mine" }')?.map((p) => p.name)).toEqual(["serde"]);
  });

  it("says that a project file could not be read instead of reading nothing from it", () => {
    expect(packagesOf("package.json", "{ kaputt")).toBeNull();
    expect(packagesOf("setup.py", "install_requires=['x']")).toBeNull();
  });

  it("knows a test by its path or name only", () => {
    expect(["tests/a.py", "src/test_x.py", "x_test.go", "a/b.spec.ts", "src/FooTest.java"].map(isTestPath)).toEqual([true, true, true, true, true]);
    expect(["src/latest.py", "contest/a.py", "attest.ts"].map(isTestPath)).toEqual([false, false, false]);
  });
});

describe("pre-set answers and their origin", () => {
  it("pre-sets every row and never a pick the user has to make", () => {
    const proposals = proposalsOf(readings(), {}, "ki-fehler");
    expect(proposals.map((p) => p.id)).toEqual(QUESTIONS.map((q) => q.id));
    expect(["S10", "S11", "S13"].map((id) => by(proposals, id).value)).toEqual([null, null, null]);
    expect(by(proposals, "S12").value).toBe("nur KI-Fehler");
    expect(by(proposalsOf(readings(), {}, null), "S12").value).toBeNull();
  });

  it("marks a pre-set no as nothing found, not as a finding", () => {
    const proposals = proposalsOf(readings(), {}, "ki-fehler");
    for (const id of ["S2", "S3", "S4", "S5", "S6", "S7", "S8", "tests", "trennung", "ausschluss"]) expect(by(proposals, id)).toMatchObject({ pre: false, found: false, look: null });
  });

  it("lets a fact decide against a missing claim and names the contradiction", () => {
    const s3 = by(proposalsOf(readings({ effects: [{ file: "a.py", line: 22, kind: "Netz" }] }), { L8: [] }, "ki-fehler"), "S3");
    expect(s3).toMatchObject({ pre: true, found: true });
    expect(s3.look).toMatch(/widersprechen sich/);
    expect(s3.evidence[0]).toMatchObject({ kind: "fact", places: [{ path: "a.py", line: 22 }] });
  });

  it("pre-sets yes on a claim alone and says that only the model names it", () => {
    const answer = { L8: [{ art: "Netz", gegenstelle: "Abgleichserver", fundstellen: [{ datei: "a.py", zeilen: "7-9" }, { datei: "erfunden.py", zeilen: "1" }] }] };
    const proposals = proposalsOf(readings(), answer, "ki-fehler");
    expect(by(proposals, "S3")).toMatchObject({ pre: true, found: true });
    expect(by(proposals, "S3").look).toMatch(/Nur der Projektüberblick/);
    expect(by(proposals, "S3").evidence[1]).toMatchObject({ kind: "ai", places: [{ path: "a.py", line: 7 }] });
    // The overview does not say whether anything comes in: no "yes" for S2 from it, but a look of its own.
    expect(by(proposals, "S2")).toMatchObject({ pre: false, found: false });
    expect(by(proposals, "S2").look).toMatch(/sagt aber nicht, ob etwas eingeht/);
  });

  it("has no contradiction where fact and claim agree", () => {
    const proposals = proposalsOf(readings({ effects: [{ file: "a.py", line: 2, kind: "Netz" }], packages: [{ file: "pyproject.toml", line: 9, name: "requests" }], packageFiles: ["pyproject.toml"] }),
      { L8: [{ art: "Netz", gegenstelle: "Server" }], L3: [{ art: "Abhängigkeit", inhalt: "requests" }] }, "ki-fehler");
    expect([by(proposals, "S3").look, by(proposals, "S8").look]).toEqual([null, null]);
    expect(by(proposals, "S8").evidence[0]?.text).toBe("Die Projektdatei nennt ein Fremdpaket: requests.");
  });

  it("names a project file it could not read, and what it looked for when there is none", () => {
    expect(by(proposalsOf(readings({ unreadablePackageFiles: ["package.json"] }), {}, null), "S8").evidence.map((e) => e.text).join(" ")).toMatch(/Keine Projektdatei gefunden.*package\.json, pyproject\.toml.*Nicht in ihrer Form lesbar.*package\.json/);
  });

  it("names at S8 the project files it did not read (decision 74)", () => {
    const s8 = by(proposalsOf(readings({ packageFiles: ["pom.xml"], notReadPackageFiles: [{ path: "backend/pom.xml", why: "scope" }] }), {}, null), "S8");
    expect(s8.evidence.at(-1)).toMatchObject({ kind: "fact", text: expect.stringMatching(/^Nicht gelesen, weil der Umfang sie ausschließt: backend\/pom\.xml\./), places: [{ path: "backend/pom.xml", line: 1 }] });
  });

  it("shows the model's words as the model's, also where it retells the guidance", () => {
    const s1 = by(proposalsOf(readings(), { L1: { aussage: "Führt einen Lagerbestand.", vorgabe_sagt: "Lagerbuch für einen Arbeitsplatz" } }, null), "S1");
    expect(s1.value).toBe("Führt einen Lagerbestand.");
    expect(s1.evidence.map((e) => e.kind)).toEqual(["ai", "ai"]);
    expect(by(proposalsOf(readings(), {}, null), "S1").value).toBeNull();
  });

  it("takes the separation the guidance demands from the overview and the exclusions from the guidance", () => {
    const guidance = guidanceHitsOf("AGENTS.md", "Do not add dependencies.");
    const proposals = proposalsOf(readings({ guidance }), { L4: { muster_vorgabe: "Kern ohne Oberfläche" } }, null);
    expect(by(proposals, "trennung")).toMatchObject({ pre: true, evidence: [{ kind: "ai" }] });
    expect(by(proposals, "ausschluss")).toMatchObject({ pre: true, evidence: [{ kind: "vg", places: [{ path: "AGENTS.md", line: 1 }] }] });
    expect(by(proposalsOf(readings(), { L4: { muster_vorgabe: "keines genannt" } }, null), "trennung").pre).toBe(false);
  });
});

describe("confirming, changing and laying down", () => {
  // The frame is set before the classification; "not known yet" is the answer S13 then confirms.
  const unknown = resolveEnv({ kind: "unknown" }, []);
  const proposals = proposalsOf(readings({ effects: [{ file: "a.py", line: 22, kind: "Netz" }] }), { L1: { aussage: "Ein Lagerbuch." }, L8: [] }, "ki-fehler", unknown);
  const picks = (s: StoredClassification) => ["S10:normal", "S11:nicht bekannt"].reduce((acc, item) => apply(acc, proposals, { answer: { id: item.split(":")[0]!, value: item.split(":")[1]! } }), s);
  const confirmAll = (s: StoredClassification, ps = proposals, now?: string) => apply(s, ps, { confirm: classify(ps, s).rows.filter((r) => r.status !== "confirmed").map((r) => ({ id: r.id })) }, now);

  it("round-trips a complete classification and rejects a damaged choice or binding as a whole", () => {
    const fixed = apply(confirmAll(picks(emptyClassification())), proposals, { fix: true });
    const data = JSON.parse(JSON.stringify(fixed));
    expect(readClassification(data)).toEqual(fixed);
    expect(readClassification({ ...data, fixed: { at: data.fixed.at } })).toEqual(emptyClassification());
    for (const value of ["low", true, null, undefined]) {
      const answers = { ...data.answers, S10: { ...data.answers.S10, value } };
      expect(readClassification({ ...data, answers })).toEqual(emptyClassification());
    }
  });

  it("starts with nothing confirmed and counts the points with normal need", () => {
    const view = classify(proposals, emptyClassification());
    expect([view.total, view.confirmed, view.need, view.fixed]).toEqual([16, 0, null, null]);
    expect(view.rows.filter((r) => r.bulk).map((r) => r.id)).toEqual(["S1", "S2", "S4", "S5", "S6", "S7", "S8", "S9", "tests", "trennung", "ausschluss"]);
    expect(view.rows.filter((r) => r.needs === "pick").map((r) => r.id)).toEqual(["S10", "S11"]);
    expect(view.rows.find((r) => r.id === "S13")).toMatchObject({ value: "noch nicht bekannt", options: ["noch nicht bekannt"], bulk: false });
    expect(view.points.filter((p) => p.must).map((p) => p.id)).toEqual(["CX2", "DF3", "TE3", "UB2"]);
  });

  it("changes the points at once when an answer changes, before it is confirmed", () => {
    const stored = apply(emptyClassification(), proposals, { answer: { id: "S8", value: true } });
    const view = classify(proposals, stored);
    expect(view.rows.find((r) => r.id === "S8")).toMatchObject({ value: true, changed: true, needs: "reason", bulk: false, status: "open" });
    expect(view.points.filter((p) => p.must).map((p) => p.id)).toContain("SC1");
  });

  it("refuses to confirm a departure without a reason, and keeps the reason given", () => {
    const stored = apply(emptyClassification(), proposals, { answer: { id: "S3", value: false } });
    expect(() => apply(stored, proposals, { confirm: [{ id: "S3", reason: "  " }] })).toThrow(/nennt einen Grund/);
    const done = apply(stored, proposals, { confirm: [{ id: "S3", reason: " Der Abgleich ist stillgelegt. " }] });
    expect(classify(proposals, done).rows.find((r) => r.id === "S3")).toMatchObject({ value: false, reason: "Der Abgleich ist stillgelegt.", status: "confirmed" });
    // Back to the pre-set answer: the reason has nothing left to explain.
    expect(apply(done, proposals, { answer: { id: "S3", value: true } }).answers["S3"]).toEqual({});
  });

  it("refuses to confirm a pick that was not made and an answer that is not on offer", () => {
    expect(() => apply(emptyClassification(), proposals, { confirm: [{ id: "S10" }] })).toThrow(/erst eine Antwort wählen/);
    expect(() => apply(emptyClassification(), proposals, { answer: { id: "S10", value: "sehr hoch" } })).toThrow(/nicht zur Wahl/);
    expect(() => apply(emptyClassification(), proposals, { answer: { id: "S2", value: "ja" } })).toThrow(/ja oder nein/);
    expect(() => apply(emptyClassification(), proposals, { answer: { id: "S99", value: true } })).toThrow(/Unbekannte Frage/);
  });

  it("lays down only when every answer is confirmed, and names what is open", () => {
    expect(() => apply(emptyClassification(), proposals, { fix: true })).toThrow(/Offen: S1, S2/);
    const fixed = apply(confirmAll(picks(emptyClassification())), proposals, { fix: true }, "2026-12-04T11:00:00Z");
    expect(classify(proposals, fixed).fixed).toEqual({ at: "2026-12-04T11:00:00Z", ...bound });
    expect(() => apply(fixed, proposals, { answer: { id: "S2", value: true } })).toThrow(/festgelegt/);
    expect(() => apply(fixed, proposals, { reopen: "S2" })).toThrow(/festgelegt/);
    expect(classify(proposals, apply(fixed, proposals, { fix: false })).fixed).toBeNull();
  });

  it("reopens only the answers whose basis changed, and no longer counts as laid down", () => {
    const fixed = apply(confirmAll(picks(emptyClassification())), proposals, { fix: true }, "2026-12-04T11:00:00Z");
    // The renewed overview now names the network: the contradiction at S3 is gone.
    const renewed = proposalsOf(readings({ effects: [{ file: "a.py", line: 22, kind: "Netz" }] }), { L1: { aussage: "Ein Lagerbuch." }, L8: [{ art: "Netz", gegenstelle: "Server" }] }, "ki-fehler", unknown);
    const view = classify(renewed, fixed);
    // S2 too: the overview now names the network without saying whether anything comes in.
    expect(view.reopened).toEqual(["S2", "S3"]);
    expect([view.fixed, view.wasFixed?.at, view.confirmed]).toEqual([null, "2026-12-04T11:00:00Z", 14]);
    // Confirming again does not lay it down by itself: that is a decision of its own.
    const again = confirmAll(fixed, renewed, "2026-12-04T12:00:00Z");
    expect([classify(renewed, again).confirmed, classify(renewed, again).fixed]).toEqual([16, null]);
    expect(classify(renewed, apply(again, renewed, { fix: true }, "2026-12-04T12:01:00Z")).fixed?.at).toBe("2026-12-04T12:01:00Z");
  });

  it("keeps the user's own answer when its basis changes, but asks for it again", () => {
    let stored = apply(emptyClassification(), proposals, { answer: { id: "S3", value: false } });
    stored = apply(stored, proposals, { confirm: [{ id: "S3", reason: "stillgelegt" }] });
    const renewed = proposalsOf(readings({ effects: [{ file: "a.py", line: 22, kind: "Netz" }] }), { L8: [{ art: "Netz", gegenstelle: "Server" }] }, "ki-fehler");
    expect(classify(renewed, stored).rows.find((r) => r.id === "S3")).toMatchObject({ value: false, changed: true, reason: "stillgelegt", status: "reopened" });
  });

  it("takes the threat assumption from the project and reopens its row when it changes", () => {
    const stored = apply(emptyClassification(), proposals, { confirm: [{ id: "S12" }] });
    expect(classify(proposals, stored).rows.find((r) => r.id === "S12")).toMatchObject({ value: "nur KI-Fehler", status: "confirmed" });
    const hostile = proposalsOf(readings(), {}, "feindliche-quelle");
    expect(classify(hostile, stored)).toMatchObject({ hostile: true, reopened: ["S12"] });
    expect(classify(hostile, stored).points.find((p) => p.id === "NA3")?.must).toBe(true);
  });

  it("lets a description be replaced by the user's own words", () => {
    const stored = apply(emptyClassification(), proposals, { answer: { id: "S1", value: "  Lagerverwaltung   für einen Platz " } });
    expect(classify(proposals, stored).rows.find((r) => r.id === "S1")).toMatchObject({ value: "Lagerverwaltung für einen Platz", changed: true, preText: "Ein Lagerbuch.", needs: null, bulk: false });
    expect(classify(proposals, apply(stored, proposals, { answer: { id: "S1", value: null } })).rows.find((r) => r.id === "S1")).toMatchObject({ value: "Ein Lagerbuch.", changed: false });
    expect(() => apply(emptyClassification(), proposals, { answer: { id: "S1", value: " " } })).toThrow(/leer/);
  });
});

describe("a change from outside", () => {
  it("is read in its four forms and refused in any other", () => {
    expect(readChange({ fix: true })).toEqual({ fix: true });
    expect(readChange({ reopen: "S2" })).toEqual({ reopen: "S2" });
    expect(readChange({ confirm: [{ id: "S2" }, { id: "S3", reason: "x" }] })).toEqual({ confirm: [{ id: "S2" }, { id: "S3", reason: "x" }] });
    expect(readChange({ answer: { id: "S2", value: null } })).toEqual({ answer: { id: "S2", value: null } });
    for (const bad of [null, {}, { confirm: [] }, { confirm: [{ id: 3 }] }, { answer: { id: "S2", value: 3 } }, { answer: { value: true } }, { fix: "ja" }]) expect(readChange(bad)).toBeNull();
  });
});
