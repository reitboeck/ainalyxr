import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkCitation, checkMailbox, excerpt, references, target, workshop } from "./check-docs.ts";

test("walkthrough screenshots reserve their space before GitHub jumps to the test report", () => {
  for (const lang of ["de", "en"]) {
    const page = new URL("../docs/" + lang + "/rundgang.md", import.meta.url);
    const text = readFileSync(page, "utf8");
    const images = references(text).links.filter(link => link.endsWith(".png"));
    assert(images.length > 0);
    for (const src of images) {
      const png = readFileSync(new URL(src, page));
      const tag = text.match(/<img\b[^>]*>/g)?.find(t => t.includes('src="' + src + '"'));
      assert(tag, lang + "/" + src + ": use an img tag with dimensions");
      assert.equal(tag.match(/\bwidth="(\d+)"/)?.[1], String(png.readUInt32BE(16)), src);
      assert.equal(tag.match(/\bheight="(\d+)"/)?.[1], String(png.readUInt32BE(20)), src);
    }
  }
});

test("confidential reports go to the displayed mailbox for that policy in either language", () => {
  const link = (label: string, dest = label) =>
    "[" + label + "@ainalyxr.reitboeck.at](mailto:" + dest + "@ainalyxr.reitboeck.at)";
  for (const suffix of [".md", ".de.md"]) {
    for (const policy of ["SECURITY", "SUPPORT", "CODE_OF_CONDUCT"]) {
      const intended = policy === "SECURITY" ? "security" : "feedback";
      const other = intended === "security" ? "feedback" : "security";
      const check = (text: string) => checkMailbox(policy + suffix, references(text));
      check(link(intended));
      assert.throws(() => check(link(intended, other)), /destination/);
      assert.throws(() => check(link(other, intended)), /displayed/);
      assert.throws(() => check(link(other)), /displayed/);
      assert.throws(() => check("~~~\n" + link(intended) + "\n~~~"), /displayed/);
      assert.throws(() => check(link(intended) + " " + link(other)), /displayed/);
    }
  }
});

test("finds linked images, both picture sources, reference definitions and links with code labels", () => {
  const page = references([
    "[`read()`](src.ts#L3) [![alt](pic.png)](more.md)",
    '<picture><source srcset="dark.svg 1x, large.svg 2x"><img src="logo.svg"></picture>',
    "[guide]: ../en/start.md", "`[hidden](x)`", "```ts", "# Example", "[fake](sample)", "```",
  ].join("\n"));
  assert.deepEqual(page.links, ["src.ts#L3", "pic.png", "more.md", "dark.svg", "large.svg", "logo.svg", "../en/start.md"]);
  assert.equal(page.anchors.size, 0);
});

test("resolves Unicode headings and rejects wrong case, private or missing files even on a Mac", () => {
  const anchors = references("## 1. Für `Tests`?\n## 1. Für Tests?").anchors;
  assert.deepEqual([...anchors], ["1-für-tests", "1-für-tests-1"]);
  const files = new Set(["docs/README.md", "icon.svg"]);
  assert.equal(target("docs/README.md", "#1-f%C3%BCr-tests", files).anchor, "1-für-tests");
  assert.equal(target("docs/README.md", "../icon.svg", files).file, "icon.svg");
  for (const bad of ["readme.md", "../Icon.svg", "intern/private.md", "../../icon.svg", "/icon.svg"]) {
    assert.throws(() => target("docs/README.md", bad, files));
  }
});

test("rejects empty or reversed source ranges and a changed citation within a valid range", () => {
  for (const bad of ["L0", "L3", "L2-L1", "L1-L", "L1-L3"]) assert.throws(() => excerpt("a\nb\n", "file", bad));
  assert.equal(excerpt("a\nb\n", "file", "L1-L2"), "a\nb");
  const key = "apps/service/src/project-summary.ts#L68-L71";
  assert.throws(() => checkCitation("unrelated code", key), /review citation/);
});

test("the README must quote W17 in order, even when the changed text exists in another version", () => {
  const lines = [...Array(8).fill(""), "9 a", "10 b", "11 c"].join("\n");
  const src = "### `src/desk/Desk.java` · W17\n\n```text\n" + lines + "\n```\n```text\na\nb\nd\n```";
  const example = "```java\na\nb\nc\n```";
  assert.equal(workshop(example, src), lines);
  assert.throws(() => workshop(example.replace("c", "d"), src));
  assert.throws(() => workshop(example, src.replace("10 b", "12 b")));
});
