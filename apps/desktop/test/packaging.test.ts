import { chmod, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkOutput, runPackager } from "../scripts/package.cjs";

describe("local desktop packaging", () => {
  let root: string, output: string;
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "ainalyxr-package-"));
    output = join(root, "build/desktop/ainalyxr-darwin-arm64");
  });
  afterEach(async () => { await rm(root, { recursive: true, force: true }); });

  async function file(path: string, text = path) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, text);
  }
  async function fixture() {
    const contents = join(output, "ainalyxr.app/Contents");
    const executable = join(contents, "MacOS/ainalyxr");
    await file(executable);
    await chmod(executable, 0o755);
    await file(join(contents, "Resources/app.asar"));
    await file(join(contents, "Frameworks/ainalyxr Helper.app/Contents/MacOS/ainalyxr Helper"));
    for (const name of ["LICENSE", "LICENSES.chromium.html"]) await file(join(output, name));
    for (const name of ["LICENSE", "NOTICE", "build/ui/3rdpartylicenses.txt",
      "build/ui/browser/third-party/monaco-editor/LICENSE", "build/ui/browser/third-party/monaco-editor/ThirdPartyNotices.txt",
      "build/ui/browser/third-party/dompurify/NOTICE", "build/ui/browser/third-party/dompurify/LICENSE-MPL"]) await file(join(root, name));
    return contents;
  }

  it("rejects a successful exit before postPackage even with an older app present", async () => {
    await fixture();
    const noop = join(root, "silent.cjs");
    await file(noop, "process.exit(0)");
    await expect(runPackager(root, noop)).rejects.toThrow(/postPackage/);
  });

  it("keeps all notices with the app outside the archive, including the Electron distribution notices", async () => {
    const contents = await fixture();
    await checkOutput(root, output, "darwin");
    const notices = join(contents, "Resources/licenses");
    for (const [target, src] of [
      ["LICENSE", "LICENSE"], ["NOTICE", "NOTICE"], ["3rdpartylicenses.txt", "build/ui/3rdpartylicenses.txt"],
      ["electron/LICENSE", join(output, "LICENSE")], ["electron/LICENSES.chromium.html", join(output, "LICENSES.chromium.html")],
      ["monaco-editor/ThirdPartyNotices.txt", "build/ui/browser/third-party/monaco-editor/ThirdPartyNotices.txt"],
      ["dompurify/NOTICE", "build/ui/browser/third-party/dompurify/NOTICE"],
      ["dompurify/LICENSE-MPL", "build/ui/browser/third-party/dompurify/LICENSE-MPL"],
    ]) expect(await readFile(join(notices, target), "utf8")).toBe(resolve(root, src));
  });

  it.each(["ainalyxr.app/Contents/MacOS/ainalyxr", "ainalyxr.app/Contents/Resources/app.asar", "LICENSES.chromium.html"])(
    "refuses an empty %s", async name => {
      await fixture();
      await file(join(output, name), "");
      await expect(checkOutput(root, output, "darwin")).rejects.toThrow(/empty/);
    });
  it("provides the sandboxed helper with its resources directory without replacing existing contents", async () => {
    const contents = await fixture();
    const resources = join(contents, "Frameworks/ainalyxr Helper.app/Contents/Resources");
    await checkOutput(root, output, "darwin");
    expect((await stat(resources)).isDirectory()).toBe(true);
    await file(join(resources, "file"), "preserved");
    await checkOutput(root, output, "darwin");
    expect(await readFile(join(resources, "file"), "utf8")).toBe("preserved");
  });

  it("does not accept an old copy if this build lacks its licence list", async () => {
    await fixture();
    await checkOutput(root, output, "darwin");
    await rm(join(root, "build/ui/3rdpartylicenses.txt"));
    await expect(checkOutput(root, output, "darwin")).rejects.toThrow(/3rdpartylicenses/);
  });
});
