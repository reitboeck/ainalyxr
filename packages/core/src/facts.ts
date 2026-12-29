import type { Effect, EffectKind, Relation, SecretHit } from "./types.js";

/**
 * Facts read without AI, on the plain-text level of language access: imports by regular
 * expression, effects on the outside by a fixed, visible name list. A hit is a place to
 * look at, not a finding. No hit does not mean no effect, and a text search misses detours.
 */

export function linesOf(text: string): string[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  return lines;
}

function normalize(parts: readonly string[]): string {
  const out: string[] = [];
  for (const part of parts) {
    if (part === "..") out.pop();
    else if (part !== "." && part !== "") out.push(part);
  }
  return out.join("/");
}

const pyFrom = /^\s*from\s+(\.*)([\w.]*)\s+import\s+(.+)$/;
const pyImport = /^\s*import\s+(.+)$/;

function pythonTargets(file: string, line: string, known: ReadonlySet<string>): string[] {
  const here = file.split("/").slice(0, -1);
  const resolve = (parts: string[], level: number): string | null => {
    if (parts.length === 0) return null;
    // Tried from the importing file's package, from the root, and from the file's own
    // folder, because scripts are started from there.
    const bases = level > 0 ? [here.slice(0, here.length - (level - 1))] : [[], here];
    for (const base of bases) {
      for (const candidate of [normalize([...base, ...parts]) + ".py", normalize([...base, ...parts, "__init__"]) + ".py"]) {
        if (known.has(candidate) && candidate !== file) return candidate;
      }
    }
    return null;
  };
  const found: string[] = [];
  const from = pyFrom.exec(line);
  if (from) {
    const level = (from[1] ?? "").length;
    const module = (from[2] ?? "").split(".").filter(Boolean);
    const names = (from[3] ?? "").replace(/[()]/g, "").split(",").map((n) => n.trim().split(/\s+as\s+/)[0] ?? "").filter(Boolean);
    for (const name of names.length > 0 ? names : [""]) {
      const target = (name ? resolve([...module, name], level) : null) ?? resolve(module, level);
      if (target) found.push(target);
    }
    return [...new Set(found)];
  }
  const plain = pyImport.exec(line);
  if (plain) {
    for (const item of (plain[1] ?? "").split(",")) {
      const target = resolve((item.trim().split(/\s+as\s+/)[0] ?? "").split(".").filter(Boolean), 0);
      if (target) found.push(target);
    }
  }
  return [...new Set(found)];
}

const jsImport = /\b(?:from|import|require\s*\()\s*["']([^"']+)["']/g;

function scriptTargets(file: string, line: string, known: ReadonlySet<string>, unresolved: () => void): string[] {
  const here = file.split("/").slice(0, -1);
  const found: string[] = [];
  for (const match of line.matchAll(jsImport)) {
    const spec = match[1] ?? "";
    if (spec.startsWith("node:")) continue;
    // A bare specifier might be a package or a local alias. Do not guess which.
    if (!spec.startsWith(".")) { unresolved(); continue; }
    // ESM sources import "./x.js" and mean the file x.ts.
    const base = normalize([...here, ...spec.replace(/\.js$/, "").split("/")]);
    const hit = [".ts", ".tsx", ".js", ".mjs", "/index.ts", "/index.js", ""].map((s) => base + s).find((c) => known.has(c) && c !== file);
    if (hit) found.push(hit);
    else unresolved();
  }
  return found;
}

const javaImport = /^\s*import\s+(?:static\s+)?([\w.]+?)(?:\.\*)?\s*;/;

/** `import a.b.C;` names a file that ends in a/b/C.java, wherever its source root lies. */
function javaTargets(file: string, line: string, bySuffix: ReadonlyMap<string, string>): string[] {
  const match = javaImport.exec(line);
  if (!match) return [];
  const parts = (match[1] ?? "").split(".");
  // A static import names a member; try the name itself and the class one level up.
  for (const candidate of [parts, parts.slice(0, -1)]) {
    const target = bySuffix.get(candidate.join("/") + ".java");
    if (target && target !== file) return [target];
  }
  return [];
}

const suffixCache = new WeakMap<ReadonlySet<string>, Map<string, string>>();

function javaSuffixes(known: ReadonlySet<string>): Map<string, string> {
  let map = suffixCache.get(known);
  if (!map) {
    map = new Map();
    for (const path of known) {
      if (!path.endsWith(".java")) continue;
      const parts = path.split("/");
      for (let i = parts.length - 1; i >= 0; i--) {
        const suffix = parts.slice(i).join("/");
        if (!map.has(suffix)) map.set(suffix, path);
      }
    }
    suffixCache.set(known, map);
  }
  return map;
}

/** Languages `relationsOf` reads imports of. For any other, no relation means nothing. */
export function readsImports(language: string | null): boolean {
  return language === "python" || language === "java" || language === "typescript" || language === "javascript";
}

export function relationsOf(file: string, language: string | null, text: string, known: ReadonlySet<string>, onUnresolved?: (line: number) => void): Relation[] {
  const relations: Relation[] = [];
  linesOf(text).forEach((line, index) => {
    const targets = language === "python" ? pythonTargets(file, line, known)
      : language === "java" ? javaTargets(file, line, javaSuffixes(known))
      : language === "typescript" || language === "javascript" ? scriptTargets(file, line, known, () => onUnresolved?.(index + 1)) : [];
    for (const to of targets) relations.push({ from: file, to, line: index + 1 });
  });
  return relations;
}

const effectPatterns: readonly (readonly [EffectKind, RegExp])[] = [
  ["Netz", /\b(?:socket|urllib|http\.client|requests|httpx|ssl|ftplib|smtplib)\.|\bfetch\(|WebSocket|["'](?:net|http|https)["']/],
  ["Programme", /\bsubprocess\.|\bos\.(?:system|startfile|popen|exec[a-z]*|spawn[a-z]*)\(|child_process|\bspawn\(|\bexecFile\(/],
  ["Dateien", /(?<![\w.])open\(|\.(?:read_text|write_text|read_bytes|write_bytes|unlink|mkdir|rmdir)\(|\b(?:shutil|tempfile|zipfile)\.|\bos\.(?:remove|unlink|rename|replace|makedirs|listdir|scandir)\(|\bfs\.|readFile|writeFile/],
  ["Umgebung", /\bos\.(?:environ|getenv|getcwd|chdir)\b|process\.env|process\.platform|\bhomedir\(/],
  ["Anzeige", /(?<![\w.])(?:print|input)\(|\bsys\.(?:stdout|stderr|stdin)\.|\b(?:msvcrt|termios|tty|tkinter|curses)\.|console\.(?:log|error)\(/],
  ["System", /\bctypes\.|\b(?:signal|resource)\.|\bthreading\.Thread\(/],
];

/**
 * Names of libraries that tell which protocol a line speaks. The list is short and visible on
 * purpose: a name here is a hint at the protocol, not proof of a connection, and a library
 * that is not listed is not compared. An empty list of protocols means: the name shows a
 * network access, but not what it speaks.
 */
const HTTP = ["HTTP", "HTTPS"] as const;
const linkNames: readonly (readonly [RegExp, readonly string[]])[] = [
  [/\b(?:requests|httpx|aiohttp|urllib3?|http\.client)\./, HTTP],
  [/\bfetch\(|\baxios\b|\b(?:HttpClient|HttpURLConnection|OkHttpClient|RestTemplate|WebClient)\b/, HTTP],
  [/\b(?:paramiko|asyncssh|pysftp)\./, ["SSH", "SFTP"]],
  [/\b(?:psycopg2?|asyncpg|pg8000)\./, ["PostgreSQL"]],
  [/\b(?:pymysql|MySQLdb)\.|\bmysql\.connector\b/, ["MySQL"]],
  [/\bsmtplib\./, ["SMTP"]],
  [/\bftplib\./, ["FTP"]],
  [/\bldap3\./, ["LDAP", "LDAPS"]],
  [/\bpymongo\.|\bMongoClient\(/, ["MongoDB"]],
  [/\bredis\.(?:Redis|StrictRedis|from_url)\(/, ["Redis"]],
  [/\bpika\./, ["AMQP"]],
  [/\bWebSocket\b/, ["WebSocket"]],
];

/** What the scheme of an address written out in the code says about the protocol. */
const schemes: Readonly<Record<string, string>> = {
  http: "HTTP", https: "HTTPS", ws: "WebSocket", wss: "WebSocket", ftp: "FTP", sftp: "SFTP", ssh: "SSH", postgres: "PostgreSQL", postgresql: "PostgreSQL",
  mysql: "MySQL", redis: "Redis", rediss: "Redis", mongodb: "MongoDB", amqp: "AMQP", amqps: "AMQP", ldap: "LDAP", ldaps: "LDAPS", smtp: "SMTP",
};
const address = /\b([a-z][a-z0-9+]{1,14}):\/\/([A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?)(?::(\d{1,5}))?(?![A-Za-z0-9.{$%-])/;

/** The protocols every library name on the list stands for; shown to whoever describes an environment. */
export const KNOWN_PROTOCOLS: readonly string[] = [...new Set([...linkNames.flatMap(([, protocols]) => protocols), ...Object.values(schemes)])].sort();

/**
 * A network access with what the line says about it. `protocols` come from the name of the
 * library, or from the scheme where an address is written out; `target` is set only where
 * the address stands literally in this very line. An address from configuration, a variable
 * or the environment is not read, and is reported as not read.
 */
export interface Link {
  readonly file: string;
  readonly line: number;
  readonly protocols: readonly string[];
  readonly target: string | null;
  readonly port: number | null;
}

const isComment = (line: string) => /^\s*(?:#|\/\/)/.test(line);
const netPattern = (): RegExp => effectPatterns.find(([kind]) => kind === "Netz")![1];
const isLink = (line: string) => netPattern().test(line) || linkNames.some(([pattern]) => pattern.test(line));

/** One link for every line `effectsOf` calls "Netz": the two never disagree about what goes into the net. */
export function linksOf(file: string, text: string): Link[] {
  const links: Link[] = [];
  linesOf(text).forEach((line, index) => {
    if (isComment(line) || !isLink(line)) return;
    const named = linkNames.find(([pattern]) => pattern.test(line))?.[1] ?? [];
    const at = address.exec(line);
    const scheme = at ? schemes[(at[1] ?? "").toLowerCase()] : undefined;
    const port = at?.[3] ? Number(at[3]) : null;
    links.push({
      file, line: index + 1, protocols: scheme ? [scheme] : named,
      target: at && scheme ? (at[2] ?? "").toLowerCase() : null, port: at && scheme && port !== null && port >= 1 && port <= 65535 ? port : null,
    });
  });
  return links;
}

export function effectsOf(file: string, text: string): Effect[] {
  const effects: Effect[] = [];
  linesOf(text).forEach((line, index) => {
    if (isComment(line)) return;
    for (const [kind, pattern] of effectPatterns) {
      // "Netz" also takes the libraries whose protocol ainalyxr knows, so that the comparison
      // with a target environment and the classification count the same lines.
      if (kind === "Netz" ? isLink(line) : pattern.test(line)) effects.push({ file, line: index + 1, kind });
    }
  });
  return effects;
}

const secretPatterns: Readonly<Record<string, RegExp>> = {
  "private key block": /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  "sk- key": /\bsk-[A-Za-z0-9_-]{20,}/,
  "GitHub token": /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{20,}/,
  "AWS access key": /\bAKIA[0-9A-Z]{16}\b/,
  "Slack token": /\bxox[baprs]-[A-Za-z0-9-]{10,}/,
  "JWT": /\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\./,
  "assigned secret": /\b(?:password|passwort|kennwort|secret|api[_-]?key|access[_-]?token|auth[_-]?token)\b\s*[:=]\s*["'][^"'\s]{8,}["']/i,
};

/** The texts in a model's answer, one after another, for `secretsIn`: in JSON, escaped quotes would hide a hit. */
export function textsOf(answer: unknown): string {
  if (typeof answer === "string") return answer;
  if (typeof answer !== "object" || answer === null) return "";
  return Object.entries(answer).map(([key, value]) => `${key}: ${textsOf(value)}`).join("\n");
}

/** Runs over exactly the text that would be sent. A hit stops the call until the user releases these very hits. */
export function secretsIn(file: string, text: string): SecretHit[] {
  const hits: SecretHit[] = [];
  linesOf(text).forEach((line, index) => {
    for (const [pattern, expression] of Object.entries(secretPatterns)) {
      if (expression.test(line)) hits.push({ file, line: index + 1, pattern });
    }
  });
  return hits;
}
