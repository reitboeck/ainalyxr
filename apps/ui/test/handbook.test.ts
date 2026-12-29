import { POINT_IDS, sourceOf } from "../../../packages/core/src/review.js";
import { review as deReview } from "../../../packages/core/src/texts/de/review.js";
import { review as enReview } from "../../../packages/core/src/texts/en/review.js";
import { QUESTIONS } from "../../../packages/core/src/classification.js";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { de } from "../src/app/i18n/de/index.js";
import { en } from "../src/app/i18n/en/index.js";
import { evidenceHint, lessons, TOPICS, WORKSHOP, topicOf } from "../src/app/point-help.js";
import { linkTarget, parse, plain, type Block, type Inline } from "../src/app/markdown.js";

// The handbook the app bundles is the Markdown under docs/; these tests read the same files.
const read = (path: string): Block[] => parse(readFileSync(new URL(`../../../docs/${path}`, import.meta.url), "utf8"));
const books = { en: read("en/user-guide.md"), de: read("de/handbuch.md") };

function links(inlines: readonly Inline[], out: string[]): void {
  for (const i of inlines) {
    if (i.kind === "link") out.push(i.target);
    if (i.kind === "strong" || i.kind === "em" || i.kind === "link") links(i.children, out);
  }
}

function allLinks(blocks: readonly Block[]): string[] {
  const out: string[] = [];
  const list = (b: Extract<Block, { kind: "list" }>): void => {
    for (const item of b.items) { links(item.inlines, out); if (item.sub) list(item.sub); }
  };
  for (const b of blocks) {
    if (b.kind === "heading" || b.kind === "para") links(b.inlines, out);
    if (b.kind === "list") list(b);
    if (b.kind === "table") for (const row of [b.head, ...b.rows]) for (const cell of row) links(cell, out);
  }
  return out;
}

describe("the handbook in the app", () => {
  for (const [lang, blocks] of Object.entries(books)) {
    it(`${lang}: every link inside the handbook leads to a heading`, () => {
      const ids = new Set(blocks.flatMap((b) => (b.kind === "heading" ? [b.id] : [])));
      const broken = allLinks(blocks).map(linkTarget).filter((t) => t.kind === "anchor" && !ids.has(t.id));
      expect(broken).toEqual([]);
    });
  }

  // The app's texts send the reader to these sections by name.
  it("has the sections the app refers to", () => {
    const titles = (blocks: Block[]): string[] => blocks.flatMap((b) => (b.kind === "heading" ? [b.text] : []));
    expect(titles(books.en)).toEqual(expect.arrayContaining(["The fixed catalogue", "Target environment catalogue"]));
    expect(titles(books.de)).toEqual(expect.arrayContaining(["Der feste Katalog", "Katalog einer Zielumgebung"]));
  });
});

describe("workshop lessons shared by handbook and points", () => {
  for (const [lang, source] of Object.entries({
    de: "de/technik/pruefbeispiele.md", en: "en/engineering/pruefbeispiele.md",
  })) {
    const text = readFileSync(new URL(`../../../docs/${source}`, import.meta.url), "utf8");
    const book = lessons(text);
    it(`${lang}: all five IDs, complete exercise, separate matching solution and no outgoing links`, () => {
      expect([...book.keys()]).toEqual(WORKSHOP);
      expect(Object.keys((lang === "de" ? de : en).help.topic).sort()).toEqual([...TOPICS].sort());
      for (const id of WORKSHOP) {
        const { assignment, example, solution } = book.get(id)!;
        const requirements = assignment.find(b => b.kind === "table")!.rows;
        expect(requirements.map(row => plain(row[0]!))).toEqual(["GD1", "GD2", "GD3", "GD4", "GD5", "GD6"]);
        const criterion = (lang === "de" ? deReview : enReview).checks[id];
        expect(example.filter(b => b.kind === "heading")).toHaveLength(3);
        expect(example.some(b => b.kind === "table")).toBe(true);
        expect(allLinks([...assignment, ...example])).toEqual([]);
        const content = example.flatMap(b => b.kind === "para" ? [plain(b.inlines)] : []).join(" ");
        expect(content).toContain(criterion.question);
        expect(content).toContain(criterion.met);
        if (id === "RE1") {
          // A lost reply leaves two separate obligations: delivery and visible uncertainty.
          expect(content).toContain("GD2");
          expect(content).toContain("GD5");
        }
        expect(content).toContain(lang === "de" ? "Gegenprobe." : "Countercheck.");
        expect(content).toContain(lang === "de" ? "Zum Übertragen." : "Try another case.");
        expect(solution.length).toBeGreaterThan(50);
        expect(content).not.toContain(solution);
        expect(text).toContain(`| [${id}](#${id.toLowerCase()}) | ${solution} |`);
      }
    });
    it(`${lang}: ambiguous sections and solutions cannot silently replace an exercise`, () => {
      const row = text.split("\n").find(l => l.startsWith("| [MI3]"))!;
      const duplicated = lessons(text.replace(row, row + "\n" + row));
      expect(duplicated.has("MI3")).toBe(false);
      expect(duplicated.get("SE2")).toEqual(book.get("SE2"));
      expect(lessons(text + "\n## MI3\n\nOther topic").has("MI3")).toBe(false);
    });
    it(`${lang}: missing solution does not borrow from the next exercise`, () => {
      const altered = lessons(text.replace("[MI3](#mi3)", "[OTHER](#mi3)"));
      expect(altered.has("MI3")).toBe(false);
      expect(altered.get("SE2")).toEqual(book.get("SE2"));
    });
  }
  it("only exact catalogue IDs address a lesson", () => {
    expect(topicOf("DS3")).toBe("DS3");
    for (const id of ["EN1", "EN999", "SN1", "SN5"]) expect(topicOf(id)).toBe("EN");
    expect(topicOf("GD1")).toBe("GD");
    expect(topicOf("GD0")).toBe("GD0");
    for (const id of ["DS30", "ds3", "EN", "GD", "GD01", "SN6", "EN1000", "MI3 "]) expect(topicOf(id)).toBeUndefined();
  });
});

describe("guidance coverage against the live catalogue", () => {
  it("covers every fixed point, GD0 and only the two general methods", () => {
    expect([...TOPICS].sort()).toEqual([...POINT_IDS, "GD", "EN"].sort());
    for (const id of POINT_IDS) expect(topicOf(id)).toBe(id);
    for (const id of TOPICS) {
      expect(de.review.groups).toHaveProperty(id.slice(0, 2));
      expect(en.review.groups).toHaveProperty(id.slice(0, 2));
    }
  });

  it("keeps the bilingual review matrix aligned with the topics", () => {
    for (const dir of ["de/technik", "en/engineering"]) {
      const matrix = read(dir + "/hilfen-pruefung.md").find(block => block.kind === "table")!;
      expect(matrix.rows.map(row => plain(row[0]!)).sort()).toEqual([...TOPICS].sort());
      for (const row of matrix.rows) expect(row.map(plain).every(cell => cell.trim())).toBe(true);
    }
  });

  it("distinguishes external tests, package use and other evidence even without a project", () => {
    for (const id of TOPICS) {
      expect(evidenceHint(id), id).toBe(sourceOf(id) === "T" ? "testEvidence"
        : id.startsWith("SC") ? "packageScope" : null);
    }
  });

  it("covers every classification question and the decisions around the review", () => {
    expect(Object.keys(de.help.steps).sort()).toEqual([...QUESTIONS.map(q => q.id),
      "frame", "scope", "send", "finding", "verdict", "close", "report", "follow"].sort());
  });

  it("pairs every prompt with a distinct local exercise and an independent solution in each language", () => {
    const entries = (texts: typeof de) => ({ ...texts.help.topic, ...texts.help.steps });
    const english = entries(en);
    const german = entries(de);
    expect(Object.keys(english).sort()).toEqual(Object.keys(german).sort());
    for (const id of Object.keys(german) as (keyof typeof german)[]) {
      const first = german[id], second = english[id];
      expect(Object.keys(first).sort()).toEqual(Object.keys(second).sort());
      if (!WORKSHOP.includes(id as typeof WORKSHOP[number])) {
        for (const e of [first, second]) {
          expect(e).toHaveProperty("exercise");
          if ("exercise" in e) {
            expect(e.exercise).toContain("?");
            expect(e.solution.length).toBeGreaterThan(30);
            expect([e.example, e.short, e.exercise, e.action, e.check].join(" ")).not.toContain(e.solution);
          }
        }
      }
      for (const [field, content] of Object.entries(first)) {
        const translation = (second as Record<string, string>)[field]!;
        expect(content.trim(), id + "." + field).not.toBe("");
        expect(translation.trim(), id + "." + field).not.toBe("");
        expect(translation, id + "." + field).not.toBe(content);
      }
    }
  });
});
