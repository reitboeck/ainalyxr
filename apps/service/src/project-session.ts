import { assignment, identifyFresh } from "./project-origin.js";
import { mkdir, readdir, readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { isLang, type Lang } from "@ainalyxr/core";
import type { Connectors } from "./connectors.js";
import { inventory, readProjectFiles } from "./project-files.js";
import { readProjectSettings } from "./project-settings.js";
import { orCancelled } from "./programs.js";
import { dataRoot, projectDirectory } from "./store.js";
import { S } from "./texts/index.js";

/** Prepare a complete reading before replacing the open project. */
export async function openSession(path: string, connectors: Connectors, env: NodeJS.ProcessEnv, signal?: AbortSignal) {
  const root = resolve(path);
  if (!(await stat(root).catch(() => null))?.isDirectory()) throw new Error(S().project.notDirectory(root));
  const data = dataRoot(env);
  const dataDir = await projectDirectory(data, root);
  const origin = await assignment(dataDir);
  const catalogueDir = join(data, "kataloge");
  await mkdir(catalogueDir, { recursive: true });
  await mkdir(join(dataDir, "files"), { recursive: true });
  await mkdir(join(dataDir, "parts"), { recursive: true });
  const saved = await readProjectSettings(dataDir, root);
  const source = await inventory(root, signal);
  const readAt = new Date().toISOString();
  const former = saved?.lang ? null : await earliestRunLanguage(dataDir);
  // A cancelled search for agents is not this project's. Look again.
  await orCancelled(connectors.ready().catch(() => connectors.ready()), signal);
  const inventoryFiles = await readProjectFiles(source, signal);
  await identifyFresh(dataDir, root);
  return { root, dataDir, origin, catalogueDir, saved, former, git: source.git, readAt, ...inventoryFiles };
}

/**
 * The language of the earliest call stored in a project's data folder, found by the shape of a
 * stored run (model, input tokens, time) wherever it lies; a run without a language is German,
 * as everything stored before languages existed. Null when nothing has been stored yet. A file
 * that cannot be read or parsed is passed over: it holds no run that could be shown either.
 */
export async function earliestRunLanguage(dir: string): Promise<Lang | null> {
  let earliest: { at: string; lang: Lang } | null = null;
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) { value.forEach(visit); return; }
    if (value === null || typeof value !== "object") return;
    const v = value as Record<string, unknown>;
    if (typeof v["model"] === "string" && typeof v["inputTokens"] === "number" && typeof v["at"] === "string") {
      const lang = isLang(v["lang"]) ? v["lang"] : "de";
      if (earliest === null || v["at"] < earliest.at) earliest = { at: v["at"], lang };
    }
    Object.values(v).forEach(visit);
  };
  const walkDir = async (at: string): Promise<void> => {
    for (const entry of await readdir(at, { withFileTypes: true }).catch(() => [])) {
      const path = join(at, entry.name);
      if (entry.isDirectory() && entry.name !== "historie") await walkDir(path);
      else if (entry.isFile() && entry.name.endsWith(".json") && entry.name !== "project.json") {
        const text = await readFile(path, "utf8").catch(() => null);
        if (text === null) continue;
        try { visit(JSON.parse(text)); } catch { /* not a stored result */ }
      }
    }
  };
  await walkDir(dir);
  return (earliest as { at: string; lang: Lang } | null)?.lang ?? null;
}
