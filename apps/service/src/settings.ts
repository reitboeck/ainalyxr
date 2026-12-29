import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { isLang, LANGUAGE_NAMES, LANGUAGES, readRunLimit, type Lang } from "@ainalyxr/core";
import { dataRoot } from "./store.js";

/**
 * ainalyxr's own settings, which belong to the machine and not to a project: the language and the
 * colour scheme. They lie in `settings.json` in ainalyxr's data folder, which the web host and the
 * desktop app share. A file that cannot be read leaves every setting at its default and is not
 * repaired; it is replaced only when the user chooses something.
 *
 * The colour scheme (user decision, 2026-12-05; decision 39) is a hue and a mode. The
 * service only stores it; the page draws it. The ids are mirrored in apps/ui/src/app/theme.ts, which
 * has no access to this package; a test there compares both lists with this file.
 */

export const SCHEMES = ["tuerkis", "blau", "violett", "petrol", "klassisch"] as const;
export type Scheme = (typeof SCHEMES)[number];
export const MODES = ["hell", "dunkel", "system"] as const;
export type Mode = (typeof MODES)[number];

/** The scheme of a first start, as proposed by the sketch the user accepted. */
export const DEFAULT_SCHEME: Scheme = "petrol";
export const DEFAULT_MODE: Mode = "system";

export const isScheme = (value: unknown): value is Scheme => typeof value === "string" && (SCHEMES as readonly string[]).includes(value);
export const isMode = (value: unknown): value is Mode => typeof value === "string" && (MODES as readonly string[]).includes(value);

interface Values {
  readonly lang: Lang;
  readonly scheme: Scheme;
  readonly mode: Mode;
  /** What the limit of a run is set to in the question before a call; null for none (decision 89). */
  readonly runLimit: number | null;
}

export interface SettingsView extends Values {
  readonly languages: readonly { readonly id: Lang; readonly name: string }[];
  /** Why the stored file was not used, or not wholly, when it was not. */
  readonly problem: string | null;
}

const DEFAULTS: Values = { lang: "de", scheme: DEFAULT_SCHEME, mode: DEFAULT_MODE, runLimit: null };

export class SettingsStore {
  private written: Promise<unknown> = Promise.resolve();

  constructor(private readonly path: string) {}

  static in(env: NodeJS.ProcessEnv): SettingsStore {
    return new SettingsStore(join(dataRoot(env), "settings.json"));
  }

  /**
   * Reads the file. It does not set the language of the core: which language is in force also
   * depends on the open project (decision 47), so the application sets it, in one step.
   */
  async load(): Promise<SettingsView> {
    const { values, problem } = await this.read();
    return view(values, problem);
  }

  /**
   * Stores what the user chose, keeping the other settings as they were read; written beside the
   * old file and then renamed. The language of the core is the application's to set.
   */
  async choose(change: Partial<Values>): Promise<SettingsView> {
    let values: Values = DEFAULTS;
    const write = this.written.then(async () => {
      values = { ...(await this.readNow()).values, ...change };
      await mkdir(join(this.path, ".."), { recursive: true });
      const next = `${this.path}.neu`;
      await writeFile(next, `${JSON.stringify(values, null, 1)}\n`, "utf8");
      await rename(next, this.path);
    });
    this.written = write.catch(() => undefined);
    await write;
    return view(values, null);
  }

  private async read(): Promise<{ values: Values; problem: string | null }> {
    await this.written;
    return this.readNow();
  }

  /**
   * A file of the time before colour schemes holds only the language; the scheme is then the
   * default and nothing is wrong. A value that is there but unknown is a problem and falls back
   * to its default alone.
   */
  private async readNow(): Promise<{ values: Values; problem: string | null }> {
    const text = await readFile(this.path, "utf8").catch((error: NodeJS.ErrnoException) => (error.code === "ENOENT" ? null : Promise.reject(error))).catch(() => undefined);
    if (text === undefined) return { values: DEFAULTS, problem: "unreadable" };
    if (text === null) return { values: DEFAULTS, problem: null };
    let stored: { lang?: unknown; scheme?: unknown; mode?: unknown; runLimit?: unknown } = {};
    let problem: string | null = null;
    try {
      const parsed: unknown = JSON.parse(text);
      if (parsed !== null && typeof parsed === "object") stored = parsed;
      else problem = "malformed";
    } catch {
      problem = "malformed";
    }
    const lang = isLang(stored.lang) ? stored.lang : DEFAULTS.lang;
    const scheme = isScheme(stored.scheme) ? stored.scheme : DEFAULTS.scheme;
    const mode = isMode(stored.mode) ? stored.mode : DEFAULTS.mode;
    const runLimit = readRunLimit(stored.runLimit);
    if (!isLang(stored.lang) || (stored.scheme !== undefined && !isScheme(stored.scheme)) || (stored.mode !== undefined && !isMode(stored.mode)) || runLimit === undefined) problem ??= "malformed";
    return { values: { lang, scheme, mode, runLimit: runLimit ?? null }, problem };
  }
}

const view = (values: Values, problem: string | null): SettingsView => ({ ...values, languages: LANGUAGES.map((id) => ({ id, name: LANGUAGE_NAMES[id] })), problem });
