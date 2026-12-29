import type { LayerCheck } from "./api.js";
import { T } from "./i18n/index.js";

/**
 * `label` says what kind of sentence follows. `lead` marks what answers "what was found and
 * what does it mean"; the rest says what the comparison could not see.
 */
export interface LayerNote { text: string; warn: boolean; label?: string; lead?: boolean }

const some = (paths: readonly string[]) => T().layers.some(paths.slice(0, 5).join(", "), Math.max(0, paths.length - 5));
const files = (n: number) => T().layers.files(n);

/** Which layer uses which against the claim, the most frequent pair first. */
export function breakPairs(breaks: LayerCheck["breaks"]): { from: string; to: string; count: number }[] {
  const pairs: { from: string; to: string; count: number }[] = [];
  for (const b of breaks) {
    const pair = pairs.find((p) => p.from === b.fromLayer && p.to === b.toLayer);
    if (pair) pair.count++;
    else pairs.push({ from: b.fromLayer, to: b.toLayer, count: 1 });
  }
  return pairs.sort((a, b) => b.count - a.count);
}

function pairText(breaks: LayerCheck["breaks"]): string {
  const pairs = breakPairs(breaks);
  const shown = pairs.slice(0, 5).map((p) => T().layers.pair(p.from, p.to, breaks.length > 1 ? p.count : null));
  return `${shown.join(", ")}${pairs.length > 5 ? T().layers.morePairs(pairs.length - 5) : ""}`;
}

/**
 * What the comparison found, what that means, what to do with it and, as plainly, what it
 * could not see. A number alone is not an answer: every result comes with its meaning, and
 * "no contradiction" only ever together with its reach.
 */
export function layerNotes(c: LayerCheck): LayerNote[] {
  const t = T().layers;
  if (c.duplicateNames.length > 0) {
    return [{ warn: true, lead: true, text: t.duplicates(c.duplicateNames.join(", ")) }];
  }
  const notes: LayerNote[] = [];
  const n = c.breaks.length;
  const counted = t.counted(c.crossing);
  if (n > 0) {
    notes.push(
      { warn: true, lead: true, label: t.labels.result, text: t.breaks(counted, c.crossing - n, n, pairText(c.breaks)) },
      { warn: false, lead: true, label: t.labels.meaning, text: t.breaksMeaning(n) },
      { warn: false, lead: true, label: t.labels.todo, text: t.breaksTodo(n) },
    );
  } else if (c.crossing === 0) {
    notes.push(
      { warn: false, lead: true, label: t.labels.result, text: t.noCrossing },
      { warn: false, lead: true, label: t.labels.meaning, text: t.noCrossingMeaning },
    );
  } else {
    notes.push(
      { warn: false, lead: true, label: t.labels.result, text: t.clear(counted) },
      { warn: false, lead: true, label: t.labels.meaning, text: t.clearMeaning },
    );
  }
  notes.push({ warn: false, label: t.labels.reach, text: t.reach });
  if (c.unread.length > 0) notes.push({ warn: true, text: t.unread(files(c.unread.length), some(c.unread)) });
  if (c.unassigned.length > 0) notes.push({ warn: true, text: t.unassigned(files(c.unassigned.length), some(c.unassigned)) });
  if (c.ambiguous.length > 0) notes.push({ warn: true, text: t.ambiguous(files(c.ambiguous.length), some(c.ambiguous)) });
  if (c.unknownPaths.length > 0) notes.push({ warn: true, text: t.unknownPaths(some(c.unknownPaths)) });
  if (c.unknownLayers.length > 0) notes.push({ warn: true, text: t.unknownLayers(c.unknownLayers.join(", ")) });
  return notes;
}
