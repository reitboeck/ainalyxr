import { describe, expect, it } from "vitest";
import type { Classification, Environment, FindingView, NoteView, PictureView, ReviewPoint, ReviewView, Summary } from "../src/app/api.js";
import { noteGroups, placeText } from "../src/app/notes.js";
import { askEstimate, chunks, citedFiles, environmentLines, environmentQuestions, findingStatus, fitOf, perCall, pointGroups, pointRounds, reviewShort, ruleLines, sheetOf } from "../src/app/review.js";

const point = (id: string, over: Partial<ReviewPoint> = {}): ReviewPoint => ({
  id, group: id.slice(0, 2), question: `Frage ${id}`, met: "", text: "", must: false, why: "", applies: true, source: "AK", notAsked: null,
  verdict: "offen", stored: null, because: "", stale: [], facts: [], claims: [], answer: null, findings: [], outside: null, unremarkable: false, missing: "Dein Urteil.", ...over,
});
const finding = (n: number, point: string, v: FindingView["v"], over: Partial<FindingView> = {}): FindingView => ({
  id: `f${n}`, n, point, answerAt: "a", text: `Aussage ${n}.`, places: [{ path: "a.py", lines: [3, 3], quote: "x", status: "ok" }], v, at: null, earlier: false, stale: false, ...over,
});
const view = (points: ReviewPoint[], over: Partial<ReviewView> = {}): ReviewView => ({
  points, former: [], rule: { holds: false, must: 1, counts: { offen: 1, auto: 0, erfuellt: 0, nicht: 0, na: 0, risiko: 0 }, blocking: ["GD0"], stale: [], roles: "eine Person" },
  decision: null, findings: points.flatMap((p) => p.findings), need: "normal", hostile: false, state: "abc", ...over,
});
const cls = { points: [{ id: "MI1", applies: true }, { id: "SE1", applies: false, source: "katalog" }, { id: "EN2", applies: false, source: "zielumgebung" }], fixed: { at: "2026-12-04T10:00:00Z" }, need: "normal" } as unknown as Classification;
const summary = { threat: "ki-fehler", state: "abc", frame: { label: "Einzelplatz" } } as unknown as Summary;

describe("the plan of check points", () => {
  it("is grouped in the catalogue's order with mandatory points first, names what does not apply, and offers only the unremarkable for bulk", () => {
    const g = pointGroups(view([point("GD0", { must: true }), point("MI1"), point("MI2", { must: true }), point("MI3", { unremarkable: true, verdict: "auto" })]), cls);
    expect(g.map((x) => x.key)).toEqual(["GD", "MI", "SE", "EN"]);
    expect(g[1]?.points.map((p) => p.id)).toEqual(["MI2", "MI1", "MI3"]);
    expect(g[1]?.quiet).toEqual(["MI3"]);
    expect(g[2]).toMatchObject({ points: [], skipped: ["SE1"] });
    expect(g[3]).toMatchObject({ points: [], skipped: ["EN2"] });
  });
});

describe("a question about check points", () => {
  it("is estimated from one point and what each further point adds, and says whether it fits", () => {
    const ask = { one: { inputTokens: 10_000, outputTokens: 3_700, outputBasis: "geschätzt" }, perPointInput: 400, perPointOutput: 2_500 };
    expect(askEstimate(ask, 1)).toEqual(ask.one);
    expect(askEstimate(ask, 3)).toMatchObject({ inputTokens: 10_800, outputTokens: 8_700 });
    expect(fitOf(askEstimate(ask, 3), { context: 20_000, output: 8_000 })).toBe("output_too_large");
    expect(fitOf(askEstimate(ask, 3), { context: 15_000, output: 9_000 })).toBe("input_too_large");
    expect(fitOf(askEstimate(ask, 3), null)).toBe("fits");
  });

  it("brings the notes of the files a point's facts and findings cite", () => {
    const p = point("DF2", { facts: [{ kind: "fact", text: "x", places: [{ path: "b.py", line: 1 }] }], findings: [finding(1, "DF2", "offen")] });
    expect(citedFiles(p)).toEqual(["a.py", "b.py"]);
  });
});

describe("the rounds of questions (decision 84)", () => {
  const round = (key: string, order: number, title = key) => ({ round: { key, title, order } });
  const answer = (stale: string[] = []) => ({ at: "a", deviation: "nein" as const, reason: "r", unseen: [], with: [], stale, run: null });

  it("gather the points by round in the round order, fixed points first, and leave out points of no round", () => {
    const v = view([
      point("GD0", { notAsked: "nie", round: null }),
      point("GD3", { ...round("abgleich", 4) }),
      point("DF2", { ...round("daten", 1) }),
      point("UB3", { ...round("abgleich", 4) }),
      point("GD5", { ...round("vorgabe SPEC.md", 5, "Vorgabe SPEC.md") }),
      point("MI2", { round: null }),
      point("CX2", { ...round("aussen", 0) }),
    ]);
    const r = pointRounds(v, () => false);
    expect(r.map((x) => x.key)).toEqual(["aussen", "daten", "abgleich", "vorgabe SPEC.md"]);
    expect(r[2]).toMatchObject({ points: ["UB3", "GD3"], open: ["UB3", "GD3"], running: [] });
  });

  it("ask only points without a current answer, and keep running ones apart", () => {
    const v = view([
      point("CX2", { ...round("aussen", 0), answer: answer() }),
      point("DF1", { ...round("aussen", 0), answer: answer(["a.py"]) }),
      point("DF3", { ...round("aussen", 0) }),
      point("SE1", { ...round("aussen", 0) }),
    ]);
    const [r] = pointRounds(v, (id) => id === "SE1");
    expect(r).toMatchObject({ points: ["CX2", "DF1", "DF3"], open: ["DF1", "DF3"], running: ["SE1"] });
  });

  it("are cut into even parts that each fit into a call of the chosen model", () => {
    const ask = { one: { inputTokens: 10_000, outputTokens: 3_700, outputBasis: "geschätzt" }, perPointInput: 400, perPointOutput: 2_500 };
    expect(perCall(ask, { context: 200_000, output: 32_000 }, 30)).toBe(12);
    expect(perCall(ask, null, 30)).toBe(30);
    expect(perCall(ask, { context: 200_000, output: 3_000 }, 30)).toBe(0);
    const ids = Array.from({ length: 25 }, (_, i) => `GD${i + 1}`);
    expect(chunks(ids, 12).map((c) => c.length)).toEqual([9, 9, 7]);
    expect(chunks(ids, 12).flat()).toEqual(ids);
    expect(chunks(ids, 0)).toEqual([]);
    expect(chunks([], 5)).toEqual([]);
  });
});

describe("the rule and the status line", () => {
  it("count the mandatory points and say how far the review is", () => {
    const v = view([point("GD0", { must: true, verdict: "risiko" }), point("MI1", { verdict: "auto" })], { decision: { v: "darfnicht", stale: ["x"] } as ReviewView["decision"] });
    expect(reviewShort(v)).toBe("Geurteilt: 1 von 2 · Regel offen · Einsatz abgelehnt (veraltet)");
    expect(ruleLines(v).counts).toBe("0 erfüllt · 0 Restrisiko · 0 nicht erfüllt · 1 offen");
    expect(ruleLines(view([], { rule: { ...v.rule, stale: ["DF2"] } })).counts).toMatch(/ · davon 1 veraltet$/);
  });
});

describe("the check sheet", () => {
  const points = [
    point("GD0", { must: true, verdict: "risiko", stored: { v: "risiko", at: "2026-12-04T11:00:00Z", reason: "Vorgabe kurz.", prev: { v: "offen", at: null }, files: {} } }),
    point("DF2", { must: true, verdict: "nicht", because: "folgt aus Befund B1", missing: "Nicht erfüllt. Für die Regel bleibt, das Restrisiko anzunehmen.", findings: [finding(1, "DF2", "stimmt"), finding(2, "DF2", "stimmtnicht"), finding(3, "DF2", "offen", { earlier: true })] }),
    point("MI2", { verdict: "erfuellt", stored: { v: "erfuellt", at: "2026-12-04T11:00:00Z", reason: "gesammelt", prev: null, files: {}, bulk: true } }),
    point("MI1", { verdict: "erfuellt", stale: ["a.py"], missing: "Das Urteil ruht auf a.py. Setz es neu." }),
    point("NA2", { notAsked: "kein Werkzeug" }),
  ];
  it("shows a newer deviation as a separate AI statement in the sheet, leaving the verdict in place", () => {
    const sheet = sheetOf(view([point("MA1", { verdict: "erfuellt", newDeviation: true })]), summary, cls);
    expect(sheet[0]?.lines.join(" ")).toMatch(/MA1.*KI.*Abweichung/);
    expect(sheet[3]?.lines.join(" ")).toContain("Aufbau mit der Vorgabe vergleichen (MA1) erfüllt");
  });

  const sheet = sheetOf(view(points), summary, cls);

  it("has the five parts in the decided order", () => {
    expect(sheet.map((p) => p.title)).toEqual(["Prüfplan, Annahmen und Stand", "Befunde, die stimmen oder offen sind", "Prüfpunkte, die nicht erfüllt oder offen sind, mit dem, was fehlt", "Geurteilte Punkte (2)", "Was nicht geprüft wurde", "Zielumgebung: Katalog, Bild und Vergleich"]);
  });

  it("says what the assumption leaves out and who judged", () => {
    expect(sheet[0]?.lines).toContain("Bei „nur KI-Fehler“ sagt dieser Bogen nichts über absichtlich Verborgenes.");
    expect(sheet[0]?.lines.at(-1)).toMatch(/^Rolle: Prüfer, zugleich Entscheider/);
  });

  it("keeps an earlier finding on the sheet as long as it blocks the point", () => {
    const old = finding(7, "DF2", "stimmt", { earlier: true });
    const row = (fixed: boolean) => sheetOf(view([point("DF2", { findings: [{ ...old, fixed }] })]), summary, cls)[1]!.lines;
    expect(row(false).join(" ")).toMatch(/B7.*früheren Antwort/);
    expect(row(true).join(" ")).not.toContain("B7");
  });

  it("distinguishes an accepted answer, its quote, further work and the verdict", () => {
    const f = finding(1, "DF2", "stimmt", { places: [], challenges: [{ revision: 3, at: "t", status: "failed", stale: false }] });
    expect(findingStatus(f)).toEqual({ execution: "Antwort erhalten", evidence: "Kein Zitat",
      work: "Kein weiterer Schritt dokumentiert", judgement: "stimmt" });
  });

  it("lists only findings that hold or are open, of the latest answer", () => {
    expect(sheet[1]?.lines).toEqual(["B1 an Prüfen, ob Geheimnisse auf dem vorgesehenen Weg bleiben (DF2) (stimmt): Aussage 1."]);
  });

  it("puts stale verdicts with the open points, and residual risks with what stood before", () => {
    expect(sheet[2]?.lines).toEqual([
      "Prüfen, ob Geheimnisse auf dem vorgesehenen Weg bleiben (DF2) (Pflicht) nicht erfüllt: Nicht erfüllt. Für die Regel bleibt, das Restrisiko anzunehmen.",
      "Aufgaben der einzelnen Bausteine klären (MI1) erfüllt, veraltet: Das Urteil ruht auf a.py. Setz es neu.",
      "Meldungen der statischen Codeprüfung auswerten (NA2) offen: Dein Urteil.",
    ]);
    expect(sheet[3]?.lines[0]).toMatch(/^Projektvorgaben prüfen und übernehmen \(GD0\) \(Pflicht\) Restrisiko akzeptiert \(vorher: offen\): Vorgabe kurz · /);
    expect(sheet[3]?.lines[1]).toMatch(/^Abhängigkeiten und Kreise zwischen Bausteinen prüfen \(MI2\) erfüllt, gesammelt bestätigt · /);
  });

  it("names what was not checked: points that do not apply, the guidance, execution, points no model was asked about", () => {
    expect(sheet[4]?.lines).toEqual([
      "Laut Prüfplan gelten nicht: Zugriffsschutz an allen Eingängen prüfen (SE1) · Regel am Einsatzort (EN2).",
      "Die Vorgabe ist nicht in einzelne Aussagen zerlegt und angenommen; GD0 steht für sie als Ganzes.",
      "Nichts aus dem Projekt wurde ausgeführt, und kein Test lief in ainalyxr.",
      "Keiner KI vorgelegt: Projektvorgaben prüfen und übernehmen (GD0) · Prüfen, ob Geheimnisse auf dem vorgesehenen Weg bleiben (DF2) · Abhängigkeiten und Kreise zwischen Bausteinen prüfen (MI2) · Aufgaben der einzelnen Bausteine klären (MI1).",
    ]);
  });

  it("says of an accepted guidance how much of it no statement covers and how many statements are struck", () => {
    const split = { view: { accepted: { at: "x", ids: ["GD1"], need: "normal", stale: [] }, current: true,
      files: [{ uncoveredLines: 4, excluded: null }, { uncoveredLines: 9, excluded: { reason: "r", at: "t" } }], statements: [{ struck: null }, { struck: { reason: "r", at: "t" } }] } } as unknown as NonNullable<Summary["split"]>;
    expect(sheetOf(view(points), { ...summary, split }, cls)[4]?.lines[1]).toBe("Die Vorgabe ist in Aussagen zerlegt und angenommen. 4 Zeilen mit Text gehören zu keiner Aussage; eine Aussage ist gestrichen.");
  });
});

describe("a note at a check point", () => {
  it("is named by its point and listed after the classification", () => {
    const note = (anchor: NoteView["anchor"]): NoteView => ({ id: JSON.stringify(anchor), at: "2026-12-04T10:00:00Z", changed: null, anchor, text: "x", version: "v1", now: "gleich" });
    expect(placeText({ kind: "point", id: "DF2" }, { DF2: "Verlässt ein Geheimnis den vorgesehenen Weg?" })).toBe("Prüfpunkt Verlässt ein Geheimnis den vorgesehenen Weg? (DF2)");
    const groups = noteGroups([note({ kind: "point", id: "EN1" }), note({ kind: "point", id: "DF2" }), note({ kind: "classification", id: "S2" }), note({ kind: "point", id: "GD0" })]);
    expect(groups.map((g) => g.title)).toEqual(["Zum Prüfplan", "Zu Prüfpunkten"]);
    expect(groups[1]?.notes.map((n) => (n.anchor as { id: string }).id)).toEqual(["GD0", "DF2", "EN1"]);
  });
});

describe("the target environment in the check sheet (decision 74)", () => {
  it("shows each selected environment requirement verbatim without unselected points", () => {
    const points = [point("EN3", { question: "<local>  example" }), point("MA1"), point("EN4"), point("SN1", { group: "EN" })];
    expect(environmentQuestions(points, ["MA1", "EN3", "EN3"])).toEqual([{ id: "EN3", text: "<local>  example" }]);
    expect(environmentQuestions(points, ["MA1"])).toEqual([]);
    expect(environmentQuestions(points, ["SN1"])).toEqual([{ id: "SN1", text: "Frage SN1" }]);
  });

  const env = (over: Partial<Environment> = {}): Environment => ({
    key: "netz", name: "Hausnetz", version: "2", owner: "Beispielteam", about: "", file: "netz.json", hash: "0123456789abcdef0123", modified: "",
    builtIn: false, tighten: [], own: [], hits: 0, changes: [], picture: null, ...over,
  });
  const picture = (over: Partial<PictureView> = {}): PictureView => ({
    zones: ["Intern"], nodes: [{ id: "n1", zone: "Intern", name: "App-Server", kind: "", foreign: false, names: [], services: [{ id: "s1", name: "Web", protocol: "https", port: 443 }] }],
    ways: [], wayKinds: [], position: { node: "n1", service: "s1" }, lost: null,
    out: [{ protocol: "smtp", target: "mail.example.org", count: 2, places: [], state: "none", text: "Im Bild führt kein Weg dorthin.", claims: [] }],
    inbound: { state: "ok", title: "Eingehend", text: "Ein Dienst wird gelesen", reach: "", count: 1, places: [] },
    idle: ["https zu Proxy"], claims: [], summary: null, protocols: [], ...over,
  });

  it("says that none was set, never that nothing stands against", () => {
    expect(environmentLines(null)).toEqual(["Keine Zielumgebung festgelegt; nichts wurde mit einer verglichen."]);
  });

  it("names the catalogue as the user's statement, the picture, the position and each comparison as a fact", () => {
    const own = [{ id: "EN1", text: "", must: true, rule: "kein smtp", state: "hit" as const, result: "smtp in 2 Dateien gelesen", places: [], look: null, limit: null }];
    expect(environmentLines(env({ picture: picture(), own }))).toEqual([
      "Katalog „Hausnetz“, Fassung 2, Datei netz.json, Prüfsumme 0123456789abcdef, verantwortlich: Beispielteam. Deine Angabe, nicht von ainalyxr geprüft.",
      "Verschärft 0 Punkte des Katalogs; ein eigener Punkt.",
      "Bild: 1 Zone, 1 Knoten, 0 Wege.",
      "Das Projekt steht auf App-Server, als Dienst Web (https 443).",
      "Verbindung smtp zu mail.example.org (2 Stellen): Im Bild führt kein Weg dorthin.",
      "Eingehend: Ein Dienst wird gelesen.",
      "Wege aus dem Knoten des Projekts, für die nichts gelesen wurde: https zu Proxy.",
      "EN1: smtp in 2 Dateien gelesen.",
      "Ein Vergleich mit dem ohne KI Gelesenen, kein Urteil. „Nichts dagegen gefunden“ heißt nicht „passt“.",
    ]);
  });

  it("says when the project does not stand in the picture or the catalogue has none", () => {
    expect(environmentLines(env({ picture: picture({ position: null }) }))).toContain("Das Projekt steht nicht im Bild; Verbindungen wurden mit keinem Weg verglichen.");
    expect(environmentLines(env())).toContain("Der Katalog hat kein Bild; Verbindungen wurden mit keinem Weg verglichen.");
    expect(environmentLines(env({ builtIn: true, version: "Fassung 3" }))[0]).toBe("Eingebaute Lage „Hausnetz“, Fassung 3.");
  });
});
