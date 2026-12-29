import type { PicNode, PicService, Picture } from "./api.js";
import { T } from "./i18n/index.js";

/**
 * Describing a target environment by clicking: every step takes a picture and gives the next
 * one, or says why nothing happened. Nothing here writes; the draft becomes a catalogue file
 * only when the user saves it, and the service reads it as strictly as a file.
 *
 * The page lays the picture out itself (zones as columns from outside to inside); nothing is
 * drawn freely. `wirePath` is the one piece of geometry: a way as a curve from a node to a
 * service.
 */

export type Selection = { readonly kind: "zone" | "node" | "service"; readonly id: string } | null;
export interface Step { readonly picture: Picture; readonly sel?: Selection; readonly note?: string }

/** Proposals for the kind of a node, in the current language. It is free text and changes nothing in the comparison. */
export const kinds = (): readonly string[] => T().picture.kinds;
/** The port proposed for a new service of a protocol. */
export const PORTS: Readonly<Record<string, number>> = {
  HTTPS: 443, HTTP: 80, "HTTP-Proxy": 3128, PostgreSQL: 5432, MySQL: 3306, SMB: 445, SFTP: 22, SSH: 22, SMTP: 25, FTP: 21, LDAP: 389, LDAPS: 636, Redis: 6379, MongoDB: 27017, AMQP: 5672, WebSocket: 443,
};
export const LIMITS = { zones: 12, nodes: 200, services: 30, ways: 1000 } as const;

const unique = (list: readonly string[]) => [...new Set(list)];
export const kindsOf = (p: Picture) => unique([...kinds(), ...p.nodes.map((n) => n.kind)]);
/** What ainalyxr knows a library for, the usual ones it does not, and what the picture already uses. */
export const protocolsOf = (p: Picture, known: readonly string[]) => unique([...known, "HTTP-Proxy", "SMB", ...p.nodes.flatMap((n) => n.services.map((s) => s.protocol))]);
export const nodeOfService = (p: Picture, id: string) => p.nodes.find((n) => n.services.some((s) => s.id === id));
export const serviceOf = (p: Picture, id: string) => nodeOfService(p, id)?.services.find((s) => s.id === id);
export const samePicture = (a: Picture, b: Picture) => JSON.stringify([a.zones, a.nodes, a.ways]) === JSON.stringify([b.zones, b.nodes, b.ways]);
export const sizes = (p: Picture) => T().picture.sizes(p.zones.length, p.nodes.length, p.nodes.reduce((sum, n) => sum + n.services.length, 0), p.ways.length);
/** Names in the net as typed: separated by commas, compared without case. */
export const namesFrom = (text: string) => unique(text.split(",").map((name) => name.trim().toLowerCase()).filter((name) => name !== ""));

function freshId(taken: readonly string[], stem: string): string {
  for (let i = 1; ; i++) if (!taken.includes(`${stem}-${i}`)) return `${stem}-${i}`;
}
function freshName(taken: readonly string[], stem: string): string {
  if (!taken.includes(stem)) return stem;
  for (let i = 2; ; i++) if (!taken.includes(`${stem} ${i}`)) return `${stem} ${i}`;
}
const clean = (text: string) => text.replace(/\s+/g, " ").trim();
const nodes = (p: Picture, change: (n: PicNode) => PicNode): Picture => ({ ...p, nodes: p.nodes.map(change) });

export function addZone(p: Picture): Step {
  if (p.zones.length >= LIMITS.zones) return { picture: p, note: T().picture.tooManyZones(LIMITS.zones) };
  const name = freshName(p.zones, T().picture.newZone);
  return { picture: { ...p, zones: [...p.zones, name] }, sel: { kind: "zone", id: name } };
}
export function renameZone(p: Picture, zone: string, to: string): Step {
  const name = clean(to);
  if (name === "" || name === zone) return { picture: p };
  if (p.zones.includes(name)) return { picture: p, note: T().picture.zoneExists(name) };
  return { picture: { ...nodes(p, (n) => (n.zone === zone ? { ...n, zone: name } : n)), zones: p.zones.map((z) => (z === zone ? name : z)) }, sel: { kind: "zone", id: name } };
}
/** `by` -1: one step to the outside, 1: one step to the inside. */
export function moveZone(p: Picture, zone: string, by: -1 | 1): Step {
  const i = p.zones.indexOf(zone), j = i + by;
  if (i < 0 || j < 0 || j >= p.zones.length) return { picture: p };
  const zones = [...p.zones];
  [zones[i], zones[j]] = [zones[j]!, zones[i]!];
  return { picture: { ...p, zones } };
}
export function removeZone(p: Picture, zone: string): Step {
  if (p.nodes.some((n) => n.zone === zone)) return { picture: p, note: T().picture.zoneNotEmpty };
  return { picture: { ...p, zones: p.zones.filter((z) => z !== zone) }, sel: null };
}

export function addNode(p: Picture, zone: string): Step {
  if (p.nodes.length >= LIMITS.nodes) return { picture: p, note: T().picture.tooManyNodes(LIMITS.nodes) };
  // The id is a key in the file and stays the same in every language; the name and kind are text.
  const id = freshId(p.nodes.map((n) => n.id), "knoten");
  return { picture: { ...p, nodes: [...p.nodes, { id, zone, name: freshName(p.nodes.map((n) => n.name), T().picture.newNode), kind: T().picture.defaultKind, foreign: false, names: [], services: [] }] }, sel: { kind: "node", id } };
}
export function changeNode(p: Picture, id: string, change: Partial<Pick<PicNode, "name" | "kind" | "foreign" | "names">>): Step {
  const next = { ...change, ...(change.name !== undefined ? { name: clean(change.name) } : {}), ...(change.kind !== undefined ? { kind: clean(change.kind) } : {}) };
  if (next.name === "" || next.kind === "") return { picture: p, note: T().picture.nodeEmpty };
  return { picture: nodes(p, (n) => (n.id === id ? { ...n, ...next } : n)) };
}
/** With the node go its services and every way from it or to one of them. */
export function removeNode(p: Picture, id: string): Step {
  const gone = p.nodes.find((n) => n.id === id)?.services.map((s) => s.id) ?? [];
  return { picture: { ...p, nodes: p.nodes.filter((n) => n.id !== id), ways: p.ways.filter((w) => w.from !== id && !gone.includes(w.to)) }, sel: null };
}

export function addService(p: Picture, node: string): Step {
  if ((p.nodes.find((n) => n.id === node)?.services.length ?? 0) >= LIMITS.services) return { picture: p, note: T().picture.tooManyServices(LIMITS.services) };
  const id = freshId(p.nodes.flatMap((n) => n.services.map((s) => s.id)), "dienst");
  return { picture: nodes(p, (n) => (n.id === node ? { ...n, services: [...n.services, { id, name: T().picture.newService, protocol: "HTTPS", port: PORTS["HTTPS"]! }] } : n)), sel: { kind: "service", id } };
}
/** A new protocol brings its usual port along, unless a port is given too. */
export function changeService(p: Picture, id: string, change: Partial<Pick<PicService, "name" | "protocol" | "port">>): Step {
  const next: Partial<PicService> = { ...change };
  if (change.name !== undefined) next.name = clean(change.name);
  if (change.protocol !== undefined) { next.protocol = clean(change.protocol); if (change.port === undefined && PORTS[next.protocol] !== undefined) next.port = PORTS[next.protocol]!; }
  if (next.name === "" || next.protocol === "") return { picture: p, note: T().picture.serviceEmpty };
  if (next.port !== undefined && (!Number.isInteger(next.port) || next.port < 1 || next.port > 65535)) return { picture: p, note: T().picture.portRange };
  return { picture: nodes(p, (n) => ({ ...n, services: n.services.map((s) => (s.id === id ? { ...s, ...next } : s)) })) };
}
export function removeService(p: Picture, id: string): Step {
  const owner = nodeOfService(p, id);
  return { picture: { ...nodes(p, (n) => ({ ...n, services: n.services.filter((s) => s.id !== id) })), ways: p.ways.filter((w) => w.to !== id) }, sel: owner ? { kind: "node", id: owner.id } : null };
}

/** A way leads from a node to a service of another node, and only once. */
export function addWay(p: Picture, from: string, to: string): Step {
  const owner = nodeOfService(p, to);
  if (!owner || !p.nodes.some((n) => n.id === from)) return { picture: p };
  if (owner.id === from) return { picture: p, note: T().picture.wayOther };
  if (p.ways.some((w) => w.from === from && w.to === to)) return { picture: p, note: T().picture.wayExists };
  if (p.ways.length >= LIMITS.ways) return { picture: p, note: T().picture.tooManyWays(LIMITS.ways) };
  return { picture: { ...p, ways: [...p.ways, { from, to }] }, sel: { kind: "node", id: from } };
}
export function removeWay(p: Picture, from: string, to: string): Step {
  return { picture: { ...p, ways: p.ways.filter((w) => !(w.from === from && w.to === to)) } };
}

/** The next version where the current one is a number; otherwise the user writes it. */
export const nextVersion = (version: string) => (/^\d{1,9}$/.test(version) ? String(Number(version) + 1) : version);

/** Left edge, right edge and vertical middle of a node or a service, within the picture. */
export interface Box { readonly l: number; readonly r: number; readonly y: number }

/**
 * A way as a curve from the node `s` to the service `e`. `from` and `to` are the columns of
 * their zones: to a zone further in it leaves on the right, to one further out on the left,
 * and within one zone it swings out to the right and comes back. `nth` spreads the ways that
 * leave one node, so that they do not start in one point.
 */
export function wirePath(s: Box, e: Box, from: number, to: number, nth: number): string {
  const y = Math.round(s.y + (nth - 1) * 6), end = Math.round(e.y);
  if (from < to) { const dx = Math.max(30, (e.l - s.r) / 2); return `M${Math.round(s.r)} ${y}C${Math.round(s.r + dx)} ${y},${Math.round(e.l - dx)} ${end},${Math.round(e.l - 2)} ${end}`; }
  if (from > to) { const dx = Math.max(30, (s.l - e.r) / 2); return `M${Math.round(s.l)} ${y}C${Math.round(s.l - dx)} ${y},${Math.round(e.r + dx)} ${end},${Math.round(e.r + 2)} ${end}`; }
  const x = Math.round(s.r + 24 + Math.min(20, Math.abs(end - y) * 0.08));
  return `M${Math.round(s.r)} ${y}C${x} ${y},${x} ${end},${Math.round(e.r + 2)} ${end}`;
}
