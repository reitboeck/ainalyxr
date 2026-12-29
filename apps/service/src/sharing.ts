import { PACKAGE_FILES, type MaterialKind, type PromptFile } from "@ainalyxr/core";

/** Classify the actual excerpts in this call, never the union of a batch.
 * A build script may itself be sent as code. A recognised guidance file
 * keeps its role even when its original inventory kind was plain text. */
export function materials(files: readonly PromptFile[], guidance: ReadonlySet<string>, docs = false): MaterialKind[] {
  const result = new Set<MaterialKind>(["structure"]);
  for (const { entry } of files) {
    if (guidance.has(entry.path) || entry.kind === "guidance") result.add("guidance");
    else if (docs) result.add("docs");
    else result.add(entry.kind === "code" ? "source" : "docs");
    if (PACKAGE_FILES.includes(entry.path.split("/").at(-1)!)) result.add("build");
  }
  return [...result];
}
