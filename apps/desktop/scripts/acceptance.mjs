// Run the built desktop app with a disposable profile. The driver is outside dist
// and is never bundled into the application or its service host.
import { access, mkdtemp, mkdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";
import electron from "electron";
import { build } from "esbuild";

const temp = await mkdtemp(join(await realpath(tmpdir()), "ainalyxr-desktop-"));
try {
  const driver = join(temp, "acceptance.cjs");
  await build({ entryPoints: ["test/acceptance.ts"], outfile: driver, bundle: true, platform: "node", external: ["electron"] });
  for (const mode of [...(process.platform === "linux" ? ["origin"] : []), "first-review", "regular"]) for (const lang of ["de", "en"]) {
    const home = join(temp, mode === "origin" ? "origin-" + lang : mode === "first-review" ? "first-" + lang : lang);
    const data = join(home, "data");
    await mkdir(join(data, "kataloge"), { recursive: true });
    await writeFile(join(data, "settings.json"), JSON.stringify({ lang, mode: "hell", scheme: "petrol", runLimit: null }));
    const child = spawn(electron, ["--user-data-dir=" + join(home, "profile"), driver, mode, lang], {
      stdio: "inherit", timeout: process.platform === "win32" ? 300_000 : 150_000,
      env: {
        ...process.env, HOME: home, USERPROFILE: home, AINALYXR_DATA: data,
        AINALYXR_TEST_GATE: join(home, "triage"),
        AINALYXR_CLIENT: process.execPath, AINALYXR_CLIENT_ARGS: JSON.stringify([resolve("../service/test/stand-in.mjs")]),
        AINALYXR_CODEX: join(home, "absent"), AINALYXR_CODEX_ARGS: "[]", AINALYXR_LMSTUDIO: "http://127.0.0.1:9",
      },
    });
    await new Promise((ok, fail) => {
      child.once("error", fail);
      child.once("exit", (code) => code === 0 ? ok() : fail(new Error("Desktop acceptance failed: " + lang)));
    });
    await access(join(home, "passed"));
  }
} finally {
  await rm(temp, { recursive: true, force: true });
}
