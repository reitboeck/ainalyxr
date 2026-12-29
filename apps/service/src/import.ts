import { readFile } from "node:fs/promises";
import { parseAnswer } from "@ainalyxr/core";
import { clientOptions, readEnvelope } from "./client.js";
import { Connectors } from "./connectors.js";
import { Project } from "./project.js";
import { S } from "./texts/index.js";

/**
 * Takes over answers that were produced before the app existed, with the same answer
 * forms, so that the same analysis does not consume budget a second time.
 *
 *   node dist/import.js <project dir> overview <client output .json>
 *   node dist/import.js <project dir> explain <path in project> <client output .json>
 *
 * The usual checks run on the imported answer; an explanation is bound to the file's
 * current hash. Its original context is unknown, so it remains unverified.
 */
const [root, kind, ...rest] = process.argv.slice(2);
if (!root || (kind !== "overview" && kind !== "explain")) {
  console.error("usage: import.js <project dir> overview <json> | explain <path> <json>");
  process.exit(2);
}
const project = await Project.open(root, new Connectors({ client: clientOptions(process.env) }), process.env);
const source = rest[rest.length - 1] ?? "";
const run = readEnvelope(await readFile(source, "utf8"));
const info = { model: run.model, inputTokens: run.inputTokens, outputTokens: run.outputTokens, seconds: run.seconds, at: new Date().toISOString() };
if (kind === "overview") await project.importOverview(parseAnswer(run.text), info);
else await project.importExplanation(rest[0] ?? "", parseAnswer(run.text), info);
if (kind === "explain") console.warn(S().import.unverified);
console.log(S().import.taken(kind, kind === "explain" ? rest[0] ?? "" : "", info.inputTokens, info.outputTokens));
