import { readNotes, type EarlierProject, type OriginInspection, type OriginPage } from "@ainalyxr/core";
import { createHash } from "node:crypto";
import { constants, type Stats } from "node:fs";
import { lstat, mkdir, mkdtemp, open, readFile, readdir, rename, rm, stat } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
import { readProjectSettings } from "./project-settings.js";
import { publish, withProjectLock } from "./project-storage.js";
import { pendingCalls, readJournal } from "./review-store.js";
import { S } from "./texts/index.js";

const linux = process.platform === "linux";
const digest = (key: string) => createHash("sha256").update(key).digest("hex").slice(0, 16);
const earlierId = (root: string) => digest(root.toLowerCase());
export const projectId = (root: string) => linux ? digest("linux\0" + root) : earlierId(root);
const validId = (id: string) => /^[0-9a-f]{16}$/.test(id);
const refused = () => new Error(S().store.uncertainPath);
const changed = () => new Error(S().store.originChanged);
const plain = (data: string, id: string) => join(data, "projects", id);
const verified = (data: string, id: string) => join(data, "projects", "verified", id);
const info = (path: string) => lstat(path).catch((e: NodeJS.ErrnoException) => {
  if (e.code !== "ENOENT") throw e;
  return null;
});

async function directory(path: string) {
  const entry = await info(path);
  if (entry && !entry.isDirectory()) throw refused();
  return entry;
}

async function object(path: string) {
  const entry = await info(path);
  if (!entry) return null;
  if (!entry.isFile() || entry.nlink !== 1) throw refused();
  const value = JSON.parse(await readFile(path, "utf8"));
  if (!value || typeof value !== "object" || Array.isArray(value)) throw refused();
  return value as Record<string, unknown>;
}

async function records(dir: string) {
  const paths = new Set<string>();
  let invalid = false;
  for (const name of ["opened.json", "project.json", ".origin"]) {
    try {
      const row = await object(join(dir, name));
      if (!row) continue;
      const root = row["root"];
      if (typeof root !== "string" || root.includes("\0") || !isAbsolute(root) || resolve(root) !== root) invalid = true;
      else paths.add(root);
    } catch { invalid = true; }
  }
  return { paths: [...paths], root: !invalid && paths.size === 1 ? [...paths][0]! : null };
}

// Catch incomplete or damaged proof even when an edited field still looks valid.
function receipt(path: string, root: string, entry: Stats, token: string) {
  const values = { id: basename(path), root, folder: resolve(path), inode: entry.ino, device: entry.dev, token };
  return { ...values, checksum: createHash("sha256").update(JSON.stringify(values)).digest("hex") };
}

// A move keeps the journal's original identifier. A stale sidecar alone can never activate a folder.
async function accepted(data: string, id: string): Promise<string | null | false> {
  const path = verified(data, id);
  if (!await directory(dirname(path))) return null;
  const entry = await directory(path);
  if (!entry) return null;
  const proof = await object(path + ".json").catch(() => null);
  const { root } = await records(path);
  if (!root || earlierId(root) !== id || typeof proof?.["token"] !== "string") return false;
  const expected = receipt(path, root, entry, proof["token"]);
  return Object.entries(expected).every(([key, value]) => proof[key] === value) ? root : false;
}

// Another window may delete and later confirm a different review under the same ID.
export async function assignment(dir: string) {
  if (!linux || basename(dirname(dir)) !== "verified") return null;
  const proof = await object(dir + ".json");
  if (typeof proof?.["token"] !== "string") throw refused();
  return proof["token"];
}

async function exact(dir: string) {
  const { root } = await records(dir);
  return root && projectId(root) === basename(dir) ? root : null;
}

/** Every normal access by ID, including those that bypass opening a session. */
export async function activeFolder(data: string, id: string) {
  if (!validId(id)) throw new Error(S().store.unknownProject);
  const dir = plain(data, id);
  if (!linux) return dir;
  if (await accepted(data, id)) return verified(data, id);
  if (!await directory(dir) || !await exact(dir)) throw refused();
  return dir;
}

export async function projectDirectory(data: string, root: string) {
  const fresh = plain(data, projectId(root));
  if (!linux) return fresh;
  const id = earlierId(root);
  const ready = await accepted(data, id);
  if (ready === root) {
    if (await info(fresh)) throw refused();
    return verified(data, id);
  }
  const exists = await directory(fresh);
  if ((ready === false || await info(plain(data, id))) && (!exists || await exact(fresh) !== root)) throw refused();
  return fresh;
}

/** A session can save a checkpoint before the first settings change or visit. */
export async function identifyFresh(dir: string, root: string) {
  if (!linux || basename(dir) !== projectId(root)) return;
  const file = join(dir, ".origin");
  if (!await info(file)) await publish(file, JSON.stringify({ root }));
}

async function earlier(data: string, id: string, requested: string | null, detached = false): Promise<EarlierProject | null> {
  const ready = await accepted(data, id);
  if (detached && ready !== false) return null;
  const dir = detached ? verified(data, id) : plain(data, id);
  if (!await directory(dir)) return null;
  const { paths, root } = await records(dir);
  if (root && projectId(root) === id) return null;
  const candidate = root && earlierId(root) === id ? root : null;
  const target = requested ?? candidate;
  const fresh = target && plain(data, projectId(target));
  const occupied = !!fresh && !!await directory(fresh);
  const separate = !!target && (ready === target || (!!fresh && occupied && await exact(fresh) === target));
  return { id, detached, root: candidate, requested: target, recorded: paths, separate,
    canConfirm: !!target && candidate === target && !occupied && ready === null };
}

export async function checkOrigin(data: string, path: string): Promise<EarlierProject | null> {
  if (!linux) return null;
  const root = resolve(path);
  const item = await earlier(data, earlierId(root), root) ?? await earlier(data, earlierId(root), root, true);
  if (!item || await accepted(data, item.id) === root || (item.separate && await exact(plain(data, projectId(root))) === root)) return null;
  return item;
}

export async function origins(data: string) {
  const projects = join(data, "projects");
  const names = async (dir: string) => await directory(dir) ? (await readdir(dir)).filter(validId) : [];
  const active = new Set<string>(), pending: EarlierProject[] = [];
  if (linux) for (const id of await names(join(projects, "verified"))) {
    const item = await earlier(data, id, null, true);
    if (item) pending.push(item);
    else active.add(id);
  }
  for (const id of await names(projects)) {
    const item = linux ? await earlier(data, id, null) : null;
    if (item) pending.push(item);
    else active.add(id);
  }
  return { active: [...active], pending };
}

// Stream the entire inventory, including orphaned history objects and ZIP-only material.
// Never trust a client-supplied filename. File selection uses an index into this inventory.
const stamp = (f: Stats) => JSON.stringify([f.dev, f.ino, f.size, f.mtimeMs, f.ctimeMs, f.nlink, f.mode]);
const readFlags = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;
const binding = (dir: string, item: EarlierProject, entry: Stats) => JSON.stringify([resolve(dir), entry.dev, entry.ino, item]);

async function snapshot(dir: string, item: EarlierProject) {
  const files: OriginInspection["files"] = [];
  const hash = createHash("sha256");
  const entry = await directory(dir);
  if (!entry) throw changed();
  const key = binding(dir, item, entry);
  hash.update(key);
  const stamps: string[] = [];
  let complete = true;
  async function walk(parent: string) {
    const names = await readdir(join(dir, parent)).catch(() => { complete = false; return []; });
    for (const name of names.sort()) {
      const path = join(parent, name), abs = join(dir, path);
      const file = await lstat(abs);
      hash.update(JSON.stringify([path, stamp(file)]));
      if (file.isDirectory()) { await walk(path); continue; }
      const row = { name: path, bytes: file.size, readable: false };
      files.push(row);
      stamps.push(stamp(file));
      if (!file.isFile() || file.nlink !== 1) { complete = false; continue; }
      try {
        const handle = await open(abs, readFlags);
        try {
          const opened = await handle.stat();
          if (!opened.isFile() || stamp(opened) !== stamp(file)) throw changed();
          const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
          const content = createHash("sha256");
          let bytes = 0;
          for await (const chunk of handle.createReadStream({ autoClose: false })) {
            const block = chunk as Buffer;
            content.update(block);
            bytes += block.length;
            if (block.includes(0)) throw changed();
            decoder.decode(block, { stream: true });
          }
          decoder.decode();
          if (bytes !== file.size || stamp(await handle.stat()) !== stamp(file)) throw changed();
          hash.update(content.digest());
          row.readable = true;
        } finally { await handle.close(); }
      } catch { complete = false; }
    }
  }
  await walk("");
  if (complete && item.root) {
    try {
      await readProjectSettings(dir, item.root);
      readNotes(await object(join(dir, "notes.json")));
      await readJournal(dir);
      if ((await pendingCalls(dir, false)).length) complete = false;
    } catch { complete = false; }
  }
  const inspection: OriginInspection = { ...item, files, complete, canConfirm: item.canConfirm && complete, token: hash.digest("hex") };
  return { inspection, key, stamps };
}

// Keep only filenames and metadata while paging. Rehash every file again on confirmation.
export class OriginPages {
  private readonly cache = new Map<string, Awaited<ReturnType<typeof snapshot>>>();

  remember(view: Awaited<ReturnType<typeof snapshot>>) {
    this.cache.set(view.inspection.token, view);
    if (this.cache.size > 8) this.cache.delete(this.cache.keys().next().value!);
    return view.inspection;
  }

  async read(dir: string, item: EarlierProject, token: string, index: number, offset: number): Promise<OriginPage> {
    const view = this.cache.get(token);
    const row = view?.inspection.files[index];
    const entry = await directory(dir);
    if (!view || !row?.readable || !entry || binding(dir, item, entry) !== view.key || offset > row.bytes) throw changed();
    const file = resolve(dir, row.name);
    for (let parent = dirname(file); parent !== resolve(dir); parent = dirname(parent)) {
      if (!await directory(parent)) throw changed();
    }
    const handle = await open(file, readFlags);
    try {
      if (stamp(await handle.stat()) !== view.stamps[index]) throw changed();
      const buf = Buffer.alloc(Math.min(row.bytes - offset, 65537));
      for (let pos = 0; pos < buf.length;) {
        const { bytesRead } = await handle.read(buf, pos, buf.length - pos, offset + pos);
        if (!bytesRead) throw changed();
        pos += bytesRead;
      }
      if (stamp(await handle.stat()) !== view.stamps[index]) throw changed();
      let n = Math.min(65536, buf.length);
      while (n && n < buf.length && (buf[n]! & 0xc0) === 0x80) n--;
      const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(buf.subarray(0, n));
      return { text, next: offset + n < row.bytes ? offset + n : null };
    } finally { await handle.close(); }
  }
}

/** One read-only inspection. Neither the old project nor the current session is opened. */
export async function inspectOrigin(data: string, pages: OriginPages, input: Record<string, unknown>) {
  if (!linux) return null;
  const path = input["path"];
  const root = typeof path === "string" && path && !path.includes("\0") ? resolve(path) : null;
  const id = input["id"];
  if (input["action"] === "check" && root) return checkOrigin(data, root);
  if (typeof id !== "string" || !validId(id) || (root && earlierId(root) !== id)) throw refused();
  const detached = input["detached"] === true;
  const old = detached ? verified(data, id) : plain(data, id);
  if (detached && await accepted(data, id) !== false) throw refused();
  return withProjectLock(old, async () => {
    const item = await earlier(data, id, root, detached);
    if (!item) throw changed();
    if (input["action"] === "separate") {
      if (!root || !(await stat(root)).isDirectory()) throw refused();
      if (item.separate) return { root };
      const fresh = plain(data, projectId(root));
      return withProjectLock(fresh, async () => {
        if (await directory(fresh) && (await readdir(fresh)).length) {
          if (await exact(fresh) !== root) throw refused();
        } else {
          const temp = await mkdtemp(fresh + ".new-");
          try {
            await publish(join(temp, ".origin"), JSON.stringify({ root }));
            await rename(temp, fresh);
          } finally { await rm(temp, { recursive: true, force: true }); }
        }
        return { root };
      });
    }
    if (input["action"] === "read") {
      const index = input["index"], offset = input["offset"], token = input["token"];
      if (typeof index !== "number" || !Number.isSafeInteger(index) || index < 0 ||
          typeof offset !== "number" || !Number.isSafeInteger(offset) || offset < 0 || typeof token !== "string") throw refused();
      return pages.read(old, item, token, index, offset);
    }
    if (input["action"] === "inspect") return pages.remember(await snapshot(old, item));
    if (input["action"] !== "confirm" || input["confirmed"] !== true ||
        !root || !item.canConfirm || root !== item.root || !(await stat(root)).isDirectory()) throw refused();

    const dest = verified(data, id);
    await mkdir(dirname(dest), { recursive: true, mode: 0o700 });
    await directory(dirname(dest));
    return withProjectLock(dest, async () => {
      const { inspection } = await snapshot(old, item);
      if (input["token"] !== inspection.token) throw changed();
      if (!inspection.canConfirm) throw refused();
      const entry = await directory(old);
      if (!entry || await info(dest) || await info(plain(data, projectId(root)))) throw changed();
      // Publish proof first. The atomic directory move is the only activation point.
      await publish(dest + ".json", JSON.stringify(receipt(dest, root, entry, inspection.token)));
      await rename(old, dest);
      return { root };
    });
  });
}
