/**
 * Shared shapes of the core. The core knows no file system, no HTTP and no UI: a host
 * adapter reads files and calls a model, the core decides what is in scope, what a call
 * will roughly consume, what the prompt says and whether an answer holds up formally.
 */

export type FileKind = "code" | "guidance" | "text" | "binary";

export interface FileEntry {
  /** Path relative to the project root, with forward slashes. */
  readonly path: string;
  readonly bytes: number;
  /** 0 for binary files. */
  readonly lines: number;
  readonly sha256: string;
  /** Lower-case extension with dot, "" if none; a name like `.env` is its own extension (see `extensionOf`). */
  readonly ext: string;
  readonly language: string | null;
  readonly kind: FileKind;
}

/** What the user allows to go to a model. Nothing outside of it is ever sent. */
export interface Scope {
  /** Directory prefixes relative to the root, without trailing slash. */
  readonly excludedDirs: readonly string[];
  /**
   * Folders taken back in below an excluded folder (decision 54): of all folders named
   * here or in `excludedDirs` that hold a file, the deepest decides. Missing in scopes stored before.
   */
  readonly includedDirs?: readonly string[];
  /** Extensions with dot that count as source to analyse. */
  readonly extensions: readonly string[];
}

export interface Relation {
  readonly from: string;
  readonly to: string;
  readonly line: number;
}

export type EffectKind = "Netz" | "Dateien" | "Umgebung" | "Programme" | "Anzeige" | "System";

export interface Effect {
  readonly file: string;
  readonly line: number;
  readonly kind: EffectKind;
}

export interface SecretHit {
  readonly file: string;
  readonly line: number;
  /** Name of the pattern. The matched text is never kept. */
  readonly pattern: string;
}

export interface Estimate {
  readonly inputTokens: number;
  readonly outputTokens: number;
  /** How much the output figure can be trusted: it rests on very few measured calls. */
  readonly outputBasis: string;
}

/** A cited place in a file, as the answer forms ask for it. */
export interface CitedLocation {
  readonly datei: string;
  readonly zeilen: string;
  readonly zitat: string;
}

export type LocationStatus =
  | "ok"
  | "ok_multiline"
  | "quote_within_5_lines"
  | "quote_elsewhere_in_file"
  | "quote_not_found"
  | "bad_lines"
  | "bad_file"
  | "malformed";

export interface Section {
  /** Its place in the answer as the model gave it; a follow-up question names the section by it (decision 91). */
  readonly index: number;
  readonly first: number;
  readonly last: number;
  readonly level: 1 | 2;
  readonly look: boolean;
  readonly title: string;
  readonly text: string;
}

export interface AnchoredSections {
  readonly sections: readonly Section[];
  readonly moved: number;
  readonly dropped: number;
}
