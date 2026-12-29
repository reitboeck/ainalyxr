import { describe, expect, it } from "vitest";
import { extensionOf, inScope, kindOf, type FileEntry } from "../src/index.js";

// A file without an extension can be taken into scope; a file whose name starts with its only dot
// is its own extension, so ticking "without extension" never takes settings or secrets along.

const file = (path: string): FileEntry => ({ path, bytes: 10, lines: 1, sha256: "x", ext: extensionOf(path), language: null, kind: kindOf(path, true) });

describe("files without an extension", () => {
  it("gives a name without a dot the empty extension and a leading-dot name its own", () => {
    expect([extensionOf("Makefile"), extensionOf("tools/Dockerfile"), extensionOf(".env"), extensionOf("cfg/.NPMRC"), extensionOf("a/b.Py"), extensionOf(".eslintrc.json")])
      .toEqual(["", "", ".env", ".npmrc", ".py", ".json"]);
  });

  it("takes a Makefile into scope when the empty extension is ticked, and leaves .env out", () => {
    const scope = { excludedDirs: [], extensions: [""] };
    expect([inScope(file("Makefile"), scope), inScope(file("build/run"), scope), inScope(file(".env"), scope), inScope(file("a.py"), scope)]).toEqual([true, true, false, false]);
  });
});
