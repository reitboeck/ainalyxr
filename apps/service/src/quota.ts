import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { storedQuota, type Quota } from "@ainalyxr/core";

/** The clients that say something about an account's allowance (section 61 added Codex). */
export type QuotaSource = "claude" | "codex";
const SOURCES: readonly QuotaSource[] = ["claude", "codex"];

/**
 * The latest word of each client about its account's allowance. It belongs to the machine and
 * not to a project, and it holds no address and no name of the account: so ainalyxr cannot
 * tell when the user signs in with another one, and the user interface says so.
 */
export class QuotaStore {
  private readonly latest = new Map<QuotaSource, Quota>();
  private written: Promise<unknown> = Promise.resolve();

  constructor(private readonly path: string) {}

  static in(env: NodeJS.ProcessEnv): QuotaStore {
    return new QuotaStore(join(env["AINALYXR_DATA"] ?? join(homedir(), ".ainalyxr"), "quota.json"));
  }

  note(quota: Quota, source: QuotaSource = "claude"): void {
    const before = this.latest.get(source);
    if (before && before.at > quota.at) return;
    this.latest.set(source, quota);
    // Only a convenience for the next start: a call must not fail because of it. What another
    // process wrote for the other client is read first and kept.
    this.written = this.written.then(async () => {
      await this.read();
      await mkdir(dirname(this.path), { recursive: true });
      await writeFile(this.path, JSON.stringify(Object.fromEntries(this.latest)), "utf8");
    }).catch(() => undefined);
  }

  /** Read from disk each time: the web host and the desktop app share the folder. */
  async get(source: QuotaSource = "claude"): Promise<Quota | null> {
    await this.written;
    await this.read();
    return this.latest.get(source) ?? null;
  }

  private async read(): Promise<void> {
    const raw = await readFile(this.path, "utf8").then((text) => JSON.parse(text) as Record<string, unknown>).catch(() => null);
    for (const source of SOURCES) {
      const stored = storedQuota(raw?.[source]);
      const known = this.latest.get(source);
      if (stored && (!known || stored.at > known.at)) this.latest.set(source, stored);
    }
  }
}
