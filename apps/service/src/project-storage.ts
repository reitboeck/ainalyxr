import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, rmdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { S } from "./texts/index.js";

const code = (error: unknown) => (error as NodeJS.ErrnoException)?.code;

/**
 * Publish a nonempty directory in one rename. A contender can only remove the marker
 * of the dead owner it observed. rmdir cannot remove a new owner's nonempty directory.
 * The lock lives beside project folders, outside both the export and project deletion.
 */
async function acquire(dir: string, busy?: string) {
  const lock = dir + ".lock";
  const owner = process.pid + "-" + randomUUID();
  const staging = lock + "-" + owner;
  await mkdir(staging);
  const deadline = Date.now() + 30_000;
  try {
    await writeFile(join(staging, owner), "");
    for (;;) {
      try { await rename(staging, lock); break; }
      catch (error) {
        if (!["EEXIST", "ENOTEMPTY", "EPERM", "EACCES"].includes(code(error) ?? "")) throw error;
        if (Date.now() >= deadline) throw new Error(S().project.historyBusy);
        const files = await readdir(lock).catch(() => []);
        const marker = files[0];
        if (!files.length) await rmdir(lock).catch(() => undefined);
        if (files.length === 1 && marker && /^[0-9]+-[a-f0-9-]+$/.test(marker)) {
          try { process.kill(Number(marker.split("-")[0]), 0); }
          catch (e) {
            if (code(e) === "ESRCH") {
              await unlink(join(lock, marker)).catch(() => undefined);
              await rmdir(lock).catch(() => undefined);
              continue;
            }
          }
        }
        if (busy && marker) throw new Error(busy);
        await pause(15);
      }
    }
  } catch (e) {
    await rm(staging, { recursive: true, force: true });
    throw e;
  }
  return async () => {
    await unlink(join(lock, owner));
    await rmdir(lock).catch(() => undefined);
  };
}

export async function withProjectLock<T>(dir: string, work: () => Promise<T>): Promise<T> {
  const release = await acquire(dir);
  try { return await work(); }
  finally { await release(); }
}

/** Refuse a concurrent question at this anchor. Other anchors and project writes stay free. */
export function reserveQuestion(dir: string, digest: string) {
  return acquire(dir + ".question-" + digest, S().project.followUp.running);
}

/** Readers see either the old file or the complete new one. Serialize read-modify-write with withProjectLock. */
export async function publish(path: string, contents: string, signal?: AbortSignal) {
  const temp = path + "." + randomUUID() + ".neu";
  try {
    await writeFile(temp, contents, { flag: "wx", flush: true, mode: 0o600 });
    signal?.throwIfAborted();
    await rename(temp, path);
  } finally { await rm(temp, { force: true }).catch(() => undefined); }
}

/** Optional model results in ainalyxr's own data directory. Journals have their own strict reader. */
export async function storedResult<T>(dir: string, name: string): Promise<T | null> {
  return readFile(join(dir, name), "utf8").then((text) => JSON.parse(text) as T).catch(() => null);
}
