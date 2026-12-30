// Check the formats used in the public documentation, also in a source ZIP without Git.
import { readFileSync, readdirSync } from "node:fs";
import { posix, join } from "node:path";
import { strict as assert } from "node:assert";

const root = join(import.meta.dirname, "..");
const read = (file: string) => readFileSync(join(root, file), "utf8").replaceAll("\r\n", "\n");

function inventory(folder = "", files = new Set<string>()): Set<string> {
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    const name = folder + entry.name;
    if ([".git", "node_modules", ".angular", "dist", "intern", ".claude"].includes(entry.name) ||
        ["build", "handson"].includes(name) || entry.isSymbolicLink()) continue;
    files.add(name);
    if (entry.isDirectory()) inventory(name + "/", files);
  }
  return files;
}

// Ignore code samples, keeping heading text inside inline code for GitHub-style fragments.
export function references(markdown: string) {
  const anchors = new Set<string>();
  const links: string[] = [];
  const mailLabels: string[] = [];
  let fence = "";
  for (const line of markdown.split("\n")) {
    if (fence) {
      if (line.trim().startsWith(fence) && !line.trim().slice(fence.length).replaceAll(fence[0]!, "")) fence = "";
      continue;
    }
    const start = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (start) { fence = start[1]!; continue; }
    const heading = /^#{1,6}\s+(.+)/.exec(line);
    if (heading) {
      const slug = heading[1]!.trim().replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .toLowerCase().replace(/[^\p{L}\p{M}\p{N} _-]/gu, "").replaceAll(" ", "-");
      let id = slug;
      for (let i = 1; anchors.has(id); i++) id = slug + "-" + i;
      anchors.add(id);
    }
    const text = line.replace(/`[^`]*`/g, "");
    for (const m of text.matchAll(/(?<!!)\[([^\]]*)\]\(mailto:/gi)) mailLabels.push(m[1]!);
    for (const m of text.matchAll(/\]\(<?([^\s)>]+)>?(?:\s+"[^"]*")?\)|^ {0,3}\[[^\]]+\]:\s*<?([^\s>]+)/g)) {
      links.push(m[1] ?? m[2]!);
    }
    for (const m of text.matchAll(/\b(srcset|src|href)\s*=\s*["']([^"']+)["']/gi)) {
      for (const value of m[2]!.split(",")) links.push(value.trim().split(/\s/)[0]!);
    }
  }
  return { links, anchors, mailLabels };
}

// Each reporting policy has one explicit mailbox, shared by both languages.
export function checkMailbox(file: string, page: ReturnType<typeof references>) {
  const match = /^(SECURITY|SUPPORT|CODE_OF_CONDUCT)(?:\.de)?\.md$/.exec(file);
  if (!match) return;
  const address = (match[1] === "SECURITY" ? "security" : "feedback") + "@ainalyxr.reitboeck.at";
  assert.deepEqual(page.mailLabels, [address], file + ": check displayed mailbox");
  assert.deepEqual(page.links.filter(link => /^mailto:/i.test(link)), ["mailto:" + address],
    file + ": check mailbox destination");
}

export function target(from: string, href: string, files: Set<string>) {
  const [path, fragment] = href.split("#");
  const file = path ? posix.normalize(posix.join(posix.dirname(from), decodeURIComponent(path))).replace(/\/$/, "") : from;
  assert(!path?.startsWith("/") && files.has(file), from + ": unknown local target " + href);
  return { file, anchor: decodeURIComponent(fragment ?? "") };
}

export function excerpt(src: string, key: string, anchor: string) {
  const range = /^L(\d+)(?:-L(\d+))?$/.exec(anchor);
  assert(range, key + ": invalid line reference");
  const start = Number(range[1]), end = Number(range[2] ?? start);
  const lines = src.trimEnd().split("\n");
  assert(start > 0 && end >= start && end <= lines.length, key + ": invalid line range");
  return lines.slice(start - 1, end).join("\n");
}

// These excerpts are cited in the essays. Check meaning-bearing text, not just line counts.
// When a link moves, inspect the prose in both languages before changing the reference.
const citations: Record<string, string[]> = {
  "apps/desktop/test/acceptance.ts#L333-L337": ["writeFileSync(readme, ", "pom.xml"],
  "apps/ui/src/app/app.component.ts#L1688-L1706": ["askTriage()", "s.triage.excerpts.map"],
  "apps/service/src/project-triage.ts#L81-L115": ["guidance.push", "excerpts.push", "cut: excerpt !== text"],
  "packages/core/src/triage.ts#L65-L77": ["input.guidance.map"],
  "apps/service/src/project-summary.ts#L122": ["excerpts: material.excerpts"],
  "apps/service/src/project.ts#L256-L268": ["startTriage(", "token !== material.token"],
  "apps/desktop/test/acceptance.ts#L413-L429": ["README.md · complete", "pom.xml"],
  "apps/service/test/context.test.ts#L313-L325": ["previews exactly", "repeat(12000)"],
  "apps/service/src/project-guidance.ts#L24-L34": ["function capped", "Buffer.byteLength"],
  "apps/service/test/context.test.ts#L347-L352": ["binds dispatch and plan application"],
  "apps/service/test/support.test.ts#L502-L515": ["stops a triage with a listed build excerpt"],
  "apps/service/src/project-summary.ts#L68-L71": ["cut: g.text !== texts.get(g.entry.path)"],
  "apps/service/test/context.test.ts#L306-L311": ["reports a guidance cut", "repeat(59999)"],
  "apps/ui/src/app/next.ts#L224-L229": ["v.points.filter", "v.rule.blocking.filter"],
  "apps/ui/test/next.test.ts#L259-L278": ["counts mandatory points separately"],
  "apps/service/src/project-comments.ts#L44-L63": ["explainContext({ ...near, claims })"],
  "apps/service/test/context.test.ts#L61-L78": ["uses the claims sent for that file"],
  "apps/service/test/context.test.ts#L141-L162": ["stops every queued part"],
  "apps/service/src/project-overview-calls.ts#L83-L100": ["this.dispatch.parts", "confirmDispatch"],
  "packages/core/src/challenge.ts#L24-L37": ['result === "widerspruch"', 'p.status === "ok"'],
  "apps/service/test/review.test.ts#L489-L509": ["binds a single countercheck"],
  "packages/core/src/test-evidence.ts#L128-L144": ["matched !== true"],
  "apps/service/test/support.test.ts#L442-L453": ["matched: false", "rejects"],
  "packages/core/src/cycles.ts#L226-L240": ['action.kind === "check"', "row.canCheck"],
  "apps/service/test/review.test.ts#L678-L696": ["does not promote a manual negative result"],
};

export function checkCitation(snippet: string, key: string) {
  assert(citations[key]?.every(text => snippet.includes(text)), "Please review citation " + key);
}

export function workshop(readme: string, material: string) {
  const code = /```java\n([\s\S]+?)\n```/.exec(readme)?.[1];
  const desk = material.split("### `src/desk/Desk.java` · W17\n")[1]?.split("```text\n")[1]?.split("\n```")[0];
  assert(code && desk, "Missing W17 source or README excerpt");
  const lines = desk.split("\n").slice(8, 11).map((s, i) => {
    assert(s.startsWith((i + 9) + " "), "W17 line numbers changed");
    return s.replace(/^\d+ /, "").trim();
  });
  assert.equal(code, lines.join("\n"), "README differs from Desk.close in W17");
  return desk;
}

export function checkDocs() {
  const files = inventory();
  const docs = new Map<string, ReturnType<typeof references>>();
  for (const file of files) if (file.endsWith(".md")) docs.set(file, references(read(file)));
  const cited = new Map<string, string[]>();
  let count = 0;
  for (const [file, page] of docs) {
    checkMailbox(file, page);
    const code: string[] = [];
    for (const href of page.links) {
      if (/^(https?:|mailto:)/i.test(href)) continue;
      const { file: to, anchor } = target(file, href, files);
      count++;
      if (!anchor) continue;
      if (to.endsWith(".ts")) {
        const key = to + "#" + anchor;
        const snippet = excerpt(read(to), key, anchor);
        checkCitation(snippet, key);
        code.push(key);
      } else {
        assert(docs.get(to)?.anchors.has(anchor), file + ": missing anchor " + href);
      }
    }
    cited.set(file, code.sort());
  }
  assert.deepEqual([...new Set([...cited.values()].flat())].sort(), Object.keys(citations).sort(), "Citation inventory changed");
  const switchLink = (name: string, label: "English" | "Deutsch") => {
    const link = label === "English" ? /\[English\]\(([^)]+)\)/ : /\[Deutsch\]\(([^)]+)\)/;
    const href = link.exec(read(name))?.[1];
    assert(href && docs.get(name)?.links.includes(href), name + ": missing switch to " + label);
    return target(name, href, files).file;
  };
  for (const file of docs.keys()) {
    const language = /^docs\/(de|en)\//.exec(file)?.[1];
    if (!language) continue;
    const german = language === "de";
    const pair = switchLink(file, german ? "English" : "Deutsch");
    assert(pair.startsWith(german ? "docs/en/" : "docs/de/") && docs.has(pair) &&
      switchLink(pair, german ? "Deutsch" : "English") === file, file + ": missing reciprocal language link");
    assert.deepEqual(cited.get(file), cited.get(pair), file + ": different code references");
  }
  for (const name of ["README", "CHANGELOG", "ROADMAP", "CODE_OF_CONDUCT", "CONTRIBUTING", "SUPPORT", "SECURITY"]) {
    for (const [a, b] of [[".md", ".de.md"], [".de.md", ".md"]] as const) {
      assert(docs.get(name + a)?.links.includes(name + b), name + a + ": missing language link");
    }
  }
  const numbers = (file: string) => [...read(file).matchAll(/^## (\d+)\./gm)].map(m => Number(m[1]));
  const de = numbers("docs/de/technik/entscheidungen.md");
  assert.deepEqual(de, numbers("docs/en/engineering/decisions.md"), "Different decision numbers");
  assert(de.length && de.every((n, i) => n === i + 1), "Missing or duplicate decision");
  const version = JSON.parse(read("package.json")).version;
  for (const name of ["README.md", "README.de.md", "CHANGELOG.md", "CHANGELOG.de.md"]) {
    assert(read(name).includes(version), name + ": missing project version");
  }
  assert.equal(workshop(read("README.md"), read("docs/en/engineering/werkstatt/material.md")),
    workshop(read("README.de.md"), read("docs/de/technik/werkstatt/material.md")));
  console.log(docs.size, "Markdown files,", count, "local references,", Object.keys(citations).length, "distinct source citations,", de.length, "paired decisions");
}

if (import.meta.main) checkDocs();
