import { describe, expect, it } from "vitest";
import type { Classification, ClassRow, Environment, Frame, Summary } from "../src/app/api.js";
import { classLine, classShort, confirmLabel, envName, envNotes, followOf, frameGuide, frameLacks, frameLine, headNotes, lacks, lookRows, optionBrief, optionHits, pathPieces, presetNote } from "../src/app/classification.js";

// The page must not make an answer look like more than it is: a pre-set "no" that only means
// "not found", a figure that is still provisional, a classification that no longer holds.

const row = (over: Partial<ClassRow> = {}): ClassRow => ({
  id: "S2", label: "S2", group: "tut", title: "Nimmt Verbindungen an", kind: "yn", options: [], switches: "", pre: false, found: false, preText: null,
  value: false, changed: false, reason: "", evidence: [], look: null, status: "open", needs: null, bulk: true, labels: {}, ...over,
});
const point = (id: string, applies: boolean, must: boolean, source: "katalog" | "zielumgebung" = "katalog") => ({ id, text: id, when: "immer", applies, must, why: "", source });
const environment = (over: Partial<Environment> = {}): Environment => ({
  key: "lager", name: "Arbeitsplatz Lager", version: "3", owner: "Betrieb Lager", about: "Windows.", file: "/data/kataloge/lager.json", hash: "abc", modified: "2026-12-02T08:00:00Z", builtIn: false,
  tighten: [], own: [{ id: "EN1", text: "EN1", must: true, rule: "nur Text", state: "text", result: "", places: [], look: null, limit: null }], hits: 0, changes: [], picture: null, ...over,
});
const view = (over: Partial<Classification> = {}): Classification => ({
  rows: [row()], points: [point("A", true, true), point("B", true, false), point("C", false, false)], total: 16, confirmed: 4, need: null, hostile: false,
  fixed: null, wasFixed: null, reopened: [], environment: null,
  read: { state: "abc", overviewAt: "2026-12-04T09:00:00Z", overviewState: "abc", stale: 0, codeFiles: 12, guidanceFiles: ["README.md"], blind: [], catalogueDir: "/data/kataloge" }, ...over,
});
const texts = (c: Classification) => headNotes(c).map((n) => `${n.kind}: ${n.text}`);

describe("a row of the classification", () => {
  it("says that a pre-set no means nothing was found, and a changed answer is the user's", () => {
    expect(presetNote(row())).toBe("vorgekreuzt, weil nichts gefunden wurde");
    expect(presetNote(row({ pre: true, found: true, value: true }))).toBe("vorgekreuzt");
    expect(presetNote(row({ value: true, changed: true }))).toBe("von dir geändert");
    expect(presetNote(row({ kind: "pick", value: null }))).toBe("ainalyxr schlägt hier nichts vor.");
    expect(presetNote(row({ kind: "pick", value: "normal" }))).toBe("");
  });

  it("asks for a reason before a departure can be confirmed, and takes the one being typed", () => {
    const changed = row({ value: true, changed: true, needs: "reason" });
    expect([lacks(changed), confirmLabel(changed)]).toEqual(["reason", "erst Grund nennen"]);
    expect([lacks(changed, "  "), lacks(changed, "eigene Kenntnis"), confirmLabel(changed, "eigene Kenntnis")]).toEqual(["reason", null, "bestätigen"]);
    expect(confirmLabel(row({ kind: "pick", value: null, needs: "pick" }))).toBe("erst wählen");
    expect(confirmLabel(row({ kind: "text", value: null, needs: "text" }))).toBe("erst angeben");
    expect(confirmLabel(row({ status: "confirmed" }))).toBe("bestätigt");
  });

  it("needs a look of its own with a contradiction, a departure or a changed basis, until it is confirmed", () => {
    const rows = [row({ id: "a", label: "S1" }), row({ id: "b", label: "S3", look: "Widerspruch" }), row({ id: "c", label: "S7", changed: true }), row({ id: "d", label: "S5", status: "reopened" }),
      row({ id: "e", label: "S4", look: "Widerspruch", status: "confirmed" }), row({ id: "f", label: "S10", kind: "pick", status: "reopened" })];
    expect(lookRows({ rows })).toEqual(["S3", "S7", "S5"]);
  });
});

describe("what stands above the questions", () => {
  it("names what was read and which overview it builds on", () => {
    expect(texts(view())[0]).toMatch(/^soft: Gelesen wurden der Code im Umfang \(12 Dateien\), die Vorgabe \(README\.md\) und den Projektüberblick vom .* 2026.* Uhr zum Stand „abc“\.$/);
    expect(texts(view({ read: { ...view().read, guidanceFiles: [], codeFiles: 1 } }))[0]).toMatch(/\(eine Datei\), die Vorgabe \(keine Vorgabedatei\)/);
  });

  it("warns where the name lists see nothing, and when the overview is stale", () => {
    const c = view({ read: { ...view().read, blind: [{ ext: ".prg", files: 120 }, { ext: ".asm", files: 3 }], stale: 2 } });
    expect(texts(c)[1]).toMatch(/^warn: .*\(\.prg: 120, \.asm: 3\)\. Dort findet ainalyxr nichts, auch wenn etwas da ist/);
    expect(texts(c)[2]).toMatch(/^warn: Der Projektüberblick ist veraltet: 2 Dateien haben sich seither geändert\. Festlegen lässt sich den Prüfplan erst/);
  });

  it("says that it is laid down, for which state, and that no role is recorded", () => {
    const c = view({ fixed: { at: "2026-12-04T10:00:00Z", state: "abc", overviewAt: "2026-12-04T09:00:00Z" }, rows: [row({ look: "x" })] });
    expect(texts(c)[1]).toMatch(/^fixed: Festgelegt am .* für den Stand „abc“, auf dem Projektüberblick vom .*Wer festgelegt hat, steht nicht dabei\.$/);
    // Laid down: nothing left to look at one by one.
    expect(texts(c)).toHaveLength(2);
  });

  it("says that it no longer holds, and which answers are open again", () => {
    const was = { at: "2026-12-04T10:00:00Z", state: "abc", overviewAt: "2026-12-04T09:00:00Z" };
    expect(texts(view({ wasFixed: was, reopened: ["S3", "S5"] }))[1]).toMatch(/^warn: Der Prüfplan war am .* festgelegt und ist es nicht mehr\. Worauf Ausgehende Verbindungen, Dauerhafte Speicherung beruhte, hat sich seither geändert; diese Antworten sind wieder offen/);
    expect(texts(view({ wasFixed: was }))[1]).toMatch(/der Prüfplan gilt erst wieder, wenn du ihn festlegst\.$/);
    expect(texts(view({ reopened: ["S3"] }))[1]).toBe("warn: Worauf Ausgehende Verbindungen beruhte, hat sich seit deiner Bestätigung geändert. Diese Antwort ist wieder offen.");
    expect(texts(view({ rows: [row({ id: "S3", label: "S3", look: "x" })] })).at(-1)).toBe("warn: Einzeln anzusehen: Ausgehende Verbindungen. Diese Antwort nimmt die Sammelbestätigung nicht mit.");
    expect(texts(view({ rows: [row({ id: "S3", label: "S3", look: "x" }), row({ id: "S5", label: "S5", changed: true })] })).at(-1)).toMatch(/Ausgehende Verbindungen, Dauerhafte Speicherung\. Diese Antworten nimmt/);
  });
});

describe("what follows", () => {
  it("counts the points that apply and keeps mandatory, informing and not applying apart", () => {
    const f = followOf(view());
    expect([f.applies, f.total, f.must.map((p) => p.id), f.info.map((p) => p.id), f.off.map((p) => p.id)]).toEqual([2, 3, ["A"], ["B"], ["C"]]);
  });

  it("calls the figures provisional until it is laid down, and says what they were counted with", () => {
    expect(followOf(view()).basis).toBe("Vorläufig: 4 von 16 Antworten sind bestätigt, der Schutzbedarf fehlt noch (gerechnet mit „normal“). Die Zahlen ändern sich, wenn du eine Antwort änderst.");
    expect(followOf(view({ need: "hoch" }))).toMatchObject({ high: true, basis: "Vorläufig: 4 von 16 Antworten sind bestätigt. Die Zahlen ändern sich, wenn du eine Antwort änderst." });
    expect(followOf(view({ fixed: { at: "x", state: "s", overviewAt: "y" } })).basis).toBe("Stand des festgelegten Prüfplans.");
  });

  it("keeps the points of the target environment apart and says which catalogues were counted", () => {
    expect(followOf(view())).toMatchObject({ sources: "Die 3 Punkte des festen Katalogs. Eine Zielumgebung mit eigenen Punkten ist unter „Einsatz und Risiken“ nicht festgelegt.", environment: null, envMust: [] });
    const f = followOf(view({ environment: environment(), points: [point("A", true, true), point("B", true, false), point("EN1", true, true, "zielumgebung"), point("EN2", true, false, "zielumgebung")] }));
    expect([f.applies, f.must.map((p) => p.id), f.envMust.map((p) => p.id), f.info.map((p) => p.id), f.environment]).toEqual([4, ["A"], ["EN1"], ["B", "EN2"], "Arbeitsplatz Lager"]);
    expect(f.sources).toBe("2 Punkte des festen Katalogs und 1 der Zielumgebung „Arbeitsplatz Lager“, Fassung 3.");
  });

  it("says above a catalogue whose statement it is, what changed, and that a comparison is no verdict", () => {
    expect(envNotes(environment()).map((n) => n.kind)).toEqual(["envnote"]);
    const notes = envNotes(environment({ hits: 2, changes: ["Fassung 3 → 4.", "EN6 neu."] }));
    expect(notes[0]?.text).toMatch(/schaltet keinen Punkt des festen Katalogs ab\. Was hier steht, ist deine Angabe/);
    expect(notes.slice(1)).toEqual([
      { kind: "warn", text: "Geändert gegenüber dem Katalog, auf dem deine Bestätigung der Angaben zum Einsatzort beruhte: Fassung 3 → 4. EN6 neu." },
      { kind: "warn", text: "2 Regeln stehen gegen das, was ainalyxr gelesen hat. Das ist ein Abgleich von Namen, kein Urteil." },
    ]);
    expect(classLine(view({ environment: environment() }))).toBe("Prüfplan: 4 von 16 bestätigt · Schutzbedarf offen · Zielumgebung „Arbeitsplatz Lager“, Fassung 3");
  });

  it("puts the state into one line for the status bar", () => {
    expect(classLine(view())).toBe("Prüfplan: 4 von 16 bestätigt · Schutzbedarf offen");
    expect(classLine(view({ need: "normal", fixed: { at: "x", state: "s", overviewAt: "y" } }))).toBe("Prüfplan: festgelegt · Schutzbedarf normal");
    expect(classLine(view({ need: "hoch", reopened: ["S3"], confirmed: 15 }))).toBe("Prüfplan: wieder offen, 15 von 16 bestätigt · Schutzbedarf hoch");
    expect([classShort(view()), classShort(view({ fixed: { at: "x", state: "s", overviewAt: "y" } })), classShort(view({ reopened: ["S3"], confirmed: 15 }))])
      .toEqual(["Prüfplan: 4 von 16 bestätigt", "Prüfplan: festgelegt", "Prüfplan: wieder offen, 15 von 16"]);
  });
});

// The frame is set before the first question: the page may neither take a missing decision
// for a made one, nor a card nothing was found against for one that fits.
describe("the frame the review is held for", () => {
  const picture = (position: { node: string; service: string | null } | null) => ({
    position, nodes: [{ id: "k1", name: "Lagerserver", services: [{ id: "d1", name: "Bestellannahme" }] }],
  }) as unknown as Environment["picture"];
  const frame = (over: Partial<Frame> = {}): Frame => ({
    choice: { kind: "unknown" }, label: "noch nicht bekannt", problem: null, options: [], broken: [], environment: null,
    read: { listening: 0, net: 0, writing: 0, programs: 0 }, proposal: "Vorschlag 1", catalogueDir: "/data/kataloge", ...over,
  });
  const of = (threat: Summary["threat"], over: Partial<Frame> = {}) => ({ threat, frame: frame(over) });
  const option = (over: Partial<Frame["options"][number]> = {}): Frame["options"][number] => ({
    kind: "simple", key: "einzel", name: "Einzelplatz ohne Netz", say: "", picture: false, tighten: 0, own: 2, rules: 2, against: 0, hits: [], needsPosition: false, ...over,
  });

  it("names what is missing, and takes “not known yet” for an answer", () => {
    expect(frameLacks(of(null, { choice: null, label: null }))).toEqual(["die Zielumgebung", "die Bedrohungsannahme"]);
    expect(frameLacks(of("ki-fehler", { choice: null, label: null }))).toEqual(["die Zielumgebung"]);
    expect(frameLacks(of(null))).toEqual(["die Bedrohungsannahme"]);
    expect(frameLacks(of("ki-fehler"))).toEqual([]);
  });

  it("puts what is reviewed for into one line, with the place in a picture", () => {
    expect(frameLine(of(null, { choice: null, label: null }))).toEqual({ env: "nicht festgelegt", threat: "nicht festgelegt", set: false });
    expect(frameLine(of("ki-fehler"))).toEqual({ env: "noch nicht bekannt", threat: "nur KI-Fehler", set: true });
    expect(frameLine(of("feindliche-quelle", { choice: { kind: "simple", key: "dienst" }, label: "Dienst im Intranet" }))).toEqual({ env: "Dienst im Intranet", threat: "feindliche Quelle", set: true });
    const chosen = { choice: { kind: "catalogue" as const, key: "lager", position: null }, label: "Arbeitsplatz Lager" };
    expect(frameLine(of("ki-fehler", { ...chosen, environment: environment({ picture: picture({ node: "k1", service: "d1" }) }) })).env).toBe("Arbeitsplatz Lager · auf „Lagerserver“, als Dienst „Bestellannahme“");
    expect(frameLine(of("ki-fehler", { ...chosen, environment: environment({ picture: picture({ node: "k1", service: null }) }) })).env).toBe("Arbeitsplatz Lager · auf „Lagerserver“");
    expect(frameLine(of("ki-fehler", { ...chosen, environment: environment({ picture: picture(null) }) })).env).toBe("Arbeitsplatz Lager · im Bild auf keinen Knoten gesetzt");
    // A catalogue without a picture has no place to set, and nothing is said about one.
    expect(frameLine(of("ki-fehler", { ...chosen, environment: environment() })).env).toBe("Arbeitsplatz Lager");
  });

  it("says that a chosen catalogue is gone instead of showing the frame as set to nothing", () => {
    const lost = frameLine(of("ki-fehler", { choice: { kind: "catalogue", key: "lager", position: null }, label: null }));
    expect(lost.env).toBe("der gewählte Katalog liegt nicht mehr vor");
  });

  it("leads through two questions: the first unanswered one is the one to answer now", () => {
    expect(frameGuide(of(null, { choice: null, label: null }))).toEqual({ envDone: false, threatDone: false, now: "env", head: "Zwei Fragen sind offen. Bis beide beantwortet sind, geht keine Frage an eine KI." });
    expect(frameGuide(of(null))).toEqual({ envDone: true, threatDone: false, now: "threat", head: "Eine Frage ist noch offen: die Bedrohungsannahme. Bis sie beantwortet ist, geht keine Frage an eine KI." });
    // The second answered first does not skip the first.
    expect(frameGuide(of("ki-fehler", { choice: null, label: null }))).toMatchObject({ envDone: false, threatDone: true, now: "env", head: "Eine Frage ist noch offen: die Zielumgebung. Bis sie beantwortet ist, geht keine Frage an eine KI." });
    expect(frameGuide(of("ki-fehler"))).toEqual({ envDone: true, threatDone: true, now: null, head: "Beide Fragen sind beantwortet." });
  });

  it("asks the first question again when the chosen catalogue is gone, without claiming that nothing can be sent", () => {
    const lost = frameGuide(of("ki-fehler", { choice: { kind: "catalogue", key: "lager", position: null }, label: null }));
    expect(lost).toEqual({ envDone: false, threatDone: true, now: "env", head: "Die Zielumgebung ist neu festzulegen: Der gewählte Katalog liegt nicht mehr vor." });
  });

  it("puts at an answer only what was read against it, in one line, and never says that it fits", () => {
    const hit = (id: string, text: string) => ({ id, text, result: "x", places: [{ path: "md/bilder.py", line: 9 }] });
    expect(optionBrief(option({ against: 1, hits: [hit("SN1", "Geht nicht ins Netz")] }))).toEqual({
      kind: "against", lead: "Im Code spricht etwas dagegen:", items: [{ text: "„Geht nicht ins Netz“", places: [{ path: "md/bilder.py", line: 9 }] }], more: "",
    });
    const many = optionBrief(option({ kind: "catalogue", against: 5, hits: ["EN1", "EN2", "EN3", "EN4", "EN5"].map((id) => hit(id, id)) }));
    expect([many.items.map((i) => i.text), many.more]).toEqual([["„EN1“", "„EN2“", "„EN3“"], "und 2 weitere Punkte"]);
    expect(optionBrief(option({ against: 4, hits: ["a", "b", "c", "d"].map((id) => hit(id, id)) })).more).toBe("und ein weiterer Punkt");
    // Nothing read against it: no line at all. The page says once that this does not mean it fits.
    expect(optionBrief(option())).toEqual({ kind: "none", lead: "", items: [], more: "" });
    expect(optionBrief(option({ kind: "catalogue", picture: true, needsPosition: true }))).toMatchObject({ kind: "position", lead: "Verglichen wird erst, wenn das Projekt im Bild auf einem Knoten steht." });
    expect(optionBrief(option({ rules: 0, own: 0 }))).toMatchObject({ kind: "plain", lead: "Keine Regel, die ainalyxr abgleicht." });
  });

  it("says which point something stands against, what was read and where, instead of a bare count", () => {
    const hit = (id: string, text: string) => ({ id, text, result: "ainalyxr hat einen Netzzugriff gelesen: eine Stelle in einer Datei.", places: [{ path: "md/bilder.py", line: 9 }] });
    const one = optionHits(option({ against: 1, hits: [hit("SN1", "Geht nicht ins Netz")] }));
    expect(one.list).toEqual([{ id: "SN1", says: "Zu dieser Lage gehört: „Geht nicht ins Netz“ (SN1).", read: "ainalyxr hat einen Netzzugriff gelesen: eine Stelle in einer Datei.", places: [{ path: "md/bilder.py", line: 9 }] }]);
    expect(one.more).toBe("");
    // A hit of a name list is no verdict.
    expect(one.note).toBe("Das ist ein Abgleich von Namen, kein Urteil: Ein Treffer belegt die Zeile, nicht das Verhalten. ainalyxr führt die Stelle als Widerspruch zur Zielumgebung, bis du am Prüfpunkt entscheidest.");
    const cat = optionHits(option({ kind: "catalogue", against: 5, hits: ["EN1", "EN2", "EN3", "EN4", "EN5"].map((id) => hit(id, `Punkt ${id}`)) }));
    expect(cat.list.map((h) => h.says)).toEqual(["Der Katalog verlangt: „Punkt EN1“ (EN1).", "Der Katalog verlangt: „Punkt EN2“ (EN2).", "Der Katalog verlangt: „Punkt EN3“ (EN3)."]);
    // What does not fit on the card is counted, never dropped.
    expect(cat.more).toBe("2 weitere Punkte ebenso; alle stehen auf der Seite „Zielumgebung“.");
    expect(optionHits(option())).toEqual({ list: [], more: "", note: "" });
  });

  it("names a built-in situation as what it is, and points to the handbook for its points", () => {
    const built = environment({ name: "Dienst im Intranet", version: "Fassung 3", builtIn: true });
    expect(envName(built)).toBe("„Dienst im Intranet“ (in ainalyxr eingebaut, Fassung 3)");
    expect(envName(environment())).toBe("„Arbeitsplatz Lager“, Fassung 3");
    expect(envNotes(built)[0]?.text).toMatch(/in ainalyxr eingebaut.*schaltet keinen Punkt des festen Katalogs ab.*steht im Handbuch.*deine Festlegung; ainalyxr prüft sie nicht\.$/);
    expect(envNotes(built)[0]?.text).not.toMatch(/Vorschlag|deine Angabe/);
  });

  it("shows S12 and S13 as set in the frame and sends the user there instead of offering a choice", () => {
    const s13 = (over: Partial<ClassRow> = {}) => row({ id: "S13", label: "S13", kind: "pick", value: null, needs: "pick", ...over });
    expect([presetNote(s13()), confirmLabel(s13())]).toEqual(["Unter „Einsatz und Risiken“ noch nicht festgelegt. ainalyxr schlägt hier nichts vor.", "Zuerst Einsatz und Risiken festlegen"]);
    expect([presetNote(s13({ value: "Dienst im Intranet", needs: null })), confirmLabel(s13({ value: "Dienst im Intranet", needs: null }))]).toEqual(["Unter „Einsatz und Risiken“ festgelegt", "bestätigen"]);
    expect(presetNote(row({ id: "S12", label: "S12", kind: "pick", value: "nur KI-Fehler" }))).toBe("Unter „Einsatz und Risiken“ festgelegt");
  });
});

describe("a long location in the frame", () => {
  it("is cut after each slash and put together gives the full path", () => {
    const path = "arbeitsdaten/werkzeuge/morluto-rea-4a076f3/packages/runtime/src/backends/very-long-file-name.ts";
    const pieces = pathPieces(path);
    expect(pieces[0]).toBe("arbeitsdaten/");
    expect(pieces.at(-1)).toBe("very-long-file-name.ts");
    expect(pieces.join("")).toBe(path);
  });

  it("leaves a path without a slash whole and loses no slash at either end", () => {
    expect(pathPieces("README.md")).toEqual(["README.md"]);
    expect(pathPieces("/abs/x")).toEqual(["/", "abs/", "x"]);
    expect(pathPieces("dir/")).toEqual(["dir/"]);
    expect(pathPieces("a//b").join("")).toBe("a//b");
  });
});
