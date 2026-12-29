import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  byTool, contradictionText, estimateFix, fixIds, fixLayers, fixPrompt, fixRanges, MAX_FIX_ITEMS,
  parseAnswer, placesOf, readFixAnswer, seenTexts, type PromptFile,
} from "@ainalyxr/core";
import type { StoredFixes, StoredRun } from "./model-results.js";
import type { ContradictionSet } from "./project-contradictions.js";
import { publish, storedResult } from "./project-storage.js";

interface Sources {
  root: string;
  state: string;
  guidance: readonly PromptFile[];
  guidanceNote: string;
  texts: ReadonlyMap<string, string>;
  hashes: ReadonlyMap<string, string>;
}

function guidanceKey({ guidance, guidanceNote }: Sources) {
  return createHash("sha256").update(JSON.stringify([guidanceNote, guidance.map(({ entry, text }) => [entry.path, text])])).digest("hex");
}

/** Preview and dispatch use the same order, exclusions, excerpts and estimates (45, 85). */
export function prepareFixes(set: ContradictionSet, sources: Sources) {
  if (!set) return null;
  const { stored, marked } = set;
  const open = set.all.filter((c) => !marked.has(c.key));
  if (!open.length) return null;
  const items = open.slice(0, MAX_FIX_ITEMS);
  const { state, guidance, guidanceNote, texts: code, hashes } = sources;
  const input = { state, answer: stored.answer, items, guidance, guidanceNote, code };
  const ranges = fixRanges(items, code, guidance);
  const prompt = fixPrompt(input);
  const sent = [...guidance.map((g) => g.entry.path), ...ranges.keys()];
  const files = Object.fromEntries(sent.map((path) => [path, hashes.get(path)!]));
  const estimate = estimateFix(Buffer.byteLength(prompt, "utf8"), items.length);
  const notSent = open.length - items.length;
  const token = createHash("sha256").update(JSON.stringify([sources.root, set.version, items.map((c) => c.key), files, notSent, marked.size]))
    .update(prompt).digest("hex");
  const preview = {
    token, count: items.length, notSent, marked: marked.size, files: sent, estimate,
    lines: [...ranges.values()].reduce((n, spans) => n + spans.reduce((m, [a, b]) => m + b - a + 1, 0), 0),
  };
  return {
    preview, prompt, items, files, state, overviewAt: stored.run.at, overviewKey: set.version, guidanceKey: guidanceKey(sources),
    // Preserve original line numbers for secret checks and answer verification alike.
    sentTexts: () => seenTexts(guidance, code, ranges),
    other: [items.map(contradictionText).join("\n"), fixLayers(input), guidanceNote].join("\n"),
  };
}

type Material = NonNullable<ReturnType<typeof prepareFixes>>;

export async function saveFixes(dir: string, m: Material, texts: ReadonlyMap<string, string>, text: string, run: StoredRun) {
  const answer = readFixAnswer(parseAnswer(text), fixIds(m.items.length), texts);
  const stored: StoredFixes = {
    overviewAt: m.overviewAt, overviewKey: m.overviewKey, guidanceKey: m.guidanceKey,
    state: m.state, items: m.items, notSent: m.preview.notSent, files: m.files, answer, run,
  };
  await publish(join(dir, "fixes.json"), JSON.stringify(stored));
}

/** W numbers always refer to the original request, even after the reviewer changes a mark. */
export async function readFixes(dir: string, set: ContradictionSet, sources: Sources) {
  const stored = await storedResult<StoredFixes>(dir, "fixes.json");
  if (!stored) return { storedFixes: null, fixes: null };
  const ids = fixIds(stored.items.length);
  const stale = !set || set.stored.run.at !== stored.overviewAt || (!!stored.overviewKey && stored.overviewKey !== set.version);
  const changed = Object.entries(stored.files).filter(([path, hash]) => sources.hashes.get(path) !== hash).map(([path]) => path);
  const context: "unbelegt" | "aktuell" | "veraltet" = !stored.guidanceKey ? "unbelegt"
    : stored.guidanceKey === guidanceKey(sources) ? "aktuell" : "veraltet";
  const current = !stale && !changed.length && context === "aktuell";
  const fixes = {
    stale, changed, context,
    run: stored.run, state: stored.state, notSent: stored.notSent, unseen: stored.answer.unseen,
    items: stored.items.map((c, i) => {
      const id = ids[i]!;
      const instruction = stored.answer.instructions.find((x) => x.id === id) ?? null;
      const marked = stale ? undefined : set.marked.get(c.key);
      return {
        id, kind: c.kind, byTool: byTool(c), text: contradictionText(c), places: placesOf(c),
        instruction, skipped: stored.answer.skipped.find((x) => x.id === id)?.reason ?? null,
        ...(marked ? { marked } : {}), canCopy: current && !marked && !!instruction,
      };
    }),
  };
  return { storedFixes: stored, fixes };
}
