// Forge can exit successfully before postPackage. An existing app in the output
// directory is not evidence that the current invocation completed.
const { spawnSync } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const { constants, promises: { access, copyFile, mkdir, stat, unlink, writeFile } } = require("node:fs");
const { dirname, join, resolve } = require("node:path");
const { productName } = require("../package.json");

function marker(root, id) {
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error("Invalid package run identifier");
  return join(root, "build/desktop", ".completed-" + id);
}

async function runPackager(root, cli, args = []) {
  const id = randomUUID();
  const result = spawnSync(process.execPath, [cli, "package", ...args], {
    stdio: "inherit", env: { ...process.env, AINALYXR_PACKAGE_RUN: id },
  });
  const completed = await unlink(marker(root, id)).then(() => true, error => {
    if (error.code === "ENOENT") return false;
    throw error;
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("Electron Forge failed: " + (result.signal ?? result.status));
  if (!completed) throw new Error("Electron Forge exited before postPackage verified the new app.");
}

async function requireFile(file) {
  const info = await stat(file);
  if (!info.isFile() || !info.size) throw new Error("Missing or empty file: " + file);
}

// Keep the notices readable when the user copies only the .app bundle.
async function checkOutput(root, output, platform) {
  const mac = platform === "darwin";
  const contents = mac ? join(output, productName + ".app", "Contents") : output;
  const resources = join(contents, mac ? "Resources" : "resources");
  const executable = mac ? join(contents, "MacOS", productName) : join(output, productName + (platform === "win32" ? ".exe" : ""));
  await requireFile(executable);
  await access(executable, constants.X_OK);
  await requireFile(join(resources, "app.asar"));
  if (mac) {
    // Electron 44 omits this empty directory. macOS requests sandbox access
    // to it at launch, so restore it before signing, leaving the sandbox on.
    const helper = join(contents, "Frameworks", productName + " Helper.app", "Contents");
    await requireFile(join(helper, "MacOS", productName + " Helper"));
    await mkdir(join(helper, "Resources"), { recursive: true });
  }
  const copy = async (source, name) => {
    await requireFile(source);
    const target = join(resources, "licenses", name);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(source, target);
  };
  for (const name of ["LICENSE", "NOTICE"]) await copy(join(root, name), name);
  await copy(join(root, "build/ui/3rdpartylicenses.txt"), "3rdpartylicenses.txt");
  for (const name of ["monaco-editor/LICENSE", "monaco-editor/ThirdPartyNotices.txt", "dompurify/NOTICE", "dompurify/LICENSE-MPL"]) {
    await copy(join(root, "build/ui/browser/third-party", name), name);
  }
  for (const name of ["LICENSE", "LICENSES.chromium.html"]) await copy(join(output, name), join("electron", name));
}

async function postPackage(root, { platform, outputPaths }) {
  if (!outputPaths.length) throw new Error("Electron Forge produced no package.");
  for (const output of outputPaths) {
    await checkOutput(root, output, platform);
    if (platform !== "darwin") continue;
    // Fuses and resources changed. Restore the local ad-hoc signature last.
    const app = join(output, productName + ".app");
    for (const args of [["--sign", "-", "--force", "--deep"], ["--verify", "--deep", "--strict"]]) {
      const result = spawnSync("/usr/bin/codesign", [...args, app], { encoding: "utf8" });
      if (result.error) throw result.error;
      if (result.status !== 0) throw new Error(`codesign ${args[0]} failed for ${app}: ${result.stderr}`);
    }
  }
  const id = process.env.AINALYXR_PACKAGE_RUN;
  if (id) await writeFile(marker(root, id), "verified\n", { flag: "wx" });
}

module.exports = { checkOutput, postPackage, runPackager };
if (require.main === module) {
  const manifest = require.resolve("@electron-forge/cli/package.json");
  const cli = resolve(dirname(manifest), require(manifest).bin["electron-forge"]);
  runPackager(resolve(__dirname, "../../.."), cli, process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
