import type { Job, PromptKey } from "./api.js";

/** A piece of a shown prompt: ainalyxr's fixed text, or a placeholder for material. */
export interface Piece { readonly text: string; readonly slot: boolean }

/** Splits a template at its ‹placeholders›; the pieces put together give the text back. */
export function pieces(text: string): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  for (const match of text.matchAll(/‹[^›]*›/g)) {
    if (match.index > at) out.push({ text: text.slice(at, match.index), slot: false });
    out.push({ text: match[0], slot: true });
    at = match.index + match[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at), slot: false });
  return out;
}

/**
 * Which prompt a call of this kind sends. A plan of one part sends the prompt of the overview
 * in one call: the service only names a part to the model when there are several.
 */
export function promptOf(kind: Job["kind"], parts: number): PromptKey {
  return kind === "part" && parts <= 1 ? "overview" : kind;
}
