/**
 * A reader for the small Markdown subset the handbook is written in. It turns text into a
 * tree of plain data that the handbook component renders with Angular templates: nothing is
 * ever turned into HTML, so nothing in a document can become markup or script.
 *
 * Supported: ATX headings (# to ####), paragraphs, "-" and "1." lists with one nested level,
 * pipe tables, fenced code blocks, and inline code, **bold**, *italic* and [links](target).
 * Anything else stays text as written. The handbook is ainalyxr's own document, bundled at
 * build time; this is not a general Markdown parser and does not try to be one.
 */

export type Inline =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "code"; readonly text: string }
  | { readonly kind: "strong"; readonly children: readonly Inline[] }
  | { readonly kind: "em"; readonly children: readonly Inline[] }
  | { readonly kind: "link"; readonly target: string; readonly children: readonly Inline[] };

export interface ListItem { readonly inlines: readonly Inline[]; readonly sub: ListBlock | null }
export interface ListBlock { readonly kind: "list"; readonly ordered: boolean; readonly items: readonly ListItem[] }

export type Block =
  | { readonly kind: "heading"; readonly level: 1 | 2 | 3 | 4; readonly id: string; readonly inlines: readonly Inline[]; readonly text: string }
  | { readonly kind: "para"; readonly inlines: readonly Inline[] }
  | ListBlock
  | { readonly kind: "table"; readonly head: readonly (readonly Inline[])[]; readonly rows: readonly (readonly (readonly Inline[])[])[] }
  | { readonly kind: "code"; readonly text: string };

/** The anchor of a heading as GitHub makes it, so links written for GitHub work in the app too. */
export function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s/g, "-");
}

/** Plain text of inlines, for anchors and labels. */
export function plain(inlines: readonly Inline[]): string {
  return inlines.map((i) => (i.kind === "text" || i.kind === "code" ? i.text : plain(i.children))).join("");
}

/** Inline markup of one line or paragraph. Unclosed markers stay text. */
export function inline(source: string): Inline[] {
  const out: Inline[] = [];
  let text = "";
  const flush = (): void => {
    if (text !== "") out.push({ kind: "text", text });
    text = "";
  };
  let i = 0;
  while (i < source.length) {
    const c = source[i]!;
    if (c === "`") {
      const end = source.indexOf("`", i + 1);
      if (end > i) {
        flush();
        out.push({ kind: "code", text: source.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (c === "*" && source[i + 1] === "*") {
      const end = source.indexOf("**", i + 2);
      if (end > i + 2) {
        flush();
        out.push({ kind: "strong", children: inline(source.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }
    if (c === "*" && source[i + 1] !== " " && source[i + 1] !== "*") {
      const end = source.indexOf("*", i + 1);
      if (end > i + 1 && source[end - 1] !== " ") {
        flush();
        out.push({ kind: "em", children: inline(source.slice(i + 1, end)) });
        i = end + 1;
        continue;
      }
    }
    if (c === "[") {
      const close = source.indexOf("](", i + 1);
      const end = close > i ? source.indexOf(")", close + 2) : -1;
      if (close > i && end > close) {
        flush();
        out.push({ kind: "link", target: source.slice(close + 2, end).trim(), children: inline(source.slice(i + 1, close)) });
        i = end + 1;
        continue;
      }
    }
    text += c;
    i += 1;
  }
  flush();
  return out;
}

const HEADING = /^(#{1,4})\s+(.*)$/;
const BULLET = /^(\s*)-\s+(.*)$/;
const NUMBER = /^(\s*)\d+\.\s+(.*)$/;
const FENCE = /^\s*```/;

function cells(line: string): string[] {
  let row = line.trim();
  if (row.startsWith("|")) row = row.slice(1);
  if (row.endsWith("|")) row = row.slice(0, -1);
  return row.split("|").map((c) => c.trim());
}

const isRule = (line: string): boolean => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(line);
const listLine = (line: string): RegExpExecArray | null => BULLET.exec(line) ?? NUMBER.exec(line);

/** The blocks of a document. Headings get unique anchors; a repeated title gets "-1", "-2" as on GitHub. */
export function parse(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  const seen = new Map<string, number>();
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (line.trim() === "") { i += 1; continue; }

    if (FENCE.test(line)) {
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !FENCE.test(lines[i]!)) { body.push(lines[i]!); i += 1; }
      i += 1;
      blocks.push({ kind: "code", text: body.join("\n") });
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      const inlines = inline(heading[2]!.trim());
      const text = plain(inlines);
      const base = slug(text);
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      blocks.push({ kind: "heading", level: heading[1]!.length as 1 | 2 | 3 | 4, id: n === 0 ? base : `${base}-${n}`, inlines, text });
      i += 1;
      continue;
    }

    if (line.trim().startsWith("|") && i + 1 < lines.length && isRule(lines[i + 1]!)) {
      const head = cells(line).map(inline);
      const rows: Inline[][][] = [];
      i += 2;
      while (i < lines.length && lines[i]!.trim().startsWith("|")) { rows.push(cells(lines[i]!).map(inline)); i += 1; }
      blocks.push({ kind: "table", head, rows });
      continue;
    }

    if (listLine(line)) {
      const [list, next] = readList(lines, i);
      blocks.push(list);
      i = next;
      continue;
    }

    const para: string[] = [];
    while (i < lines.length) {
      const l = lines[i]!;
      if (l.trim() === "" || HEADING.test(l) || FENCE.test(l) || listLine(l) || (l.trim().startsWith("|") && i + 1 < lines.length && isRule(lines[i + 1]!))) break;
      para.push(l.trim());
      i += 1;
    }
    blocks.push({ kind: "para", inlines: inline(para.join(" ")) });
  }
  return blocks;
}

/** A list starting at `start`; returns it and the index of the first line after it. */
function readList(lines: readonly string[], start: number): [ListBlock, number] {
  const first = listLine(lines[start]!)!;
  const indent = first[1]!.length;
  const ordered = NUMBER.test(lines[start]!) && !BULLET.test(lines[start]!);
  const sameKind = (line: string): boolean => (ordered ? NUMBER.test(line) && !BULLET.test(line) : BULLET.test(line));
  const items: { text: string[]; sub: ListBlock | null }[] = [];
  let i = start;
  while (i < lines.length) {
    const line = lines[i]!;
    if (line.trim() === "") {
      // A blank line ends the list unless the list goes on right after it.
      const next = lines[i + 1];
      if (next !== undefined && listLine(next) && (listLine(next)![1]!.length > indent || sameKind(next))) { i += 1; continue; }
      break;
    }
    const m = listLine(line);
    if (m && m[1]!.length === indent && sameKind(line)) {
      items.push({ text: [m[2]!.trim()], sub: null });
      i += 1;
      continue;
    }
    if (m && m[1]!.length > indent && items.length > 0) {
      const [sub, next] = readList(lines, i);
      items[items.length - 1]!.sub = sub;
      i = next;
      continue;
    }
    if (m) break;
    // A continuation line of the current item, indented under it.
    if (items.length > 0 && /^\s+/.test(line) && !HEADING.test(line.trim())) {
      items[items.length - 1]!.text.push(line.trim());
      i += 1;
      continue;
    }
    break;
  }
  return [{ kind: "list", ordered, items: items.map((it) => ({ inlines: inline(it.text.join(" ")), sub: it.sub })) }, i];
}

/** Where a link leads, seen from inside the app. */
export type LinkTarget =
  | { readonly kind: "anchor"; readonly id: string }
  | { readonly kind: "outside"; readonly url: string }
  | { readonly kind: "document"; readonly path: string };

/**
 * An anchor scrolls inside the handbook. A web address and a link to another document of the
 * repository are not followed from inside the app (decision 16: the app follows no links);
 * the component shows them as text with the target beside.
 */
export function linkTarget(target: string): LinkTarget {
  if (target.startsWith("#")) return { kind: "anchor", id: target.slice(1) };
  if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return { kind: "outside", url: target };
  return { kind: "document", path: target };
}

/** The table of contents: headings of level 2 and 3. */
export function contents(blocks: readonly Block[]): { readonly id: string; readonly text: string; readonly level: 2 | 3 }[] {
  const out: { id: string; text: string; level: 2 | 3 }[] = [];
  for (const b of blocks) if (b.kind === "heading" && (b.level === 2 || b.level === 3)) out.push({ id: b.id, text: b.text, level: b.level });
  return out;
}
