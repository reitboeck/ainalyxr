/**
 * Joins items an AI named (left out, not seen, not split) into one line. Each item stays
 * exactly as the AI wrote it: only the separator follows it. An item that already ends a
 * sentence is followed by a space, any other by "; ", so no ".;" stands between two items.
 */
export function joinItems(items: readonly string[]): string {
  return items.map((item, i) => (i === items.length - 1 ? item : /[.!?…:;]["“”'’)\]]*$/.test(item) ? `${item} ` : `${item}; `)).join("");
}
