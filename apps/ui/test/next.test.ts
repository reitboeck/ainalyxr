import { describe, expect, it } from "vitest";
import type { Classification, ClassRow, Environment, FileRow, Overview, PlanPart, Summary } from "../src/app/api.js";
import { depthProposals, nextStep, onward, openPoints, type NextInput, type Proposals } from "../src/app/next.js";

const row = (path: string, over: Partial<FileRow> = {}): FileRow => ({ path, lines: 10, bytes: 100, kind: "code", inScope: true, explained: null, effects: [], ...over });
const br = (from: string, line: number) => ({ from, to: "a/x.py", line, fromLayer: "unten", toLayer: "oben" });
const layers = (breaks: ReturnType<typeof br>[]) => ({ breaks }) as unknown as Overview["layers"];
const paths = (p: Proposals) => p.list.map((x) => x.path);

describe("files offered for a closer look", () => {
  it("has none without anything known, and says nothing about files it does not list", () => {
    expect(depthProposals([row("a.py")], null)).toEqual({ list: [], outOfScope: [], unknown: [] });
    expect(depthProposals([row("a.py")], { answer: {}, layers: null }).list).toEqual([]);
  });

  it("keeps facts and claims apart and gives every reason once", () => {
    const p = depthProposals([row("b/y.py", { effects: ["Netz", "Dateien"] })], {
      layers: layers([br("b/y.py", 7), br("b/y.py", 3)]),
      answer: { L2: [{ funktion: "Anmelden", einstieg: { datei: "b/y.py", zeilen: "12-20" } }, { funktion: "Anmelden", einstieg: { datei: "b/y.py", zeilen: "40" } }],
        L8: [{ art: "Netz", gegenstelle: "Server", fundstellen: [{ datei: "b/y.py", zeilen: "30" }] }, { fundstellen: [{ datei: "b/y.py", zeilen: "31" }] }] },
    });
    expect(p.list).toEqual([{ path: "b/y.py", line: 7, explained: null, reasons: [
      { kind: "fact", text: "2 Importe widersprechen den Schichten des Projektüberblicks" },
      { kind: "fact", text: "Wirkung nach außen nach fester Namensliste: Netz, Dateien" },
      { kind: "ai", text: "Einstieg der Funktion „Anmelden“" },
      { kind: "ai", text: "Spricht nach draußen: Netz, Server" },
      { kind: "ai", text: "Spricht nach draußen: ohne Angabe" },
    ] }]);
  });

  it("points to the line of the first reason", () => {
    const p = depthProposals([row("e.py"), row("o.py")], { layers: null, answer: { L2: [{ funktion: "F", einstieg: { datei: "e.py", zeilen: "Zeile 12 bis 20" } }], L8: [{ art: "x", fundstellen: [{ datei: "o.py", zeilen: "" }] }] } });
    expect(p.list.map((x) => [x.path, x.line])).toEqual([["e.py", 12], ["o.py", 1]]);
  });

  it("puts contradictions first, then more reasons, then facts, then the path", () => {
    const files = [row("z-fact.py", { effects: ["Netz"] }), row("a-claim.py"), row("m-two.py", { effects: ["Netz"] }), row("y-break.py"), row("b-claim.py")];
    const p = depthProposals(files, { layers: layers([br("y-break.py", 2)]), answer: { L2: [{ funktion: "A", einstieg: { datei: "a-claim.py", zeilen: "1" } }, { funktion: "B", einstieg: { datei: "b-claim.py", zeilen: "1" } }, { funktion: "M", einstieg: { datei: "m-two.py", zeilen: "1" } }] } });
    expect(paths(p)).toEqual(["y-break.py", "m-two.py", "z-fact.py", "a-claim.py", "b-claim.py"]);
  });

  it("puts what stands against the target environment first, and says against which point", () => {
    const at = (path: string, line: number) => ({ path, line, text: "x" });
    const own = (id: string, state: string, places: ReturnType<typeof at>[]) => ({ id, text: `Punkt ${id}`, state, places });
    const environment = {
      own: [own("SN1", "hit", [at("c-net.py", 9), at("z-fact.py", 4)]), own("SN2", "clear", [at("a-claim.py", 1)])],
      picture: { out: [
        { protocol: "SMTP", target: "mail.example", state: "none", places: [at("d-mail.py", 3)] },
        { protocol: "FTP", target: null, state: "via", places: [at("c-net.py", 20)] },
        { protocol: "HTTPS", target: "x", state: "direct", places: [at("b-claim.py", 2)] },
      ] },
    } as unknown as Pick<Environment, "own" | "picture">;
    const files = [row("z-fact.py", { effects: ["Netz"] }), row("a-claim.py"), row("y-break.py"), row("c-net.py"), row("d-mail.py"), row("b-claim.py")];
    const overview = { layers: layers([br("y-break.py", 2)]), answer: { L2: [{ funktion: "A", einstieg: { datei: "a-claim.py", zeilen: "1" } }] } };
    const p = depthProposals(files, overview, environment);
    // Against the environment first (among them as before: more reasons, then more facts), then the break, then the rest.
    expect(paths(p)).toEqual(["z-fact.py", "c-net.py", "d-mail.py", "y-break.py", "a-claim.py"]);
    expect(p.list[0]?.reasons.map((r) => r.kind)).toEqual(["zu", "fact"]);
    expect(p.list[1]).toMatchObject({ line: 9, reasons: [
      { kind: "zu", text: "Steht gegen SN1 der Zielumgebung: Punkt SN1" },
      { kind: "zu", text: "Verbindung, für die das Bild der Umgebung keinen direkten Weg zeigt: FTP" },
    ] });
    expect(p.list[2]?.reasons).toEqual([{ kind: "zu", text: "Verbindung, für die das Bild der Umgebung keinen direkten Weg zeigt: SMTP an mail.example" }]);
    // A point nothing stands against and a connection with a direct way give no reason.
    expect(paths(p)).not.toContain("b-claim.py");
    expect(p.list.find((x) => x.path === "a-claim.py")?.reasons.map((r) => r.kind)).toEqual(["ai"]);
    // Without an environment the order is the one before.
    expect(paths(depthProposals(files, overview))).toEqual(["y-break.py", "z-fact.py", "a-claim.py"]);
  });

  it("names what a reason points to but cannot be explained, instead of dropping it", () => {
    const files = [row("drin.py"), row("raus.py", { inScope: false }), row("bild.png", { kind: "binary" })];
    const p = depthProposals(files, { layers: layers([br("raus.py", 1)]), answer: { L2: [{ funktion: "F", einstieg: { datei: "erfunden.py", zeilen: "1" } }, { funktion: "G", einstieg: null }, { funktion: "H" }], L8: [{ fundstellen: [{ datei: "bild.png", zeilen: "1" }] }] } });
    expect(p).toEqual({ list: [], outOfScope: ["bild.png", "raus.py"], unknown: ["erfunden.py"] });
  });

  it("keeps explained files in the list with their state", () => {
    const p = depthProposals([row("a.py", { effects: ["Netz"], explained: "aktuell" }), row("b.py", { effects: ["Netz"], explained: "veraltet" })], null);
    expect(p.list.map((x) => x.explained)).toEqual(["aktuell", "veraltet"]);
  });
});

const part = (name: string, over: Partial<PlanPart> = {}): PlanPart => ({ name, content: "", files: 1, lines: 1, inputTokens: 1, note: null, fits: true, status: "offen", ...over });
const plan = (parts: PlanPart[], ready = false) => ({ parts, synthesis: { needed: parts.length > 1, ready } }) as unknown as Summary["plan"];
type Over = { threat?: Summary["threat"]; choice?: Summary["frame"]["choice"]; plan?: Summary["plan"]; present?: boolean; stale?: number; fit?: string; cls?: Partial<Classification>; review?: Summary["review"] };
const qrow = (id: string, bulk: boolean): ClassRow => ({ id, bulk }) as ClassRow;
const point = (applies: boolean, must: boolean) => ({ applies, must }) as Classification["points"][number];
/** An overview brings a classification along; three of sixteen are confirmed unless a test says otherwise. */
const cls = (over: Partial<Classification> = {}): Classification => ({
  rows: [qrow("S1", true), qrow("S3", false), qrow("S9", true)], points: [point(true, true), point(true, false), point(false, false)],
  total: 16, confirmed: 3, need: null, hostile: false, fixed: null, wasFixed: null, reopened: [], ...over,
}) as Classification;
const input = (over: Over = {}, rest: Partial<Omit<NextInput, "summary">> = {}): NextInput => ({
  summary: { threat: over.threat === undefined ? "ki-fehler" : over.threat, plan: over.plan ?? null,
    overview: { present: over.present ?? false, stale: over.stale ?? 0, fit: over.fit ?? "fits" } as Summary["overview"],
    classification: over.present ? cls(over.cls) : null,
    frame: { choice: over.choice === undefined ? { kind: "unknown" } : over.choice } as Summary["frame"], review: over.review ?? null },
  proposals: { list: [], outOfScope: [], unknown: [] }, file: null, tab: "start", running: [], ...rest,
});
const pt = (id: string, verdict: string, must: boolean, unremarkable = false, stale: string[] = []) => ({ id, group: id.slice(0, 2), question: `Frage ${id}?`, verdict, must, unremarkable, stale });
const rv = (points: object[], holds = false, decision: object | null = null) => ({
  view: { points, rule: { holds, blocking: (points as { id: string; must: boolean; verdict: string }[]).filter((p) => p.must && !["erfuellt", "risiko", "na"].includes(p.verdict)).map((p) => p.id) }, decision },
  error: null, ask: { one: { inputTokens: 1, outputTokens: 1, outputBasis: "" }, fit: "fits", perPointInput: 1, perPointOutput: 1 },
}) as unknown as NonNullable<Summary["review"]>;
const ids = (i: NextInput) => { const n = nextStep(i); return `${n.step}: ${n.primary?.id ?? "-"} | ${n.others.map((a) => a.id).join(",")}`; };
const proposal = (path: string, explained: FileRow["explained"] = null) => ({ path, line: 4, explained, reasons: [{ kind: "fact" as const, text: "Grund" }] });
const some = (...list: ReturnType<typeof proposal>[]): Proposals => ({ list, outOfScope: [], unknown: [] });

describe("the next step", () => {
  it("leads to the frame before anything else, says what is missing, and sets nothing from here", () => {
    const n = nextStep(input({ threat: null, choice: null, present: true }));
    expect([n.step, n.primary, n.others]).toEqual(["Rahmen", { id: "frame", label: "Einsatz und Risiken festlegen" }, []]);
    expect(n.text).toBe("Vor der ersten Frage an eine KI legst du fest, wofür geprüft wird. Es fehlt: die Zielumgebung und die Bedrohungsannahme. ainalyxr schlägt nichts davon vor; beides bleibt änderbar.");
    expect(nextStep(input({ threat: null })).text).toMatch(/Es fehlt: die Bedrohungsannahme\. ainalyxr/);
    expect(nextStep(input({ choice: null })).text).toMatch(/Es fehlt: die Zielumgebung\. ainalyxr/);
    // On the frame's own page there is nothing to click in the bar: the decisions stand on the page.
    expect(ids(input({ choice: null }, { tab: "frame" }))).toBe("Rahmen: - | ");
    // "Not known yet" is an answer and lets the review go on.
    expect(ids(input({ choice: { kind: "unknown" } }))).toBe("Sichtung: triage | overview");
  });

  it("leads on from the answered frame to the page of the step that is next, and nowhere from an open one", () => {
    expect(onward("Rahmen")).toBeNull();
    expect(onward(nextStep(input()).step)).toEqual({ label: "Prüfumfang ansehen", key: "triage" });
    expect(onward(nextStep(input({ plan: plan([part("A")]) })).step)).toEqual({ label: "Projektüberblick ansehen", key: "overview" });
    expect(onward(nextStep(input({ present: true })).step)).toEqual({ label: "Prüfplan vorbereiten", key: "classify" });
    // A laid-down classification leads on to the check points, and a rule that holds to the closing.
    const fixed = { fixed: { at: "x", state: "s", overviewAt: "y" } };
    expect(onward(nextStep(input({ present: true, cls: fixed, review: rv([pt("DF2", "offen", true)]) })).step)).toEqual({ label: "Prüfpunkte öffnen", key: "review" });
    expect(onward(nextStep(input({ present: true, cls: fixed, review: rv([pt("DF2", "risiko", true)], true) })).step)).toEqual({ label: "Zur Entscheidung", key: "close" });
  });

  it("offers nothing to start while a call of the same step runs", () => {
    expect(ids(input({}, { running: [{ kind: "triage", target: "" }] }))).toBe("Sichtung: - | progress");
    expect(ids(input({ plan: plan([part("A")]) }, { running: [{ kind: "part", target: "A" }] }))).toBe("Lagebild: - | progress");
    // An explanation running elsewhere does not hold the review up.
    expect(ids(input({}, { running: [{ kind: "explain", target: "x.py" }] }))).toBe("Sichtung: triage | overview");
  });

  it("starts with the triage and offers the single call only when it fits", () => {
    expect(ids(input())).toBe("Sichtung: triage | overview");
    expect(ids(input({ fit: "too_long" }))).toBe("Sichtung: triage | ");
  });

  it("leads from the plan through the parts to the summary", () => {
    const two = [part("A"), part("B", { status: "aktuell" }), part("C", { status: "veraltet" }), part("D", { fits: false })];
    const n = nextStep(input({ plan: plan(two) }, { tab: "overview" }));
    expect(n.primary).toMatchObject({ id: "parts", names: ["A", "C"], label: "Projektüberblicke für 2 Teile erstellen" });
    expect(n.text).toBe("Der Plan steht: Für 2 von 4 Teilen fehlt ein aktueller Projektüberblick. Ein Teil passt in keinen Aufruf und bleibt ohne Projektüberblick.");
    expect(n.others.map((a) => a.id)).toEqual(["proposals"]);
    expect(nextStep(input({ plan: plan([part("A")]) })).primary?.label).toBe("Projektüberblick für „A“ erstellen");
    const done = [part("A", { status: "aktuell" }), part("B", { status: "aktuell" })];
    expect(nextStep(input({ plan: plan(done, true) })).primary).toMatchObject({ id: "synthesis", label: "Teile zusammenfassen" });
    expect(nextStep(input({ plan: plan(done, true), present: true, stale: 1 })).primary?.label).toBe("Zusammenfassung erneuern");
    expect(ids(input({ plan: plan(done, true), present: true }))).toBe("Einstufung: classify | read");
  });

  it("says so when a plan leads to no overview", () => {
    const n = nextStep(input({ plan: plan([part("A", { fits: false })]) }));
    expect(n.primary).toBeNull();
    expect(n.text).toMatch(/^Aus diesem Plan entsteht kein Projektüberblick.*Ein Teil passt in keinen Aufruf/);
  });

  it("puts renewing a stale overview first", () => {
    expect(ids(input({ present: true, stale: 2 }, { proposals: some(proposal("a.py")), tab: "overview" }))).toBe("Lagebild: overview | proposals");
    expect(nextStep(input({ present: true, stale: 2, fit: "too_long" })).primary).toBeNull();
    const renew = nextStep(input({ present: true, plan: plan([part("A", { status: "veraltet" }), part("B", { status: "aktuell" })]) }));
    expect(renew.text).toMatch(/^Der Projektüberblick ist nicht mehr aktuell: Für den Teil „A“/);
  });

  it("leads from the overview to the classification and makes reading files an offer, never the next step", () => {
    const list = some(proposal("a.py"), proposal("b.py", "aktuell"));
    const n = nextStep(input({ present: true }, { tab: "overview", proposals: list }));
    expect(n.step).toBe("Einstufung");
    expect(n.primary).toEqual({ id: "classify", label: "Prüfplan vorbereiten" });
    expect(n.text).toMatch(/^Der Projektüberblick steht\. ainalyxr hat vorgekreuzt.*3 von 16 Antworten bestätigt\..*Vorschläge stützen\.$/);
    expect(n.others).toEqual([{ id: "proposals", label: "Dateien zum Ansehen" }]);
    // The same whether none, some or all of the offered files are explained: nothing is counted.
    const all = nextStep(input({ present: true }, { tab: "overview", proposals: some(proposal("a.py", "aktuell")) }));
    expect([all.step, all.text, all.primary]).toEqual([n.step, n.text, n.primary]);
    expect(ids(input({ present: true }))).toBe("Einstufung: classify | read");
    expect(ids(input({ present: true }, { proposals: list }))).toBe("Einstufung: classify | read");
  });

  it("offers the bulk confirmation on the classification and laying down only when all is confirmed", () => {
    const n = nextStep(input({ present: true }, { tab: "classify" }));
    expect(n.primary).toEqual({ id: "fix", label: "Prüfplan festlegen", disabled: true });
    expect(n.others).toEqual([{ id: "bulk", label: "Vorgeschlagene Antworten bestätigen (2)", names: ["S1", "S9"] }, { id: "read", label: "Projektüberblick lesen" }]);
    expect(n.text).toMatch(/^3 von 16 Antworten bestätigt\..*Festlegen geht, wenn alle bestätigt sind\.$/);
    const one = nextStep(input({ present: true, cls: { rows: [qrow("S1", true), qrow("S3", false)] } }, { tab: "classify" }));
    expect(one.others[0]?.label).toBe("Vorgeschlagene Antworten bestätigen (1)");
    const all = nextStep(input({ present: true, cls: { rows: [qrow("S3", false)], confirmed: 16 } }, { tab: "classify" }));
    expect(all.primary).toEqual({ id: "fix", label: "Prüfplan festlegen", disabled: false });
    expect(all.others.map((a) => a.id)).toEqual(["read"]);
  });

  it("offers the chosen target environment beside the classification, and says when a rule stands against what was read", () => {
    const environment = { name: "Arbeitsplatz Lager", hits: 2 } as Classification["environment"];
    const n = nextStep(input({ present: true, cls: { environment } }, { tab: "classify" }));
    expect(n.others.map((a) => a.id)).toEqual(["bulk", "env", "read"]);
    expect(n.others[1]).toEqual({ id: "env", label: "Zielumgebung ansehen" });
    expect(n.text).toMatch(/Zur Zielumgebung „Arbeitsplatz Lager“ stehen 2 Regeln gegen das Gelesene\./);
    expect(nextStep(input({ present: true, cls: { environment: { name: "X", hits: 0 } as Classification["environment"] } }, { tab: "classify" })).text).not.toMatch(/Zielumgebung/);
    // On the environment's own page the way leads back to the classification.
    expect(ids(input({ present: true, cls: { environment } }, { tab: "env" }))).toBe("Einstufung: classify | read");
  });

  it("leads to the check points once the classification is laid down, with what is still open for the rule", () => {
    const fixed = { fixed: { at: "x", state: "s", overviewAt: "y" } };
    const review = rv([pt("GD0", "offen", true), pt("MI2", "auto", false, true), pt("MA1", "erfuellt", false)]);
    const n = nextStep(input({ present: true, cls: fixed, review }, { tab: "classify" }));
    expect([n.step, n.primary]).toEqual(["Prüfpunkte", { id: "point", label: "Öffnen · Projektvorgaben prüfen und übernehmen", names: ["GD0"] }]);
    expect(n.text).toBe("3 Prüfpunkte (1 Pflicht), 1 geurteilt; der Freigaberegel fehlt noch ein Pflichtpunkt. Ein unauffälliger lässt sich gesammelt bestätigen. Als Nächstes: Projektvorgaben prüfen und übernehmen (Pflicht) – Frage GD0?");
    expect(n.others.map((a) => a.id)).toEqual(["unfix", "review", "close"]);
    // With GD0 in front, the bar names the point after it; a question running is said.
    const here = nextStep(input({ present: true, cls: fixed, review }, { tab: "review", point: "GD0", running: [{ kind: "check", target: "DF2" }] }));
    expect(here.primary).toEqual({ id: "point", label: "Öffnen · Abhängigkeiten und Kreise zwischen Bausteinen prüfen", names: ["MI2"] });
    expect(here.text).toMatch(/Eine Frage läuft\. Danach: Abhängigkeiten und Kreise zwischen Bausteinen prüfen – Frage MI2\?$/);
    // With the last open point in front, nothing more is offered, and that is said.
    const last = nextStep(input({ present: true, cls: fixed, review: rv([pt("GD0", "offen", true), pt("MA1", "erfuellt", false)]) }, { tab: "review", point: "GD0" }));
    expect([last.primary, last.text.endsWith("Offen ist nur noch der Punkt, der vor dir steht.")]).toEqual([null, true]);
    // A review that cannot be read is said, and nothing leads into it.
    expect(nextStep(input({ present: true, cls: fixed, review: { view: null, error: "Nicht lesbar.", ask: rv([]).ask } })).text).toBe("Nicht lesbar.");
  });

  it("offers the open points mandatory first, then the remarkable, then the unremarkable, in the page's order (section 55)", () => {
    const points = [pt("UB1", "offen", false), pt("MI2", "auto", false, true), pt("MA1", "erfuellt", false), pt("SE3", "offen", true),
      pt("CX1", "nicht", false, false, ["a.py hat sich geändert"]), pt("GD0", "offen", true), pt("DF1", "risiko", true)];
    // A verdict on a changed file counts as open again; a judged point does not.
    expect(openPoints(points).map((p) => p.id)).toEqual(["GD0", "SE3", "CX1", "UB1", "MI2"]);
  });

  it("says, once every mandatory point is judged, which points stop the rule and how, instead of leading on to informing ones (section 67)", () => {
    const fixed = { fixed: { at: "x", state: "s", overviewAt: "y" } };
    const points = [pt("GD0", "nicht", true), pt("SC1", "erfuellt", true), pt("NA1", "offen", false), pt("NA2", "offen", false)];
    const n = nextStep(input({ present: true, cls: fixed, review: rv(points) }, { tab: "review", point: "NA1" }));
    expect(n.step).toBe("Prüfpunkte");
    expect(n.primary).toEqual({ id: "point", label: "Öffnen · Projektvorgaben prüfen und übernehmen", names: ["GD0"] });
    expect(n.others.map((a) => a.label)).toEqual(["Prüfplan ansehen", "Zur Entscheidung", "Freiwillig prüfen · Meldungen der statischen Codeprüfung auswerten"]);
    expect(n.text).toContain("Projektvorgaben prüfen und übernehmen (nicht erfüllt)");
    expect(n.text).toContain("die Vorgabe einordnen, zerlegen und annehmen");
    expect(n.text).toContain("Restrisiko");
    expect(n.text).toContain("„Einsatz ablehnen“ bleibt möglich.");
    expect(n.text).not.toContain("anderes Urteil");
    expect(n.text).toContain("2 informierende Punkte sind noch offen.");
    // With the guidance accepted (stage 2), GD0 is a point like the others: no word of the split.
    const accepted = { view: { accepted: { at: "x", ids: [], need: "normal", stale: [] }, current: true } } as unknown as NonNullable<Summary["split"]>;
    const after = nextStep({ ...input({ present: true, cls: fixed, review: rv(points) }, { tab: "review", point: "NA1" }), summary: { ...input({ present: true, cls: fixed, review: rv(points) }).summary, split: accepted } });
    expect(after.text).not.toContain("zerlegen");
    expect(after.text).toContain("anderes Urteil");
    // Another mandatory point that is not met gets the general way, and an open mandatory point still comes first.
    const other = nextStep(input({ present: true, cls: fixed, review: rv([pt("SC1", "nicht", true)]) }, { tab: "review" }));
    expect(other.text).toContain("neue Belege ein anderes Urteil rechtfertigen");
    expect(other.text).toContain("Restrisiko");
    expect(other.text).not.toContain("Stufe 2");
    expect(nextStep(input({ present: true, cls: fixed, review: rv([pt("GD0", "nicht", true), pt("SE3", "offen", true)]) })).primary?.names).toEqual(["SE3"]);
  });

  it("counts mandatory points separately and leads to a pending setting even with a negative verdict", () => {
    const fixed = { fixed: { at: "x", state: "s", overviewAt: "y" } };
    for (const verdict of ["offen", "nicht", "erfuellt"]) {
      const review = rv([pt("TE3", verdict, true), pt("MA1", "offen", false)]);
      review.view!.rule.blocking.push("S5");
      const n = nextStep(input({ present: true, cls: fixed, review }, { tab: "review" }));
      expect(n.text).toContain("Dauerhafte Speicherung");
      if (verdict === "offen") {
        expect(n.text).toContain("fehlt noch ein Pflichtpunkt");
        expect(n.primary?.names).toEqual(["TE3"]);
      } else {
        expect(n.primary).toMatchObject({ id: "setting", names: ["S5"] });
        expect(n.text).toContain("Einsatz weiterhin ablehnen");
        expect(n.others.some(a => a.id === "close")).toBe(true);
        expect(n.others.some(a => a.names?.includes("MA1"))).toBe(true);
        if (verdict === "nicht") expect(n.text).toContain("alle Tests bestanden");
        else expect(n.text).not.toContain("Restrisiko");
      }
    }
  });

  it("keeps a stale release visible while leading to a newly disputed setting", () => {
    const fixed = { fixed: { at: "x", state: "s", overviewAt: "y" } };
    const review = rv([pt("TE3", "erfuellt", true)], false, { v: "darf", state: "abc", stale: ["Sachfrage"] });
    review.view!.rule.blocking.push("environment", "S5");
    const n = nextStep(input({ present: true, cls: fixed, review }, { tab: "review" }));
    expect(n.text).toContain("veraltet");
    expect(n.text).toContain("Zielumgebung, Dauerhafte Speicherung");
    expect(n.primary).toMatchObject({ id: "setting", names: ["environment"] });
    expect(n.others.some(a => a.id === "close")).toBe(true);
  });

  it("leaves the decision to the user when the rule holds, and puts a stale decision first", () => {
    const fixed = { fixed: { at: "x", state: "s", overviewAt: "y" } };
    const held = nextStep(input({ present: true, cls: fixed, review: rv([pt("GD0", "risiko", true)], true) }, { tab: "review" }));
    expect([held.step, held.primary?.id]).toEqual(["Abschluss", "close"]);
    expect(held.text).toMatch(/entscheidest du\.$/);
    const decided = rv([pt("GD0", "risiko", true)], true, { v: "darf", state: "abc", stale: [] });
    expect(ids(input({ present: true, cls: fixed, review: decided }, { tab: "close" }))).toBe("Abschluss: - | review,report");
    const stale = rv([pt("GD0", "risiko", true)], true, { v: "darfnicht", state: "abc", stale: ["a.py hat sich geändert"] });
    const n = nextStep(input({ present: true, cls: fixed, review: stale }, { tab: "review" }));
    expect([n.step, n.primary?.id]).toEqual(["Abschluss", "close"]);
    expect(n.text).toContain("„Einsatz abgelehnt“");
    expect(n.text).toContain("a.py hat sich geändert");
  });

  it("says which answers are open again and why", () => {
    const n = nextStep(input({ present: true, cls: { reopened: ["S3", "S5"], wasFixed: { at: "x", state: "s", overviewAt: "y" } } }));
    expect(n.text).toMatch(/^Wieder offen: Worauf Ausgehende Verbindungen, Dauerhafte Speicherung beruhte, hat sich geändert\. ainalyxr hat vorgekreuzt/);
    expect(n.primary?.id).toBe("classify");
  });

  it("still offers a new comment after fixing the classification and after a decision", () => {
    const fixed = { fixed: { at: "x", state: "s", overviewAt: "y" } };
    const file = { path: "src/a.py", state: "stale" as const, busy: false };
    for (const decision of [null, { v: "darf", state: "x", stale: [] }, { v: "darfnicht", state: "x", stale: ["TE3"] }]) {
      const review = rv([pt("TE3", "erfuellt", true)], true, decision);
      const n = nextStep(input({ present: true, cls: fixed, review }, { tab: "file", file }));
      expect(n.others.map((action) => action.id)).toContain("explain");
      expect(n.primary?.id).not.toBe("explain");
    }
  });

  it("offers to explain the file in front, but never as the highlighted action", () => {
    const list = some(proposal("a.py"), proposal("b.py"));
    const file = { path: "src/a.py", state: "can" as const, busy: false };
    expect(ids(input({ present: true }, { tab: "file", file, proposals: list }))).toBe("Einstufung: classify | read,proposals,explain");
    expect(nextStep(input({ present: true }, { tab: "file", file })).others.at(-1)?.label).toBe("a.py kommentieren lassen");
    expect(nextStep(input({ present: true }, { tab: "file", file: { ...file, state: "stale" } })).others.at(-1)?.label).toBe("Kommentar zu a.py erneuern");
    // Not while it runs, and not for a file that cannot be explained.
    expect(ids(input({ present: true }, { tab: "file", file: { ...file, busy: true }, proposals: list }))).toBe("Einstufung: classify | read,proposals");
    expect(ids(input({ present: true }, { tab: "file", file: { ...file, state: "out" }, proposals: list }))).toBe("Einstufung: classify | read,proposals");
    // Before there is an overview it is possible as well.
    expect(ids(input({}, { tab: "file", file }))).toBe("Sichtung: triage | overview,explain");
  });
});
