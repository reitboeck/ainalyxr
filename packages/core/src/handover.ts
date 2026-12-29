import { secretsIn } from "./facts.js";
import { T } from "./i18n.js";
import { FINDING_LABELS, VERDICT_LABELS, type FindingView, type ReviewView } from "./review.js";

/**
 * Findings as text to hand to the agent that wrote the code (decision 75). Built only on the
 * user's click; nothing is sent anywhere, the app puts it on the clipboard. Places go as path and
 * lines, never as quotes of code (as the work instructions, 45). A finding whose text looks like
 * a secret is held back whole and named; nothing is cut out of it.
 */
export interface Handover {
  readonly text: string;
  /** The findings in the text, as "B" and number. */
  readonly given: readonly string[];
  /** The findings held back, with the name of the pattern; the matched text is never kept. */
  readonly held: readonly { readonly finding: string; readonly pattern: string }[];
}

const lines = (l: readonly [number, number] | null) => (l === null ? "" : l[0] === l[1] ? `:${l[0]}` : `:${l[0]}–${l[1]}`);

/** `ids` are finding ids in the order chosen; `verdicts`: whether the user's verdicts go along. */
export function handover(view: Pick<ReviewView, "findings" | "points" | "state">, ids: readonly string[], verdicts: boolean): Handover {
  const t = T().review.handover;
  const chosen = ids.map((id) => {
    const finding = view.findings.find((f) => f.id === id);
    if (!finding) throw new Error(t.unknown(id));
    return finding;
  });
  if (chosen.length === 0) throw new Error(t.none);
  const blocks: string[] = [];
  const given: string[] = [];
  const held: { finding: string; pattern: string }[] = [];
  for (const f of chosen) {
    const block = blockOf(f, view, verdicts);
    const hit = secretsIn("", block)[0];
    if (hit) { held.push({ finding: `B${f.n}`, pattern: hit.pattern }); continue; }
    blocks.push(block);
    given.push(`B${f.n}`);
  }
  const tail = [t.left(verdicts), ...(held.length ? [t.held(held.map((h) => `${h.finding} (${h.pattern})`).join(", "))] : [])];
  return { text: [t.head(view.state), t.claim, ...blocks, tail.join("\n")].join("\n\n") + "\n", given, held };
}

function blockOf(f: FindingView, view: Pick<ReviewView, "points">, verdicts: boolean): string {
  const t = T().review.handover;
  const point = view.points.find((p) => p.id === f.point);
  const places = f.places.map((p) => `${p.path}${lines(p.lines)}`);
  return [
    t.finding(f.n, f.point, point?.question ?? ""),
    f.text.trim(),
    ...(f.from ? [t.from(f.from.path)] : []),
    places.length ? t.places(places.join(", ")) : t.noPlace,
    ...(verdicts ? [t.verdicts(FINDING_LABELS[f.v], point ? VERDICT_LABELS[point.verdict] : "–")] : []),
    ...(f.stale ? [f.from ? t.staleFrom : t.stale] : []),
  ].join("\n");
}
