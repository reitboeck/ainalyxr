import type { Place, Readings } from "./classification.js";
import type { Link } from "./facts.js";
import { T } from "./i18n.js";
import { array, object, short, text, Unreadable } from "./strict.js";

/**
 * The target environment as a picture: zones from outside to inside, nodes in a zone,
 * services on a node, and ways from a node to a service (user request, 2026-12-04, after the
 *; decision 27). It is a part of the
 * catalogue file and so the user's statement, like the rest of it.
 *
 * Contracts:
 * - There are four things and nothing else. Protocol and port stand at the service, not at
 *   the way. The kind of a node is free text and changes nothing in the comparison.
 * - The picture makes nothing mandatory and switches nothing off. A point of the catalogue
 *   may refer to it by a rule; whether that point is mandatory, the catalogue says.
 * - Where the project sits is the reviewer's decision. It belongs to the classification, not
 *   to the catalogue, and ainalyxr never proposes it: the code does not say where it will run.
 * - The comparison uses only what was read without AI: the protocol from the name of a
 *   library, a target only where the address stands literally in the line. "Fits by
 *   protocol" is not "fits", and a row always says which of the two it is.
 * - "No way" means: not drawn. Whether the connection fails in the real environment, the
 *   picture does not say, and neither does ainalyxr.
 * - A statement of the overview is put beside a row when it cites the same file. Its words
 *   are never matched against the names of nodes.
 */

export interface PicService {
  readonly id: string;
  readonly name: string;
  readonly protocol: string;
  readonly port: number;
}

export interface PicNode {
  readonly id: string;
  /** The name of its zone. */
  readonly zone: string;
  readonly name: string;
  readonly kind: string;
  /** A third party's. Shown differently, compared the same. */
  readonly foreign: boolean;
  /** Names in the net. Only these are compared with an address in the code. */
  readonly names: readonly string[];
  readonly services: readonly PicService[];
}

/** From a node to a service of another node. */
export interface PicWay {
  readonly from: string;
  readonly to: string;
}

export interface Picture {
  /** From outside to inside. */
  readonly zones: readonly string[];
  readonly nodes: readonly PicNode[];
  readonly ways: readonly PicWay[];
}

/** Where the project sits: on a node, and where it provides one, as a service of that node. */
export interface Position {
  readonly node: string;
  readonly service: string | null;
}

export const PICTURE_LIMITS = { zones: 12, nodes: 200, services: 30, ways: 1000, names: 20, name: 80, kind: 40, protocol: 30, host: 253 } as const;
const IDENT = /^[a-z0-9][a-z0-9-]{0,39}$/;

function ident(value: unknown, where: string): string {
  const id = text(value, where, 40);
  if (!IDENT.test(id)) throw new Unreadable(T().picture.notIdent(where, short(id)));
  return id;
}

/** The picture from the parsed part of a catalogue file. Throws `Unreadable` with the place. */
export function readPicture(value: unknown, where: string): Picture {
  const L = PICTURE_LIMITS;
  const t = T().picture;
  const raw = object(value, where, ["zonen", "knoten", "wege"]);
  const zones = array(raw["zonen"], `${where}.zonen`, L.zones).map((zone, i) => text(zone, `${where}.zonen[${i}]`, L.name));
  zones.forEach((zone, i) => { if (zones.indexOf(zone) !== i) throw new Unreadable(t.twice(`${where}.zonen[${i}]`, short(zone))); });
  const owner = new Map<string, string>();
  const nodeIds = new Set<string>();
  const nodes = array(raw["knoten"], `${where}.knoten`, L.nodes).map((entry, i): PicNode => {
    const at = `${where}.knoten[${i}]`;
    const item = object(entry, at, ["id", "zone", "name", "art", "fremd", "namen", "dienste"]);
    const id = ident(item["id"], `${at}.id`);
    if (nodeIds.has(id)) throw new Unreadable(t.twice(`${at}.id`, id));
    nodeIds.add(id);
    const zone = text(item["zone"], `${at}.zone`, L.name);
    if (!zones.includes(zone)) throw new Unreadable(t.notZone(`${at}.zone`, short(zone)));
    if (item["fremd"] !== undefined && typeof item["fremd"] !== "boolean") throw new Unreadable(T().misc.strict.boolean(`${at}.fremd`));
    const services = array(item["dienste"], `${at}.dienste`, L.services).map((service, j): PicService => {
      const sat = `${at}.dienste[${j}]`;
      const d = object(service, sat, ["id", "name", "protokoll", "port"]);
      const sid = ident(d["id"], `${sat}.id`);
      if (owner.has(sid)) throw new Unreadable(t.serviceTwice(`${sat}.id`, sid));
      owner.set(sid, id);
      const port = d["port"];
      if (typeof port !== "number" || !Number.isInteger(port) || port < 1 || port > 65535) throw new Unreadable(t.port(`${sat}.port`));
      return { id: sid, name: text(d["name"], `${sat}.name`, L.name), protocol: text(d["protokoll"], `${sat}.protokoll`, L.protocol), port };
    });
    return {
      id, zone, name: text(item["name"], `${at}.name`, L.name), kind: text(item["art"], `${at}.art`, L.kind), foreign: item["fremd"] === true,
      names: array(item["namen"], `${at}.namen`, L.names).map((name, j) => text(name, `${at}.namen[${j}]`, L.host).toLowerCase()), services,
    };
  });
  const seen = new Set<string>();
  const ways = array(raw["wege"], `${where}.wege`, L.ways).map((entry, i): PicWay => {
    const at = `${where}.wege[${i}]`;
    const item = object(entry, at, ["von", "nach"]);
    const from = text(item["von"], `${at}.von`, 40), to = text(item["nach"], `${at}.nach`, 40);
    if (!nodeIds.has(from)) throw new Unreadable(t.notNode(`${at}.von`, short(from)));
    if (!owner.has(to)) throw new Unreadable(t.notService(`${at}.nach`, short(to)));
    if (owner.get(to) === from) throw new Unreadable(t.ownNode(at));
    if (seen.has(`${from}>${to}`)) throw new Unreadable(t.wayTwice(at, from, to));
    seen.add(`${from}>${to}`);
    return { from, to };
  });
  return { zones, nodes, ways };
}

/** The picture as it is written into a catalogue file, with the keys `readPicture` reads. */
export function pictureSource(picture: Picture): unknown {
  return {
    zonen: picture.zones,
    knoten: picture.nodes.map((n) => ({
      id: n.id, zone: n.zone, name: n.name, art: n.kind, ...(n.foreign ? { fremd: true } : {}), ...(n.names.length > 0 ? { namen: n.names } : {}),
      dienste: n.services.map((s) => ({ id: s.id, name: s.name, protokoll: s.protocol, port: s.port })),
    })),
    wege: picture.ways.map((w) => ({ von: w.from, nach: w.to })),
  };
}

/**
 * A picture as it comes from outside (the editor of the app), read as strictly as from a file:
 * it goes through the same reader, so that the app can write nothing a file could not hold.
 */
export function pictureFrom(input: unknown): Picture {
  let source: unknown;
  try { source = pictureSource(input as Picture); } catch { throw new Error(T().picture.noForm); }
  try { return readPicture(source, T().picture.root); } catch (error) { throw error instanceof Unreadable ? new Error(error.message) : error; }
}

/** A stored position as far as the picture still has it; null where the node or the service is gone. */
export function positionIn(picture: Picture, position: Position | null): Position | null {
  if (!position) return null;
  const node = picture.nodes.find((n) => n.id === position.node);
  if (!node) return null;
  if (position.service !== null && !node.services.some((s) => s.id === position.service)) return null;
  return position;
}

// ------------------------------------------------------------------ the comparison, without AI

/**
 * "fit": the address in the code stands at a node a way leads to. "proto": a way leads to a
 * service of this protocol, but the target in the code was not read. "via": only through a
 * node in between. "none": no way drawn. "local": the target is the machine itself.
 * "unknown": the name tells no protocol, so nothing was compared. "unset": the project sits
 * on no node.
 */
export type WayState = "fit" | "proto" | "via" | "none" | "local" | "unknown" | "unset";

/** A statement of the overview (L8), a claim. */
export interface Claim {
  readonly text: string;
  readonly places: readonly Place[];
}

export interface OutRow {
  /** In words: one protocol, several the name may stand for, or that none was read. */
  readonly protocol: string;
  readonly target: string | null;
  /** Lines read; `places` links the first three. */
  readonly count: number;
  readonly places: readonly Place[];
  readonly state: WayState;
  /** Identifiers behind this comparison, independent of the displayed language (decision 92). */
  readonly services?: readonly string[];
  readonly via?: readonly string[];
  readonly text: string;
  readonly claims: readonly Claim[];
}

export interface InboundView {
  /** "look": code and picture disagree about whether something comes in. "none": nothing read, not set as a service. */
  readonly state: "ok" | "look" | "none" | "unset";
  readonly title: string;
  readonly text: string;
  /** Who reaches the service the project is set as, in words; empty where it is set as none. */
  readonly reach: string;
  /** Nodes from which this service can be reached, with the next hop for indirect routes. */
  readonly origins?: readonly (readonly [string, string | null])[];
  readonly count: number;
  readonly places: readonly Place[];
}

export type WayKind = "plain" | "fact" | "idle" | "in" | "dim";

export interface PictureView extends Picture {
  /** How each way stands to the project: used by something read, leaving unused, coming in, or unrelated. */
  readonly wayKinds: readonly WayKind[];
  readonly position: Position | null;
  /** Set when a stored position is no longer in the picture. */
  readonly lost: string | null;
  readonly out: readonly OutRow[];
  readonly inbound: InboundView;
  /** Ways leaving the project's node that nothing read stands for. */
  readonly idle: readonly string[];
  /** Statements of the overview about the net that stand beside no row. */
  readonly claims: readonly Claim[];
  /** For the window "what follows": ways out, who reaches it, and the comparison in one line. Null without a position. */
  readonly summary: { readonly leaving: readonly string[]; readonly reach: string; readonly out: string } | null;
  /** Protocols ainalyxr knows a library name for. A service with another protocol is never matched. */
  readonly protocols: readonly string[];
}

const LOCAL = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const label = (s: PicService) => `${s.protocol} ${s.port}`;

interface Group { readonly protocols: readonly string[]; readonly target: string | null; readonly port: number | null; readonly links: readonly Link[] }

/** Links that say the same about protocol and target are one row. */
function groups(links: readonly Link[]): Group[] {
  const map = new Map<string, { protocols: readonly string[]; target: string | null; port: number | null; links: Link[] }>();
  for (const link of [...links].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)) {
    const key = JSON.stringify([link.protocols, link.target, link.port]);
    const group = map.get(key) ?? { protocols: link.protocols, target: link.target, port: link.port, links: [] };
    group.links.push(link);
    map.set(key, group);
  }
  return [...map.values()];
}

/**
 * The picture with the project in it. `position` is taken as far as the picture has it;
 * `claims` are the statements of the overview about the net, put beside a row that was read
 * in a file they cite.
 */
export function pictureView(picture: Picture, stored: Position | null, readings: Readings, claims: readonly Claim[], protocols: readonly string[]): PictureView {
  const position = positionIn(picture, stored);
  const t = T().picture;
  const lost = stored && !position ? t.lost : null;
  const nodeOf = (id: string) => picture.nodes.find((n) => n.id === id)!;
  const serviceOf = (id: string) => { for (const node of picture.nodes) for (const service of node.services) if (service.id === id) return { node, service }; throw new Error(t.unknownService(id)); };
  const hasWay = (from: string, to: string) => picture.ways.some((w) => w.from === from && w.to === to);
  const named = (c: { node: PicNode; service: PicService }) => `${c.node.name} (${label(c.service)})`;
  const zoned = (ids: readonly string[]) => ids.map((id) => `${nodeOf(id).name} (${nodeOf(id).zone})`).join(", ");
  const zonesOf = (ids: readonly string[]) => picture.zones.filter((zone) => ids.some((id) => nodeOf(id).zone === zone));

  /** Every node reached from one along ways, with the node before it. */
  const reachFrom = (from: string) => {
    const prev = new Map<string, string | null>([[from, null]]);
    for (const queue = [from]; queue.length > 0;) {
      const at = queue.shift()!;
      for (const w of picture.ways) { const to = serviceOf(w.to).node.id; if (w.from === at && !prev.has(to)) { prev.set(to, at); queue.push(to); } }
    }
    return prev;
  };

  const used = new Set<string>();
  const beside = new Set<Claim>();
  const out = groups(readings.links).map((group): OutRow => {
    const files = new Set(group.links.map((l) => l.file));
    const said = claims.filter((claim) => claim.places.some((place) => files.has(place.path)));
    said.forEach((claim) => beside.add(claim));
    const base = {
      protocol: group.protocols.length > 0 ? group.protocols.join(t.or) : t.noProtocol, target: group.target === null ? null : `${group.target}${group.port === null ? "" : `:${group.port}`}`,
      count: group.links.length, places: group.links.slice(0, 3).map((l) => ({ path: l.file, line: l.line })), claims: said,
    };
    if (group.target !== null && LOCAL.has(group.target)) return { ...base, state: "local", text: t.local };
    if (group.protocols.length === 0) return { ...base, state: "unknown", text: t.unknown };
    if (!position) return { ...base, state: "unset", text: t.unset };
    const from = position.node;
    const all = picture.nodes.flatMap((node) => node.services
      .filter((service) => group.protocols.some((p) => same(p, service.protocol)) && (group.target === null || node.names.includes(group.target)) && (group.port === null || service.port === group.port))
      .map((service) => ({ node, service })));
    const direct = all.filter((c) => hasWay(from, c.service.id));
    if (direct.length > 0) {
      direct.forEach((c) => used.add(`${from}>${c.service.id}`));
      const names = direct.map(named).join(", ");
      const services = direct.map((c) => c.service.id).sort();
      return group.target !== null
        ? { ...base, services, state: "fit", text: t.fit(names) }
        : { ...base, services, state: "proto", text: t.proto(names) };
    }
    const prev = reachFrom(from);
    for (const c of all) for (const relay of prev.keys()) {
      if (relay === from || !hasWay(relay, c.service.id)) continue;
      const via: string[] = [];
      for (let at: string | null | undefined = relay; at && at !== from; at = prev.get(at)) via.unshift(at);
      return { ...base, services: [c.service.id], via, state: "via", text: t.via(via.map((id) => nodeOf(id).name).join(t.and), named(c)) };
    }
    if (all.length > 0) return { ...base, services: all.map((c) => c.service.id).sort(), state: "none", text: t.noneFromNode(all.map(named).join(", ")) };
    return { ...base, state: "none", text: group.target !== null ? t.noneNamed(base.protocol, base.target ?? "") : t.noneOffered(base.protocol) };
  });

  const listen = readings.signals.filter((s) => s.kind === "Eingang").sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  const heard = { count: listen.length, places: listen.slice(0, 3).map((s) => ({ path: s.file, line: s.line })) };
  const inbound = ((): InboundView & { direct: string[]; far: string[] } => {
    const ti = t.inbound;
    if (!position) return { ...heard, state: "unset", title: ti.unsetTitle, text: ti.unsetText, reach: "", direct: [], far: [] };
    if (position.service === null) {
      return listen.length > 0
        ? { ...heard, state: "look", title: ti.noWayTitle, text: ti.noWayText, reach: "", direct: [], far: [] }
        : { ...heard, state: "none", title: ti.noneTitle, text: ti.noneText, reach: "", direct: [], far: [] };
    }
    const mine = serviceOf(position.service);
    const direct = [...new Set(picture.ways.filter((w) => w.to === position.service).map((w) => w.from))];
    const via = new Map<string, string | null>(direct.map((id) => [id, null]));
    for (const queue = [...direct]; queue.length > 0;) {
      const at = queue.shift()!;
      const ids = nodeOf(at).services.map((s) => s.id);
      for (const w of picture.ways) if (ids.includes(w.to) && !via.has(w.from) && w.from !== position.node) { via.set(w.from, at); queue.push(w.from); }
    }
    const origins = [...via.entries()].sort(([a], [b]) => a.localeCompare(b));
    const far = [...via.keys()].filter((id) => !direct.includes(id));
    const reach = ti.reach(direct.length > 0 ? zoned(direct) : ti.nobody, far.length > 0 ? far.map((id) => ti.via(zoned([id]), nodeOf(via.get(id)!).name)).join(", ") : null);
    return listen.length > 0
      ? { ...heard, origins, state: "ok", title: ti.setTitle(mine.service.name), text: ti.okText(named(mine)), reach, direct, far }
      : { ...heard, origins, state: "look", title: ti.setTitle(mine.service.name), text: ti.lookText(named(mine)), reach, direct, far };
  })();

  const leaving = position ? picture.ways.filter((w) => w.from === position.node) : [];
  const none = out.filter((row) => row.state === "none").length, through = out.filter((row) => row.state === "via").length, compared = out.filter((row) => ["fit", "proto", "via", "none"].includes(row.state)).length;
  const outLine = compared === 0 ? t.out.nothing
    : none + through === 0 ? t.out.fit(compared)
    : [none > 0 ? t.out.noWay(none) : "", through > 0 ? t.out.through(through) : ""].filter((part) => part !== "").join(", ");
  const near = zonesOf(inbound.direct), wide = zonesOf(inbound.far).filter((zone) => !near.includes(zone));
  return {
    ...picture, position, lost, out, claims: claims.filter((claim) => !beside.has(claim)), protocols,
    inbound: { ...(inbound.origins ? { origins: inbound.origins } : {}), state: inbound.state, title: inbound.title, text: inbound.text, reach: inbound.reach, count: inbound.count, places: inbound.places },
    wayKinds: picture.ways.map((w): WayKind => !position ? "plain" : w.from === position.node ? (used.has(`${w.from}>${w.to}`) ? "fact" : "idle") : position.service !== null && w.to === position.service ? "in" : "dim"),
    idle: leaving.filter((w) => !used.has(`${w.from}>${w.to}`)).map((w) => t.idle(named(serviceOf(w.to)))),
    summary: !position ? null : {
      leaving: leaving.map((w) => named(serviceOf(w.to))),
      reach: position.service === null ? t.summary.notService
        : near.length === 0 ? t.summary.noWayIn
        : t.summary.reach(near.join(", "), wide.length > 0 ? wide.join(", ") : null),
      out: outLine,
    },
  };
}

/** What differs between two pictures, in sentences. Counts, not a list of every node: the page shows the picture itself. */
export function pictureChanges(before: Picture | null, now: Picture | null): string[] {
  const t = T().picture.changes;
  if (!before && !now) return [];
  if (!before) return [t.added];
  if (!now) return [t.removed];
  if (JSON.stringify(pictureSource(before)) === JSON.stringify(pictureSource(now))) return [];
  const sizes = (p: Picture) => t.sizes(p.zones.length, p.nodes.length, p.nodes.reduce((sum, n) => sum + n.services.length, 0), p.ways.length);
  const gone = before.nodes.filter((n) => !now.nodes.some((m) => m.id === n.id)).map((n) => n.name);
  const fresh = now.nodes.filter((n) => !before.nodes.some((m) => m.id === n.id)).map((n) => n.name);
  const names = (list: readonly string[]) => t.names(list.slice(0, 5).join(", "), list.length - 5);
  return [t.changed(sizes(before), sizes(now), fresh.length > 0 ? names(fresh) : null, gone.length > 0 ? names(gone) : null)];
}
