import { describe, expect, it } from "vitest";
import type { Picture } from "../src/app/api.js";
import {
  addNode, addService, addWay, addZone, changeNode, changeService, kindsOf, moveZone, namesFrom, nextVersion, protocolsOf, removeNode, removeService, removeWay, removeZone, renameZone,
  samePicture, sizes, wirePath,
} from "../src/app/picture.js";

// Describing an environment must not lose or invent anything on the way: a way without its
// service, a node in a zone that is gone, or two services with one name for the file would
// be refused only when saving, after the work is done.

const start = (): Picture => ({
  zones: ["Internet", "Intranet"],
  nodes: [
    { id: "dienst", zone: "Internet", name: "Paketdienst", kind: "Fremder Dienst", foreign: true, names: ["api.example"], services: [{ id: "d1", name: "API", protocol: "HTTPS", port: 443 }] },
    { id: "platz", zone: "Intranet", name: "Arbeitsplatz", kind: "Arbeitsplatz", foreign: false, names: [], services: [] },
  ],
  ways: [{ from: "platz", to: "d1" }],
});

describe("describing an environment step by step", () => {
  it("builds a picture from nothing: zone, node, service, way", () => {
    let p: Picture = { zones: [], nodes: [], ways: [] };
    p = addZone(p).picture; p = addZone(p).picture;
    expect(p.zones).toEqual(["Neue Zone", "Neue Zone 2"]);
    p = renameZone(p, "Neue Zone", "DMZ").picture;
    const a = addNode(p, "DMZ"); p = a.picture;
    const b = addNode(p, "Neue Zone 2"); p = b.picture;
    expect([a.sel, b.sel, p.nodes.map((n) => n.name)]).toEqual([{ kind: "node", id: "knoten-1" }, { kind: "node", id: "knoten-2" }, ["Neuer Knoten", "Neuer Knoten 2"]]);
    const s = addService(p, "knoten-1"); p = s.picture;
    expect(s.sel).toEqual({ kind: "service", id: "dienst-1" });
    const w = addWay(p, "knoten-2", "dienst-1"); p = w.picture;
    expect([w.sel, p.ways, sizes(p)]).toEqual([{ kind: "node", id: "knoten-2" }, [{ from: "knoten-2", to: "dienst-1" }], "2 Zonen, 2 Knoten, 1 Dienst, 1 Weg"]);
  });

  it("refuses a way to the own node and a way that is there already, and says why", () => {
    const p = addService(start(), "platz").picture;
    expect(addWay(p, "platz", "dienst-1")).toMatchObject({ picture: p, note: "Ein Weg führt zu einem Dienst auf einem anderen Knoten." });
    expect(addWay(p, "platz", "d1")).toMatchObject({ picture: p, note: "Diesen Weg gibt es schon." });
    expect(addWay(p, "dienst", "dienst-1").picture.ways).toHaveLength(2);
  });

  it("takes the ways along when a service or a node goes", () => {
    expect(removeService(start(), "d1")).toMatchObject({ picture: { ways: [], nodes: [{ services: [] }, {}] }, sel: { kind: "node", id: "dienst" } });
    expect(removeNode(start(), "dienst").picture).toMatchObject({ nodes: [{ id: "platz" }], ways: [] });
    expect(removeNode(start(), "platz").picture.ways).toEqual([]);
    expect(removeWay(start(), "platz", "d1").picture.ways).toEqual([]);
  });

  it("removes a zone only when it is empty, and keeps the nodes with a renamed or moved one", () => {
    expect(removeZone(start(), "Intranet")).toMatchObject({ picture: start(), note: expect.stringMatching(/erst entfernen, wenn kein Knoten mehr/) });
    const renamed = renameZone(start(), "Intranet", "  Büro   Netz ");
    expect([renamed.picture.zones, renamed.picture.nodes[1]!.zone, renamed.sel]).toEqual([["Internet", "Büro Netz"], "Büro Netz", { kind: "zone", id: "Büro Netz" }]);
    expect(renameZone(start(), "Intranet", "Internet").note).toBe("Eine Zone „Internet“ gibt es schon.");
    expect(moveZone(start(), "Intranet", -1).picture.zones).toEqual(["Intranet", "Internet"]);
    expect(samePicture(moveZone(start(), "Intranet", 1).picture, start())).toBe(true);
    expect(removeZone(removeNode(start(), "platz").picture, "Intranet").picture.zones).toEqual(["Internet"]);
  });

  it("takes a kind and a protocol of one's own, and keeps name, kind and protocol from being empty", () => {
    const p = changeNode(start(), "platz", { kind: " Drucker ", foreign: true, names: namesFrom("Drucker.Lager.example, , drucker.lager.example") }).picture;
    expect(p.nodes[1]).toMatchObject({ kind: "Drucker", foreign: true, names: ["drucker.lager.example"] });
    expect(kindsOf(p)).toEqual(["Server", "Arbeitsplatz", "Fremder Dienst", "Fremde Nutzer", "Drucker"]);
    expect(changeNode(start(), "platz", { name: "  " }).note).toMatch(/bleiben nicht leer/);
    const q = changeService(start(), "d1", { protocol: "OPC UA" }).picture;
    expect([q.nodes[0]!.services[0], protocolsOf(q, ["HTTP", "HTTPS"])]).toEqual([{ id: "d1", name: "API", protocol: "OPC UA", port: 443 }, ["HTTP", "HTTPS", "HTTP-Proxy", "SMB", "OPC UA"]]);
  });

  it("proposes the usual port with a known protocol and refuses a port that is none", () => {
    expect(changeService(start(), "d1", { protocol: "PostgreSQL" }).picture.nodes[0]!.services[0]).toMatchObject({ protocol: "PostgreSQL", port: 5432 });
    expect(changeService(start(), "d1", { port: 8443 }).picture.nodes[0]!.services[0]!.port).toBe(8443);
    expect(changeService(start(), "d1", { port: 70000 })).toMatchObject({ picture: start(), note: "Ein Port ist eine ganze Zahl von 1 bis 65535." });
    expect(changeService(start(), "d1", { port: Number.NaN }).note).toMatch(/ganze Zahl/);
  });

  it("proposes the next version only where the version is a number", () => {
    expect([nextVersion("3"), nextVersion("2026-12"), nextVersion("1.4")]).toEqual(["4", "2026-12", "1.4"]);
  });
});

describe("a way as a curve", () => {
  const node = { l: 100, r: 200, y: 50 };
  it("leaves on the side of the zone it leads to and ends at the service", () => {
    expect(wirePath(node, { l: 400, r: 480, y: 90 }, 0, 2, 1)).toBe("M200 50C300 50,300 90,398 90");
    expect(wirePath({ l: 400, r: 500, y: 50 }, { l: 100, r: 180, y: 90 }, 2, 0, 1)).toBe("M400 50C290 50,290 90,182 90");
  });
  it("swings out and back within one zone, and spreads the ways that leave one node", () => {
    expect(wirePath(node, { l: 110, r: 170, y: 250 }, 1, 1, 0)).toBe("M200 44C240 44,240 250,172 250");
    expect(wirePath(node, { l: 400, r: 480, y: 90 }, 0, 1, 3).startsWith("M200 62C")).toBe(true);
  });
});
