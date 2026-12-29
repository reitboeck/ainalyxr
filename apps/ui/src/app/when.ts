/** The ids of the classification's questions a condition may name. */
const ID = /\b(S(?:1[0-3]|[1-9]))\b/;

/** Splits a condition into plain text and ids that carry their own line of the hint. */
export function whenPieces(text: string, hint: string): { text: string; tip: string }[] {
  const titles = new Map(hint.split(" · ").map((line) => [line.slice(0, line.indexOf(":")), line] as const).filter(([id]) => id !== ""));
  return text.split(ID).filter((part) => part !== "").map((part) => ({ text: part, tip: ID.test(part) && part.match(ID)?.[0] === part ? titles.get(part) ?? "" : "" }));
}
