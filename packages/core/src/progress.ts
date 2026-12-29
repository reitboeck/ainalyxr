/**
 * What can honestly be said about a call that is still running. The model gets everything
 * at once and does not say what it reads, so nothing here claims to know that. It is read
 * from the part of the answer that has been written so far, for display only: a result is
 * taken from the complete answer and from nothing else.
 */

/**
 * `wartet`: built, waiting for a free place before it is handed over (decision 56).
 * `uebergeben`: the agent has the prompt. `begonnen`: the model works, no text yet.
 */
export type Phase = "vorbereiten" | "wartet" | "uebergeben" | "begonnen" | "antwort" | "pruefen";

export interface Partial {
  /** The top-level key being written, as the fixed answer form names it. */
  readonly key: string | null;
  /** Known files named so far, and the latest of them. */
  readonly files: number;
  readonly lastFile: string | null;
  /** Highest first line of an explanation so far. */
  readonly line: number | null;
}

/** Reads an incomplete JSON text; what is not certain yet is left out. */
export function readPartial(text: string, known: ReadonlySet<string>, keys: readonly string[]): Partial {
  const files = new Set<string>();
  let key: string | null = null;
  let inner = "";
  let lastFile: string | null = null;
  let line: number | null = null;
  let depth = 0;
  for (let i = Math.max(0, text.indexOf("{")); i < text.length; i++) {
    const c = text[i];
    if (c === "{" || c === "[") depth += 1;
    else if (c === "}" || c === "]") depth -= 1;
    else if (c === '"') {
      let end = i + 1;
      while (end < text.length && text[end] !== '"') end += text[end] === "\\" ? 2 : 1;
      if (end >= text.length) break;
      const value = text.slice(i + 1, end);
      i = end;
      let next = end + 1;
      while (next < text.length && /\s/.test(text[next] ?? "")) next += 1;
      if (text[next] === ":") {
        inner = value;
        if (depth === 1) key = keys.includes(value) ? value : null;
      } else if (known.has(value)) {
        files.add(value);
        lastFile = value;
      } else if (inner === "zeilen" && key === "abschnitte") {
        const first = Number(/^\d+/.exec(value)?.[0] ?? 0);
        if (first > (line ?? 0)) line = first;
      }
    }
  }
  return { key, files: files.size, lastFile, line };
}

/** The keys of the answer forms, in the order the forms give them. */
export const ANSWER_KEYS = {
  triage: ["projekt", "bereiche", "endungen", "teile", "hinweise", "nicht_gesehen"],
  overview: ["L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8", "sicherheit", "nicht_gesehen"],
  explain: ["datei", "abschnitte", "nicht_gesehen"],
  check: ["punkte"],
  fix: ["anweisungen", "nicht_bearbeitet", "nicht_gesehen"],
  challenge: ["ergebnis", "antwort", "fundstellen", "nicht_gesehen"],
  followup: ["antwort", "fundstellen", "nicht_gesehen"],
} as const;
