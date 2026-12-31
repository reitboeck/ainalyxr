import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { test } from "node:test";

test("Forge streams headers through node-gyp, filters files and verifies the download", async t => {
  // Resolve the actual packaging tools. Do not rely on hoisted dependencies.
  let load = createRequire(new URL("../apps/desktop/package.json", import.meta.url));
  for (const name of ["@electron-forge/plugin-fuses", "@electron-forge/core-utils", "@electron/rebuild", "@electron/node-gyp"]) {
    load = createRequire(load.resolve(name));
  }
  const root = await mkdtemp(join(tmpdir(), "header test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = join(root, "sample.tgz");
  await mkdir(join(root, "sample"));
  await writeFile(join(root, "sample", "demo.h"), "example header");
  await writeFile(join(root, "sample", "ignored.txt"), "not a header");
  await load("tar").create({ file, gzip: true, cwd: root }, ["sample"]);
  const archive = await readFile(file);
  const library = Buffer.from("placeholder for Windows");
  const sum = (data: Buffer) => createHash("sha256").update(data).digest("hex");
  let correct = true;
  // Install from memory only. Replace the transport before loading the installer.
  t.mock.method(load("./download"), "download", async (_gyp: unknown, url: string) => {
    const name = new URL(url).pathname.split("/v24.0.0/")[1];
    if (name === "SHASUMS256.txt") {
      const digest = correct ? sum(archive) : sum(Buffer.alloc(0));
      return { status: 200, text: async () =>
        digest + "  node-v24.0.0-headers.tar.gz\n" + sum(library) + "  win-x64/node.lib\n" };
    }
    assert(name === "node-v24.0.0-headers.tar.gz" || name === "win-x64/node.lib", url);
    return { status: 200, body: Readable.from([name.endsWith(".lib") ? library : archive]) };
  });
  const install = load("./install");
  const run = (devDir: string) => install({
    devDir, opts: { "dist-url": "https://example.invalid", arch: "x64" },
    package: { installVersion: 1 }, commands: { remove: async () => {} },
  }, ["24.0.0"]);
  const good = join(root, "good");
  await run(good);
  assert.equal(await readFile(join(good, "24.0.0", "demo.h"), "utf8"), "example header");
  await assert.rejects(readFile(join(good, "24.0.0", "ignored.txt")), { code: "ENOENT" });
  correct = false;
  await assert.rejects(run(join(root, "bad")), /local checksum .* not match remote/);
});
