import type { ClassView, Readings } from "./classification.js";
import { allowedPackages, COVERAGE_TARGET, type EnvSnapshot, type EnvRule } from "./environment.js";
import type { PictureView } from "./picture.js";
import type { GuidancePoint } from "./statements.js";

/** Comparisons can depend on more files than the few links shown beside the result. */
function comparedFiles(rule: EnvRule | null, readings: Readings): string[] {
  if (!rule) return [];
  if ("allow" in rule) return [...readings.packageFiles, ...readings.unreadablePackageFiles, ...readings.notReadPackageFiles.map((f) => f.path)];
  if ("ways" in rule && rule.ways === "out") return readings.links.map((link) => link.file);
  const kind = "ways" in rule ? "Eingang" : "show" in rule ? rule.show : rule.forbid;
  const hits = kind === "Netz" || kind === "Programme" ? readings.effects : readings.signals;
  return hits.filter((h) => h.kind === kind).map((h) => h.file);
}

/** Bind a direction to the services and paths actually compared, never to translated result text. */
function routeBasis(picture: PictureView | null | undefined, direction: "in" | "out") {
  if (!picture?.position) return null;
  const { node, service } = picture.position;
  const zones = new Map(picture.nodes.map((n) => [n.id, n.zone]));
  const services = new Map(picture.nodes.flatMap((n) => n.services.map((s) =>
    [s.id, [n.id, n.zone, s.id, s.protocol.toLowerCase(), s.port]] as const)));
  if (direction === "in") {
    const { state, origins } = picture.inbound;
    return [node, zones.get(node), service && services.get(service), state, origins?.map(([id, via]) => [id, zones.get(id), via])];
  }
  return [node, zones.get(node), picture.out.map((r) =>
    [r.state, r.services?.map((id) => services.get(id)), r.via?.map((id) => [id, zones.get(id)])])];
}

/**
 * Capture the meaning of editable questions separately from the hashes of the files.
 * The host supplies SHA-256. No copy of a requirement, quote or catalogue goes into review.json.
 */
export function reviewBasis(
  classification: ClassView, environment: EnvSnapshot | null, readings: Readings,
  statements: readonly GuidancePoint[], accepted: boolean, hash: (text: string) => string,
) {
  const criteria: Record<string, string> = {};
  const environmentFiles: Record<string, string[]> = {};
  // A file can be present in both inventories and change roles, without a single byte changing.
  const tests = readings.testReading;
  const scoped = tests ? [...tests.scoped].sort() : [];
  const reach = tests?.reached ?? null;
  if (readings.tests.length) {
    for (const id of ["TE1", "TE2", "TE6"]) criteria[id] = hash(JSON.stringify(scoped));
    criteria["TE5"] = hash(JSON.stringify([scoped, reach]));
  }
  criteria["TE4"] = hash(JSON.stringify([classification.environment?.coverage ?? COVERAGE_TARGET, scoped, reach]));
  const gaps = readings.notReadPackageFiles.map((f) => [f.path, f.why]).sort();
  const packages = gaps.length ? hash(JSON.stringify(gaps)) : null;
  if (packages) for (const id of ["SC1", "SC2", "SC3"]) criteria[id] = packages;

  for (const point of statements) {
    criteria[point.id] = hash(JSON.stringify([point.file, point.line, point.kind, point.requirement, point.quote, point.question]));
  }
  if (environment) {
    const picture = classification.environment?.picture;
    const routes = new Map<"in" | "out", string>();
    for (const point of environment.catalogue.own) {
      const rule = point.rule;
      const effective = rule && "allow" in rule ? { allow: [...allowedPackages(rule.allow)].sort() } : rule;
      if (rule && "ways" in rule && !routes.has(rule.ways)) {
        routes.set(rule.ways, hash(JSON.stringify(routeBasis(picture, rule.ways))));
      }
      criteria[point.id] = hash(JSON.stringify([environment.key, point.text, effective,
        rule && "ways" in rule ? routes.get(rule.ways) : null, rule && "allow" in rule ? packages : null]));
      environmentFiles[point.id] = comparedFiles(rule, readings);
    }
  }
  // Only these comparisons use the accepted requirements. Documentation uses behaviour alone.
  const requirements = (docs: boolean) => hash(JSON.stringify(accepted ? statements
    .filter((p) => !docs || p.kind === "verhalten")
    .map((p) => [p.id, p.file, p.line, p.requirement, p.quote]) : []));
  const all = requirements(false);
  const behaviour = requirements(true);
  for (const id of ["UB1", "UB2", "UB3"]) criteria[id] = all;
  for (const id of ["DO1", "DO2"]) criteria[id] = behaviour;
  return { criteria, environmentFiles };
}
