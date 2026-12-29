/** Only new point answers require this form. Never infer it from a legacy claim or a comment. */
export const detailKeys = ["einstieg", "weg", "schutz", "wirkung", "annahmen"] as const;
export type FindingDetail = Record<typeof detailKeys[number], string>;

export function detailOf(raw: unknown): FindingDetail | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const detail = {} as FindingDetail;
  for (const key of detailKeys) {
    const field = (raw as Record<string, unknown>)[key];
    if (typeof field !== "string" || !field.trim()) return null;
    detail[key] = field.trim();
  }
  return detail;
}

export const requiresFindingReason = (v: string) => v === "stimmtnicht" || v === "unerheblich";

/** A missing field is a broken answer. A complete citation can still fail verification. */
export function completeCitation(p: Record<string, unknown>): p is { datei: string; zeilen: string; zitat: string } {
  return ["datei", "zeilen", "zitat"].every((key) => typeof p[key] === "string" && p[key].trim() !== "");
}
