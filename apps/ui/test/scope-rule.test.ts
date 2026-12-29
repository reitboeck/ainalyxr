import { describe, expect, it } from "vitest";
import { ROOT_DIR } from "../src/app/api.js";
import { dirOut, withDir } from "../src/app/scope-rule.js";
// The core's rule, read from its source: the page repeats it and must not drift from it.
import { dirExcluded } from "../../../packages/core/src/scope.js";

describe("the folder rule of the scope on the page (section 54)", () => {
  const scope = { excludedDirs: ["backend", "backend/src/main/resources", ROOT_DIR], includedDirs: ["backend/src/main/java"] };

  it("lets the deepest named folder decide, as the core does", () => {
    const dirs = ["backend", "backend/src", "backend/src/main/java", "backend/src/main/java/a", "backend/src/main/resources", "frontend", ROOT_DIR];
    expect(dirs.map((d) => dirOut(d, scope))).toEqual([true, true, false, false, true, false, true]);
    // A file in each folder, judged by the core, gives the same answer.
    expect(dirs.map((d) => dirExcluded(d === ROOT_DIR ? "x.java" : `${d}/x.java`, { ...scope, extensions: [] })))
      .toEqual(dirs.map((d) => dirOut(d, scope)));
    expect(dirOut("x", { excludedDirs: ["x"], includedDirs: ["x"] })).toBe(true);
  });

  it("writes a tick as one line only where the folders above would decide otherwise", () => {
    // Ticking a folder below an excluded one takes it back in.
    expect(withDir({ excludedDirs: ["backend"] }, "backend/src/test", true)).toEqual({ excludedDirs: ["backend"], includedDirs: ["backend/src/test"] });
    // Unticking a taken-back folder drops its line; nothing is excluded twice.
    expect(withDir(scope, "backend/src/main/java", false)).toEqual({ excludedDirs: ["backend", "backend/src/main/resources", ROOT_DIR], includedDirs: [] });
    // Ticking a top folder drops its line; the deeper lines stay and keep deciding.
    expect(withDir(scope, "backend", true)).toEqual({ excludedDirs: ["backend/src/main/resources", ROOT_DIR], includedDirs: ["backend/src/main/java"] });
    // Unticking a folder that nothing above excludes adds it to the excluded.
    expect(withDir({ excludedDirs: [] }, "docs", false)).toEqual({ excludedDirs: ["docs"], includedDirs: [] });
  });
});
