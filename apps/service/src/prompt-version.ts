import { createHash } from "node:crypto";
import { language, promptTemplates, setLanguage, type Lang, type PromptKey } from "@ainalyxr/core";

/**
 * Which version of a prompt a result was made with: the first 12 hex digits of the SHA-256 of
 * the prompt's fixed text as ainalyxr shows it (material as ‹placeholders›, see promptTemplates),
 * in the language the prompt was built in. A change of the fixed text gives a new version; the
 * material of a single call does not. Results stored before this existed carry none, and that
 * is said, never guessed.
 *
 * The language is switched only for the time of this synchronous call and set back at once;
 * nothing else runs in between.
 */
export function promptVersion(key: PromptKey, lang: Lang = language()): string {
  const before = language();
  try {
    setLanguage(lang);
    const text = promptTemplates().find((p) => p.key === key)?.text ?? "";
    return createHash("sha256").update(text, "utf8").digest("hex").slice(0, 12);
  } finally {
    setLanguage(before);
  }
}
