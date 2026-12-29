import { afterEach, describe, expect, it } from "vitest";
import { isLang, language, LANGUAGE_NAMES, LANGUAGES, setLanguage, T, textsIn } from "../src/i18n.js";

/** Every key path of a text tree, with the kind of its leaf. */
function leaves(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string" || typeof value === "function") return [[path, typeof value]];
  if (Array.isArray(value)) return value.flatMap((v, i) => leaves(v, `${path}[${i}]`));
  if (value !== null && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => leaves(v, path === "" ? k : `${path}.${k}`));
  return [[path, typeof value]];
}

describe("the languages of the core", () => {
  afterEach(() => setLanguage("de"));

  it("are German first, each named in itself", () => {
    expect(LANGUAGES[0]).toBe("de");
    expect(LANGUAGE_NAMES).toEqual({ de: "Deutsch", en: "English" });
    expect(isLang("en")).toBe(true);
    expect(isLang("fr")).toBe(false);
  });

  it("have every text German has, of the same kind, and none of them empty", () => {
    const german = leaves(textsIn("de"));
    for (const lang of LANGUAGES) {
      const own = leaves(textsIn(lang));
      expect(own.map(([p, k]) => `${p}:${k}`)).toEqual(german.map(([p, k]) => `${p}:${k}`));
      const empty = own.filter(([p]) => { const v = p.split(/\.|\[(\d+)\]/).filter(Boolean).reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], textsIn(lang)); return typeof v === "string" && v.trim() === ""; });
      expect(empty.map(([p]) => p)).toEqual([]);
    }
  });

  it("switch with the setting and hold until switched again", () => {
    setLanguage("en");
    expect(language()).toBe("en");
    expect(T()).toBe(textsIn("en"));
    setLanguage("de");
    expect(T()).toBe(textsIn("de"));
  });
});
