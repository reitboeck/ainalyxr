import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  changedClassification, classify, positionIn, proposalsOf, readChange, readClassification, readEnvChoice, resolveEnv,
  THREAT_LABELS, type CatalogueFile, type EnvChoice, type EnvSnapshot, type FileEntry, type Readings, type Resolved,
} from "@ainalyxr/core";
import { readCatalogues } from "./catalogues.js";
import type { StoredOverview } from "./model-results.js";
import { readOverview } from "./project-overview.js";
import { publish, storedResult, withProjectLock } from "./project-storage.js";
import { S } from "./texts/index.js";

interface Context {
  coverage: { stale: number; uncovered: number };
  guidanceFiles: string[];
  code: readonly FileEntry[];
  state: string;
  readings: Readings;
  threat: string | null;
  envChoice: EnvChoice | null;
}

export async function checkedEnvironment(catalogueDir: string, input: unknown): Promise<EnvChoice> {
  const choice = readEnvChoice(input);
  if (!choice) throw new Error(S().project.unknownEnvironment);
  if (choice.kind === "catalogue") {
    const file = (await readCatalogues(catalogueDir)).find((c) => c.key === choice.key);
    if (!file) throw new Error(S().project.noSuchCatalogue);
    if (!file.catalogue) throw new Error(S().project.catalogueUnreadable(file.error));
    if (choice.position) {
      if (!file.catalogue.picture) throw new Error(S().project.noPicture);
      if (!positionIn(file.catalogue.picture, choice.position)) throw new Error(S().project.noPosition);
    }
  }
  return choice;
}

/** Reads and writes use the same proposals and the same resolved catalogue. */
export class ProjectClassification {
  constructor(private readonly dataDir: string, private readonly catalogueDir: string) {}

  private async stored() {
    return readClassification(await storedResult(this.dataDir, "classification.json"));
  }

  /** The catalogues that lie with ainalyxr now, and the environment of the frame against them. */
  private async environment(choice: EnvChoice | null): Promise<{ catalogues: CatalogueFile[]; resolved: Resolved; snapshot: EnvSnapshot | null }> {
    const catalogues = await readCatalogues(this.catalogueDir);
    const resolved = resolveEnv(choice, catalogues);
    const file = resolved.file;
    return { catalogues, resolved, snapshot: file ? { key: file.key, hash: file.hash, catalogue: file.catalogue } : null };
  }

  async read(overview: StoredOverview | null, context: Context) {
    const env = await this.environment(context.envChoice);
    const classification = overview && await this.classificationOf(overview, env, context);
    return { env, classification };
  }

  /**
   * The pre-set answers, what the user confirmed, and the check points that follow. It builds
   * on the overview of the whole project and says which one, and what the name lists cannot see.
   */
  private async classificationOf(overview: StoredOverview, env: { resolved: Resolved }, context: Context) {
    const { code, coverage, guidanceFiles, readings, threat, state } = context;
    const blind = new Map<string, number>();
    const none = S().project.noExtension;
    for (const f of code) if (!["python", "javascript", "typescript", "java"].includes(f.language ?? "")) blind.set(f.ext || none, (blind.get(f.ext || none) ?? 0) + 1);
    const stored = await this.stored();
    // Include the confirmed bases (not translated display values) and the user's overrides.
    const answersHash = createHash("sha256").update(JSON.stringify(Object.keys(stored.answers).sort().map((id) => {
      const row = stored.answers[id]!;
      return [id, row.value, row.reason, row.confirmed?.basis, row.confirmed?.at];
    }))).digest("hex");
    return {
      ...classify(proposalsOf(readings, overview.answer, threat, env.resolved), stored, { resolved: env.resolved, readings, answer: overview.answer }),
      answersHash,
      read: {
        catalogueDir: this.catalogueDir,
        state, overviewAt: overview.run.at, overviewState: overview.state, ...coverage, codeFiles: code.length, guidanceFiles,
        // Extensions in scope the name lists were not written for: nothing is found there, whatever is there.
        blind: [...blind.entries()].map(([ext, files]) => ({ ext, files })).sort((a, b) => b.files - a.files),
      },
    };
  }

  /** An answer, a confirmation, or laying the classification down. Refused with the reason, never half done. */
  async change(input: unknown, current: (overview: StoredOverview) => Promise<Context>, setThreat: (value: "ki-fehler" | "feindliche-quelle") => Promise<void>,
    guard: (ids: string[], fix: boolean) => Promise<void>): Promise<void> {
    const change = readChange(input);
    if (!change) throw new Error(S().project.unknownClassificationChange);
    await withProjectLock(this.dataDir, async () => {
      const overview = await readOverview(this.dataDir);
      if (!overview) throw new Error(S().project.classificationNeedsOverview);
      const { coverage, readings, threat, state, envChoice } = await current(overview);
      if ("fix" in change && change.fix && coverage.stale > 0) throw new Error(S().project.overviewStale);
      const ids = "confirm" in change ? change.confirm.map(r => r.id) :
        "answer" in change && change.answer.id === "S12" ? ["S12"] : [];
      if (ids.includes("S12")) ids.push("threat");
      if (ids.includes("S13")) ids.push("environment");
      if (ids.length || ("fix" in change && change.fix)) await guard(ids, "fix" in change && change.fix);
      const stored = await this.stored();
      const env = await this.environment(envChoice);
      const next = changedClassification(stored, proposalsOf(readings, overview.answer, threat, env.resolved), change, new Date().toISOString(),
        { state, overviewAt: overview.run.at, environment: env.snapshot });
      await publish(join(this.dataDir, "classification.json"), JSON.stringify(next));
      // The threat assumption is the project's setting; its row only confirms it. The core has checked the value.
      if ("answer" in change && change.answer.id === "S12") {
        const threat = Object.entries(THREAT_LABELS).find(([, label]) => label === change.answer.value)?.[0];
        if (threat === "ki-fehler" || threat === "feindliche-quelle") await setThreat(threat);
      }
    });
  }
}
