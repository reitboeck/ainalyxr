/** English texts of the area "picture"; the type makes every German text required here. */
import type { picture as de } from "../de/picture.js";

/** A number and a word: "1 zone", "3 zones". */
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const picture: typeof de = {
  root: "Picture",
  notIdent: (where: string, id: string) => `${where}: "${id}" is not an identifier. Allowed are lower-case letters, digits and hyphens, at most 40 characters.`,
  twice: (where: string, value: string) => `${where}: "${value}" stands twice.`,
  notZone: (where: string, zone: string) => `${where}: "${zone}" is not a zone of this picture.`,
  serviceTwice: (where: string, id: string) => `${where}: "${id}" stands twice. The identifier of a service holds in the whole picture.`,
  port: (where: string) => `${where}: a whole number from 1 to 65535 is expected.`,
  notNode: (where: string, id: string) => `${where}: "${id}" is not a node of this picture.`,
  notService: (where: string, id: string) => `${where}: "${id}" is not a service of this picture. A route leads to a service.`,
  ownNode: (where: string) => `${where}: the route leads to a service of its own node.`,
  wayTwice: (where: string, from: string, to: string) => `${where}: the route from "${from}" to "${to}" stands twice.`,
  noForm: "The picture has no known form.",
  unknownService: (id: string) => `Unknown service: ${id}`,

  lost: "The position set no longer exists in the picture. Set the project again.",
  or: " or ",
  noProtocol: "protocol not read",
  local: "The target is the machine itself. That needs no route in the picture.",
  unknown: "Not compared: ainalyxr knows no protocol for this name and reads no target.",
  unset: "Not compared: the project is set on no node in the picture.",
  fit: (names: string) => `Route drawn to ${names}. The address in the code stands at this node in the picture.`,
  proto: (names: string) => `By protocol, the route to ${names} fits. Where the code really goes is not read.`,
  and: " and ",
  via: (chain: string, target: string) => `No direct route. Through ${chain} one leads to ${target}. Whether the code uses the node in between and whether that node passes it on, neither the picture nor the code says.`,
  noneFromNode: (at: string) => `No route from the node. The service exists in the picture at ${at}.`,
  noneNamed: (protocol: string, target: string) => `No route. In the picture no node with ${protocol} carries the name ${target}.`,
  noneOffered: (protocol: string) => `No route. In the picture no node offers ${protocol}.`,

  inbound: {
    unsetTitle: "not compared",
    unsetText: "The project is set on no node in the picture.",
    noWayTitle: "no route to it",
    noWayText: "By the name list the project takes connections, but it is not set as a service here. In the picture no route leads to it.",
    noneTitle: "not set as a service",
    noneText: "Name list: no hit for a listening entry. That does not mean nothing comes in.",
    nobody: "nobody",
    via: (node: string, relay: string) => `${node} through ${relay}`,
    reach: (direct: string, far: string | null) =>
      `Directly reachable from: ${direct}.${far !== null ? ` Indirectly: ${far}. Whether a node in between passes it on, the picture does not say.` : ""}`,
    setTitle: (name: string) => `set as ${name}`,
    okText: (service: string) => `In the picture the project is the service ${service}. Port and protocol in the code are not compared.`,
    lookText: (service: string) => `In the picture the project is the service ${service}, but the name list found nothing that takes connections.`,
  },
  out: {
    nothing: "nothing read that can be compared",
    fit: (n: number) => `${count(n, "connection read fits", "connections read fit")} a route`,
    noWay: (n: number) => `${count(n, "connection", "connections")} without a route`,
    through: (n: number) => `${n} only through a node in between`,
  },
  idle: (service: string) => `to ${service}`,
  summary: {
    notService: "Not set as a service: in the picture no route leads to the project.",
    noWayIn: "Set as a service, but in the picture no route leads to it.",
    reach: (near: string, wide: string | null) => `Reachable from: ${near}.${wide !== null ? ` Indirectly from: ${wide}.` : ""}`,
  },
  changes: {
    added: "The catalogue now has a picture of the environment.",
    removed: "The catalogue no longer has a picture of the environment.",
    sizes: (zones: number, nodes: number, services: number, ways: number) =>
      `${count(zones, "zone", "zones")}, ${count(nodes, "node", "nodes")}, ${count(services, "service", "services")}, ${count(ways, "route", "routes")}`,
    names: (names: string, more: number) => `${names}${more > 0 ? ` and ${more} more` : ""}`,
    changed: (before: string, now: string, fresh: string | null, gone: string | null) =>
      `The picture of the environment has changed: was ${before}; is ${now}.${fresh !== null ? ` New: ${fresh}.` : ""}${gone !== null ? ` Dropped: ${gone}.` : ""}`,
  },
};
