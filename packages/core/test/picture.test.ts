import { describe, expect, it } from "vitest";
import {
  catalogueChanges, catalogueSource, changedClassification, classify, comparePoint, effectsOf, emptyClassification, KNOWN_PROTOCOLS, linksOf, netClaims, pictureView, POINTS,
  positionIn, proposalsOf, readCatalogue, resolveEnv, reviewBasis, type Catalogue, type CatalogueFile, type Link, type Picture, type Position, type Readings, type StoredClassification,
} from "../src/index.js";

// The picture of a target environment says which ways a project may use. Read wrongly, or
// compared so that "the protocol fits" looks like "the target fits", it would show a
// connection as allowed that was never drawn.

const fixedIds = new Set(POINTS.map((p) => p.id));
const svc = (id: string, name: string, protokoll: string, port: number) => ({ id, name, protokoll, port });
const umgebung = () => ({
  zonen: ["Internet", "Extranet", "DMZ", "Intranet"],
  knoten: [
    { id: "paketdienst", zone: "Internet", name: "Paketdienst", art: "Fremder Dienst", fremd: true, namen: ["API.paketdienst.example"], dienste: [svc("d1", "Sendungen", "HTTPS", 443)] },
    { id: "spediteur", zone: "Internet", name: "Spediteur", art: "Fremder Dienst", fremd: true, dienste: [svc("d2", "Dateiablage", "SFTP", 22)] },
    { id: "lieferanten", zone: "Extranet", name: "Lieferanten", art: "Fremde Nutzer", fremd: true, dienste: [] },
    { id: "webproxy", zone: "DMZ", name: "Web-Proxy", art: "Server", dienste: [svc("d3", "Proxy", "HTTP-Proxy", 3128)] },
    { id: "reverseproxy", zone: "DMZ", name: "Reverse Proxy", art: "Server", dienste: [svc("d4", "Portal", "HTTPS", 443)] },
    { id: "arbeitsplatz", zone: "Intranet", name: "Arbeitsplatz Lager", art: "Arbeitsplatz", dienste: [] },
    { id: "anwendung", zone: "Intranet", name: "Anwendungsserver", art: "Server", dienste: [svc("d5", "Lagerbuch-Web", "HTTPS", 8443)] },
    { id: "datenbank", zone: "Intranet", name: "Datenbankserver", art: "Server", dienste: [svc("d6", "Lagerdaten", "postgresql", 5432)] },
    { id: "dateiserver", zone: "Intranet", name: "Dateiserver", art: "Drucker und Ablage", dienste: [svc("d7", "Ablage", "SMB", 445)] },
  ],
  wege: [["arbeitsplatz", "d5"], ["arbeitsplatz", "d6"], ["arbeitsplatz", "d7"], ["arbeitsplatz", "d3"], ["webproxy", "d1"], ["lieferanten", "d4"], ["reverseproxy", "d5"], ["anwendung", "d6"]].map(([von, nach]) => ({ von, nach })),
});
const raw = (over: object = {}) => ({
  ainalyxr_katalog: 2, name: "Standort Lager", fassung: "1", betreiber: "Betrieb Lager", beschreibung: "Lager mit Büro.", umgebung: umgebung(),
  punkte: [
    { id: "EN6", text: "Verbindungen nur entlang der eingezeichneten Wege", pflicht: true, regel: { wege: "hinaus" } },
    { id: "EN7", text: "Erreichbar nur als eingesetzter Dienst", pflicht: true, regel: { wege: "herein" } },
  ], ...over,
});
const read = (value: object) => readCatalogue(JSON.stringify(value), fixedIds);
const catalogue = (over: object = {}): Catalogue => { const r = read(raw(over)); if ("error" in r) throw new Error(r.error); return r.catalogue; };
const error = (value: object) => { const r = read(value); return "error" in r ? r.error : "gelesen"; };
const env = (change: (u: ReturnType<typeof umgebung>) => void) => { const u = umgebung(); change(u); return raw({ umgebung: u }); };
const picture = (): Picture => catalogue().picture!;
const readings = (over: Partial<Readings> = {}): Readings => ({
  effects: [], signals: [], links: [], guidance: [], packages: [], packageFiles: [], unreadablePackageFiles: [], notReadPackageFiles: [], tests: [], known: new Set(["daten/abgleich.py", "daten/speicher.py", "web/dienst.py"]), ...over,
});
const link = (file: string, line: number, protocols: string[], target: string | null = null, port: number | null = null): Link => ({ file, line, protocols, target, port });
const LINKS = [
  link("daten/abgleich.py", 22, ["HTTPS"], "api.paketdienst.example"),
  link("daten/abgleich.py", 41, ["SSH", "SFTP"]),
  link("daten/speicher.py", 12, ["PostgreSQL"]),
  link("daten/speicher.py", 30, ["PostgreSQL"]),
];
const listen = [{ file: "web/dienst.py", line: 9, kind: "Eingang" as const }];
const desk: Position = { node: "arbeitsplatz", service: null };
const server: Position = { node: "anwendung", service: "d5" };
const view = (position: Position | null, over: Partial<Readings> = { links: LINKS, signals: listen }) => pictureView(picture(), position, readings(over), [], KNOWN_PROTOCOLS);
const states = (position: Position | null, over?: Partial<Readings>) => view(position, over).out.map((row) => [row.protocol, row.state]);

describe("the picture in a catalogue file", () => {
  it("is read with its four things, and a catalogue may consist of the picture alone", () => {
    const p = picture();
    expect([p.zones, p.nodes.length, p.ways.length]).toEqual([["Internet", "Extranet", "DMZ", "Intranet"], 9, 8]);
    expect(p.nodes[0]).toMatchObject({ id: "paketdienst", zone: "Internet", kind: "Fremder Dienst", foreign: true, names: ["api.paketdienst.example"], services: [{ id: "d1", protocol: "HTTPS", port: 443 }] });
    expect(p.nodes[8]).toMatchObject({ kind: "Drucker und Ablage", foreign: false, names: [] });
    expect(catalogue({ punkte: [] }).picture?.zones).toHaveLength(4);
    expect(catalogue({ punkte: [], umgebung: { zonen: [] } }).picture).toEqual({ zones: [], nodes: [], ways: [] });
  });

  it("is a part of form 2 only, and the way rules need a picture", () => {
    expect(error({ ...raw(), ainalyxr_katalog: 1 })).toMatch(/unbekannter Schlüssel „umgebung“/);
    const bare = { ...raw(), umgebung: undefined };
    expect(error(bare)).toMatch(/punkte\[0\]\.regel: unbekannter Schlüssel „wege“/);
    expect(error(raw({ punkte: [{ id: "EN1", text: "x", pflicht: true, regel: { wege: "quer" } }] }))).toMatch(/Erwartet wird „hinaus“ oder „herein“/);
  });

  it("is refused whole where it names something that is not there, or twice", () => {
    expect(error(env((u) => { u.knoten[0]!.zone = "Mond"; }))).toMatch(/knoten\[0\]\.zone: „Mond“ ist keine Zone/);
    expect(error(env((u) => { u.zonen.push("DMZ"); }))).toMatch(/zonen\[4\]: „DMZ“ steht doppelt/);
    expect(error(env((u) => { u.knoten[1]!.id = "paketdienst"; }))).toMatch(/„paketdienst“ steht doppelt/);
    expect(error(env((u) => { u.knoten[1]!.dienste[0]!.id = "d1"; }))).toMatch(/„d1“ steht doppelt\. Die Kennung eines Dienstes gilt im ganzen Bild/);
    expect(error(env((u) => { u.knoten[0]!.id = "Paket Dienst"; }))).toMatch(/ist keine Kennung/);
    expect(error(env((u) => { u.knoten[0]!.dienste[0]!.port = 70000; }))).toMatch(/port: Erwartet wird eine ganze Zahl von 1 bis 65535/);
    expect(error(env((u) => { u.wege.push({ von: "nirgends", nach: "d1" }); }))).toMatch(/„nirgends“ ist kein Knoten/);
    expect(error(env((u) => { u.wege.push({ von: "arbeitsplatz", nach: "datenbank" }); }))).toMatch(/„datenbank“ ist kein Dienst dieses Bildes\. Ein Weg führt zu einem Dienst/);
    expect(error(env((u) => { u.wege.push({ von: "anwendung", nach: "d5" }); }))).toMatch(/Dienst des eigenen Knotens/);
    expect(error(env((u) => { u.wege.push({ von: "arbeitsplatz", nach: "d6" }); }))).toMatch(/steht doppelt/);
    expect(error(env((u) => { (u.knoten[0] as Record<string, unknown>)["farbe"] = "rot"; }))).toMatch(/knoten\[0\]: unbekannter Schlüssel „farbe“/);
  });

  it("is written so that reading it back gives the same catalogue", () => {
    const c = catalogue({ pflicht: [{ punkt: "SC2", grund: "Fester Paketstand." }] });
    const back = readCatalogue(catalogueSource(c), fixedIds);
    expect(back).toEqual({ catalogue: c });
    const plain = read({ ainalyxr_katalog: 1, name: "A", fassung: 3, betreiber: "B", beschreibung: "C", punkte: [{ id: "EN1", text: "x", pflicht: false, regel: { erlaubte_pakete: ["a"] } }] });
    if ("error" in plain) throw new Error(plain.error);
    expect(JSON.parse(catalogueSource(plain.catalogue))).toMatchObject({ ainalyxr_katalog: 1, fassung: "3" });
    expect(readCatalogue(catalogueSource(plain.catalogue), fixedIds)).toEqual(plain);
  });

  it("says in a sentence what changed in it", () => {
    const before = catalogue();
    const after = catalogue(env((u) => { u.knoten.push({ id: "drucker", zone: "Intranet", name: "Drucker", art: "Drucker", dienste: [] }); u.wege.pop(); }));
    expect(catalogueChanges(before, before)).toEqual([]);
    expect(catalogueChanges(before, after)).toEqual(["Das Bild der Umgebung ist geändert: war 4 Zonen, 9 Knoten, 7 Dienste, 8 Wege; ist 4 Zonen, 10 Knoten, 7 Dienste, 7 Wege. Neu: Drucker."]);
    expect(catalogueChanges({ ...before, picture: null }, before)).toEqual(["Der Katalog hat neu ein Bild der Umgebung."]);
  });
});

describe("what a line says about a connection", () => {
  const source = [
    'antwort = requests.post("https://api.paketdienst.example/v2/sendungen", json=daten)',
    "client = paramiko.SFTPClient.from_transport(transport)",
    'verbindung = psycopg.connect(os.environ["LAGER_DB"])',
    "# requests.get('https://kommentar.example')",
    's = socket.create_connection((host, port))',
    'r = requests.get(f"https://{host}/status")',
    'requests.get("http://localhost:8080/health")',
    "wert = rechne(3)",
  ].join("\n");

  it("takes the protocol from the name of the library and the target only where the address is written out", () => {
    expect(linksOf("a.py", source).map((l) => [l.line, l.protocols, l.target, l.port])).toEqual([
      [1, ["HTTPS"], "api.paketdienst.example", null],
      [2, ["SSH", "SFTP"], null, null],
      [3, ["PostgreSQL"], null, null],
      [5, [], null, null],
      [6, ["HTTP", "HTTPS"], null, null],
      [7, ["HTTP"], "localhost", 8080],
    ]);
  });

  it("counts the same lines as the name list for the net, so that classification and comparison agree", () => {
    expect(effectsOf("a.py", source).filter((e) => e.kind === "Netz").map((e) => e.line)).toEqual(linksOf("a.py", source).map((l) => l.line));
  });
});

describe("the project in the picture", () => {
  it("compares nothing before the project sits on a node, and says so", () => {
    const v = view(null);
    expect([v.position, v.summary, v.inbound.state, new Set(v.wayKinds)]).toEqual([null, null, "unset", new Set(["plain"])]);
    expect(v.out.map((row) => row.state)).toEqual(["unset", "unset", "unset"]);
  });

  it("keeps fitting by address, fitting by protocol, a way through a node in between and no way apart", () => {
    // At the desk: the parcel service only through the proxy, SFTP nowhere, the database by protocol.
    expect(states(desk)).toEqual([["HTTPS", "via"], ["SSH oder SFTP", "none"], ["PostgreSQL", "proto"]]);
    const v = view(desk);
    expect(v.out[0]!.text).toMatch(/^Kein direkter Weg\. Über Web-Proxy führt einer zu Paketdienst \(HTTPS 443\)\. Ob der Code den Zwischenknoten benutzt/);
    expect(v.out[1]!.text).toBe("Kein Weg vom Knoten. Den Dienst gibt es im Bild bei Spediteur (SFTP 22).");
    expect(v.out[2]).toMatchObject({ count: 2, text: "Dem Protokoll nach passt der Weg zu Datenbankserver (postgresql 5432). Wohin der Code wirklich geht, ist nicht gelesen." });
    // On the server the same code stands differently: no way to the parcel service at all.
    expect(states(server)).toEqual([["HTTPS", "none"], ["SSH oder SFTP", "none"], ["PostgreSQL", "proto"]]);
    // A direct way to the node that carries the address fits.
    const direct = catalogue(env((u) => { u.wege.push({ von: "arbeitsplatz", nach: "d1" }); })).picture!;
    expect(pictureView(direct, desk, readings({ links: LINKS }), [], []).out[0]).toMatchObject({ state: "fit", text: "Weg eingezeichnet zu Paketdienst (HTTPS 443). Die Adresse im Code steht im Bild an diesem Knoten." });
  });

  it("does not take a service of the right protocol for the target where the address names another node or port", () => {
    expect(states(desk, { links: [link("a.py", 1, ["HTTPS"], "fremd.example")] })).toEqual([["HTTPS", "none"]]);
    expect(view(desk, { links: [link("a.py", 1, ["HTTPS"], "fremd.example")] }).out[0]!.text).toBe("Kein Weg. Im Bild trägt kein Knoten mit HTTPS den Namen fremd.example.");
    expect(states(desk, { links: [link("a.py", 1, ["HTTPS"], "api.paketdienst.example", 8443)] })).toEqual([["HTTPS", "none"]]);
    expect(states(desk, { links: [link("a.py", 1, ["SMTP"])] })).toEqual([["SMTP", "none"]]);
  });

  it("does not compare what tells no protocol, and needs no way to the machine itself", () => {
    const v = view(desk, { links: [link("a.py", 1, []), link("a.py", 2, ["HTTP"], "localhost", 8080)] });
    expect(v.out.map((row) => [row.protocol, row.target, row.state])).toEqual([["Protokoll nicht gelesen", null, "unknown"], ["HTTP", "localhost:8080", "local"]]);
  });

  it("marks the ways by what was read for them and lists the ones nothing was read for", () => {
    const v = view(desk);
    const kinds = Object.fromEntries(v.ways.map((w, i) => [`${w.from}>${w.to}`, v.wayKinds[i]]));
    expect(kinds).toMatchObject({ "arbeitsplatz>d6": "fact", "arbeitsplatz>d5": "idle", "arbeitsplatz>d3": "idle", "webproxy>d1": "dim" });
    expect(v.idle).toEqual(["zu Anwendungsserver (HTTPS 8443)", "zu Dateiserver (SMB 445)", "zu Web-Proxy (HTTP-Proxy 3128)"]);
    expect(v.summary).toEqual({ leaving: ["Anwendungsserver (HTTPS 8443)", "Datenbankserver (postgresql 5432)", "Dateiserver (SMB 445)", "Web-Proxy (HTTP-Proxy 3128)"],
      reach: "Nicht als Dienst eingesetzt: Im Bild führt kein Weg zum Projekt.", out: "1 Verbindung ohne Weg, 1 nur über einen Zwischenknoten" });
    expect(view(server).wayKinds.filter((k) => k === "in")).toHaveLength(2);
  });

  it("says who reaches the project, directly and through a node in between, and that the latter is not settled", () => {
    const v = view(server);
    expect(v.inbound).toMatchObject({ state: "ok", title: "eingesetzt als Lagerbuch-Web", count: 1, places: [{ path: "web/dienst.py", line: 9 }] });
    expect(v.inbound.reach).toBe("Unmittelbar erreichbar von: Arbeitsplatz Lager (Intranet), Reverse Proxy (DMZ). Mittelbar: Lieferanten (Extranet) über Reverse Proxy. Ob ein Zwischenknoten weiterreicht, sagt das Bild nicht.");
    expect(v.summary?.reach).toBe("Erreichbar aus: DMZ, Intranet. Mittelbar aus: Extranet.");
  });

  it("makes it a place to look at when code and picture disagree about what comes in", () => {
    expect(view(desk).inbound).toMatchObject({ state: "look", title: "kein Weg hin" });
    expect(view(server, { links: [], signals: [] }).inbound).toMatchObject({ state: "look", text: expect.stringMatching(/aber die Namensliste hat nichts gefunden/) });
    // Nothing read and not set as a service is not "nothing comes in".
    expect(view(desk, { links: [], signals: [] }).inbound).toMatchObject({ state: "none", text: expect.stringMatching(/Das heißt nicht, dass nichts hereinkommt/) });
  });

  it("puts a statement of the overview beside a row by the file it cites, never by its words", () => {
    const answer = { L8: [
      { komponente: "Abgleich", art: "Netz", gegenstelle: "Paketdienst per HTTPS", fundstellen: [{ datei: "daten/abgleich.py", zeilen: "22" }] },
      { komponente: "Meldung", art: "Netz", gegenstelle: "Spediteur per E-Mail", fundstellen: [{ datei: "web/dienst.py", zeilen: "40-44" }] },
      { komponente: "Speicher", art: "Dateien", gegenstelle: "Ablage", fundstellen: [] },
    ] };
    const claims = netClaims(answer, readings().known);
    expect(claims.map((c) => c.text)).toEqual(["Abgleich: Paketdienst per HTTPS", "Meldung: Spediteur per E-Mail"]);
    const v = pictureView(picture(), desk, readings({ links: LINKS }), claims, []);
    expect(v.out.map((row) => row.claims.map((c) => c.text))).toEqual([["Abgleich: Paketdienst per HTTPS"], ["Abgleich: Paketdienst per HTTPS"], []]);
    // "Spediteur" in a sentence does not make it the node of that name.
    expect(v.claims.map((c) => c.text)).toEqual(["Meldung: Spediteur per E-Mail"]);
  });

  it("drops a position the picture no longer has, and says so", () => {
    expect(positionIn(picture(), { node: "anwendung", service: "d6" })).toBeNull();
    const v = pictureView(picture(), { node: "weg", service: null }, readings(), [], []);
    expect([v.position, v.lost]).toEqual([null, "Die gesetzte Position gibt es im Bild nicht mehr. Setz das Projekt neu."]);
  });
});

describe("a rule that refers to the picture", () => {
  const [out, inn] = catalogue().own;
  const at = (position: Position | null, over?: Partial<Readings>) => { const v = view(position, over); return [comparePoint(out!, readings(), v), comparePoint(inn!, readings(), v)] as const; };

  it("is not compared before the project is set", () => {
    expect(at(null).map((p) => [p.state, p.result])).toEqual([["unset", "Kein Abgleich: Das Projekt ist im Bild auf keinen Knoten gesetzt."], ["unset", "Kein Abgleich: Das Projekt ist im Bild auf keinen Knoten gesetzt."]]);
  });

  it("is a hit where a connection read has no direct way, with the places", () => {
    const [o, i] = at(desk);
    expect(o).toMatchObject({ state: "hit", result: "Vom Knoten des Projekts zeigt das Bild keinen direkten Weg für: HTTPS an api.paketdienst.example; SSH oder SFTP.", places: [{ path: "daten/abgleich.py", line: 22 }, { path: "daten/abgleich.py", line: 41 }] });
    expect(o.limit).toMatch(/„Kein Weg“ heißt: im Bild nicht eingezeichnet/);
    expect(i).toMatchObject({ state: "hit", look: expect.stringMatching(/Code und Bild sagen Verschiedenes/) });
  });

  it("never reads nothing found, or a fit by protocol, as complied with", () => {
    const [none] = at(desk, { links: [] });
    expect([none.state, none.limit]).toEqual(["none", "Nichts gefunden heißt nicht eingehalten."]);
    const [loose] = at(desk, { links: [LINKS[2]!, link("a.py", 3, [])] });
    expect(loose).toMatchObject({ state: "covered", result: "Die gelesene Verbindung passt auf einen Weg vom Knoten, 1 davon nur dem Protokoll nach." });
    expect(loose.limit).toMatch(/Nicht verglichen, weil der Name kein Protokoll nennt: eine Stelle\./);
    const [blind] = at(desk, { links: [link("a.py", 3, [])] });
    expect(blind).toMatchObject({ state: "shown", places: [{ path: "a.py", line: 3 }] });
    expect(at(server)[1]).toMatchObject({ state: "covered", result: expect.stringMatching(/Port und Protokoll im Code sind nicht verglichen\. Unmittelbar erreichbar von/) });
  });
});

describe("the position in the frame", () => {
  const file = (key: string, c: Catalogue, hash = "h1"): CatalogueFile => ({ key, file: `/data/kataloge/${key}.json`, hash, modified: "2026-12-04T08:00:00Z", catalogue: c, error: null });
  const files = [file("lager", catalogue()), file("ohne", catalogue({ umgebung: undefined, ainalyxr_katalog: 1, punkte: [{ id: "EN1", text: "x", pflicht: true }] }))];
  const r = readings({ links: LINKS, signals: listen });
  // The position belongs to the choice of the environment: the user sets both in the frame.
  const at = (position: Position | null, key = "lager") => resolveEnv({ kind: "catalogue", key, position }, files);
  type At = ReturnType<typeof at>;
  const proposals = (env: At) => proposalsOf(r, {}, null, env);
  const view = (stored: StoredClassification, env: At) => classify(proposals(env), stored, { resolved: env, readings: r });
  const s13 = (stored: StoredClassification, env: At) => view(stored, env).rows.find((row) => row.id === "S13")!;
  const confirm = (stored: StoredClassification, env: At) => changedClassification(stored, proposals(env), { confirm: [{ id: "S13" }] }, "2026-12-04T10:00:00Z",
    { state: "abc", overviewAt: "2026-12-04T09:00:00Z", environment: env.file ? { key: env.file.key, hash: env.file.hash, catalogue: env.file.catalogue } : null });

  it("limits the effect of a catalogue change to the affected direction of the route comparison", () => {
    const criteria = (change: (u: ReturnType<typeof umgebung>) => void) => {
      const c = catalogue(env(change));
      const resolved = resolveEnv({ kind: "catalogue", key: "lager", position: server }, [file("lager", c)]);
      return reviewBasis(view(emptyClassification(), resolved), { key: "lager", hash: "h", catalogue: c }, r, [], false, (t) => t).criteria;
    };
    const original = criteria(() => {});
    const outgoing = criteria((u) => { u.wege.push({ von: "anwendung", nach: "d1" }); });
    expect(outgoing["EN6"]).not.toEqual(original["EN6"]);
    expect(outgoing["EN7"]).toEqual(original["EN7"]);
    const incoming = criteria((u) => { u.wege.push({ von: "spediteur", nach: "d5" }); });
    expect(incoming["EN6"]).toEqual(original["EN6"]);
    expect(incoming["EN7"]).not.toEqual(original["EN7"]);
    expect(criteria((u) => { u.knoten.reverse(); u.wege.reverse(); })).toEqual(original);
  });

  it("is asked for where the catalogue has a picture, and ainalyxr proposes none", () => {
    expect(s13(emptyClassification(), at(null)).look).toBe("Der Katalog hat ein Bild der Umgebung, und das Projekt ist darin auf keinen Knoten gesetzt. Bis dahin fehlt der Abgleich der Wege.");
    expect(view(emptyClassification(), at(null)).environment?.picture?.position).toBeNull();
    // Without a position the picture is about the environment, not about the project.
    expect([at(null).service, at(null).net]).toEqual([null, null]);
  });

  it("is shown as the user's decision, counts in the points, and says whether the project is a service there", () => {
    const v = view(emptyClassification(), at(server));
    expect(v.environment?.picture?.position).toEqual(server);
    expect(v.environment?.own.map((p) => p.state)).toEqual(["hit", "covered"]);
    const row = v.rows.find((x) => x.id === "S13")!;
    expect(row.evidence.map((e) => [e.kind, e.text])).toContainEqual(["you", "Im Bild der Umgebung steht das Projekt auf „Anwendungsserver“ (Intranet), als Dienst „Lagerbuch-Web“ (HTTPS 8443)."]);
    expect(row.look).toMatch(/^Eine Regel der Zielumgebung steht gegen das, was ainalyxr gelesen hat/);
    // A way that is not drawn is not a blocked one: the picture never says "no net".
    expect([at(server).service, at(desk).service, at(desk).net]).toEqual([true, false, null]);
  });

  it("is part of what S13 is confirmed with: moving the project opens S13 again", () => {
    const confirmed = confirm(emptyClassification(), at(desk));
    expect(s13(confirmed, at(desk)).status).toBe("confirmed");
    expect([s13(confirmed, at(server)).status, s13(confirmed, at(null)).status]).toEqual(["reopened", "reopened"]);
  });

  it("does not count where the picture has no such node or service, and where there is no picture", () => {
    expect(at({ node: "nirgends", service: null }).position).toBeNull();
    expect(at({ node: "arbeitsplatz", service: "d5" }).position).toBeNull();
    expect(at(desk, "ohne")).toMatchObject({ position: null, gone: false, label: "Standort Lager · Fassung 1" });
  });
});
