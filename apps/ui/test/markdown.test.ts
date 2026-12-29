import { describe, expect, it } from "vitest";
import { contents, inline, linkTarget, parse, slug } from "../src/app/markdown.js";

describe("handbook markdown", () => {
  it("makes anchors as GitHub does", () => {
    expect(slug("What goes to a model")).toBe("what-goes-to-a-model");
    expect(slug("Build & test")).toBe("build--test");
    expect(slug("Prüfpunkte und „Abschluss“")).toBe("prüfpunkte-und-abschluss");
  });

  it("reads inline code, bold, italic and links, and leaves unclosed markers as text", () => {
    expect(inline("a `b` **c** *d* [e](#f)")).toEqual([
      { kind: "text", text: "a " }, { kind: "code", text: "b" }, { kind: "text", text: " " },
      { kind: "strong", children: [{ kind: "text", text: "c" }] }, { kind: "text", text: " " },
      { kind: "em", children: [{ kind: "text", text: "d" }] }, { kind: "text", text: " " },
      { kind: "link", target: "#f", children: [{ kind: "text", text: "e" }] },
    ]);
    expect(inline("2 * 3 and `open")).toEqual([{ kind: "text", text: "2 * 3 and `open" }]);
  });

  it("keeps markup as text: nothing becomes HTML", () => {
    const [block] = parse("<script>alert(1)</script> <b>x</b>");
    expect(block).toEqual({ kind: "para", inlines: [{ kind: "text", text: "<script>alert(1)</script> <b>x</b>" }] });
  });

  it("reads headings, paragraphs, lists with one nested level, tables and code", () => {
    const blocks = parse([
      "# Title", "", "First line", "second line.", "",
      "- one", "  continued", "  - inner", "- two", "",
      "1. first", "2. second", "",
      "| A | B |", "| --- | --- |", "| `x` | y |", "",
      "```shell", "pnpm build", "```",
      "## Title",
    ].join("\n"));
    expect(blocks.map((b) => b.kind)).toEqual(["heading", "para", "list", "list", "table", "code", "heading"]);
    expect(blocks[1]).toEqual({ kind: "para", inlines: [{ kind: "text", text: "First line second line." }] });
    const list = blocks[2] as Extract<(typeof blocks)[number], { kind: "list" }>;
    expect(list.ordered).toBe(false);
    expect(list.items).toHaveLength(2);
    expect(list.items[0]!.inlines).toEqual([{ kind: "text", text: "one continued" }]);
    expect(list.items[0]!.sub?.items[0]!.inlines).toEqual([{ kind: "text", text: "inner" }]);
    expect((blocks[3] as { ordered: boolean }).ordered).toBe(true);
    expect(blocks[4]).toMatchObject({ kind: "table", rows: [[[{ kind: "code", text: "x" }], [{ kind: "text", text: "y" }]]] });
    expect(blocks[5]).toEqual({ kind: "code", text: "pnpm build" });
    // A repeated title gets a second anchor, as on GitHub.
    expect(blocks[6]).toMatchObject({ id: "title-1", level: 2 });
  });

  it("lists level 2 and 3 headings as contents", () => {
    expect(contents(parse("# A\n## B\n### C\n#### D"))).toEqual([{ id: "b", text: "B", level: 2 }, { id: "c", text: "C", level: 3 }]);
  });

  it("follows only anchors; web addresses and other documents are not followed", () => {
    expect(linkTarget("#frame")).toEqual({ kind: "anchor", id: "frame" });
    expect(linkTarget("https://example.org")).toEqual({ kind: "outside", url: "https://example.org" });
    expect(linkTarget("javascript:alert(1)")).toEqual({ kind: "outside", url: "javascript:alert(1)" });
    expect(linkTarget("../engineering/decisions.md")).toEqual({ kind: "document", path: "../engineering/decisions.md" });
  });
});
