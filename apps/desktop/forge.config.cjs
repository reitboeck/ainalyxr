const { cp, writeFile } = require("node:fs/promises");
const { postPackage } = require("./scripts/package.cjs");
const path = require("node:path");

const { FusesPlugin } = require("@electron-forge/plugin-fuses");
const { FuseV1Options, FuseVersion } = require("@electron/fuses");

const { version, productName, description } = require("./package.json");
const root = path.resolve(__dirname, "../..");

// Packages the program for this machine. No installer and no makers: those, and a signature
// other computers accept, are not part of it yet.
module.exports = {
  outDir: path.join(root, "build/desktop"),
  packagerConfig: {
    appBundleId: "local.ainalyxr.desktop",
    appCategoryType: "public.app-category.developer-tools",
    appCopyright: "Copyright ainalyxr contributors",
    executableName: "ainalyxr",
    icon: path.join(__dirname, "assets/branding/icon"),
    asar: true,
    // Everything is bundled; the workspace's modules stay outside.
    prune: false,
    ignore: (file) => file !== "" && !/^\/(package\.json|dist(\/(main|preload|host)\.cjs)?)$/.test(file),
    download: { checksums: require("electron/checksums.json") },
  },
  makers: [],
  hooks: {
    packageAfterCopy: async (_config, target) => {
      await cp(path.join(root, "build/ui/browser"), path.join(target, "ui"), { recursive: true });
      await writeFile(path.join(target, "package.json"), JSON.stringify({ name: "ainalyxr", productName, description, version, main: "dist/main.cjs" }));
    },
    postPackage: (_config, result) => postPackage(root, result),
  },
  plugins: [
    new FusesPlugin({
      version: FuseVersion.V1,
      resetAdHocDarwinSignature: true,
      strictlyRequireAllFuses: true,
      [FuseV1Options.RunAsNode]: false,
      // The app keeps no cookies, and this would open the user's keychain at every start.
      [FuseV1Options.EnableCookieEncryption]: false,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
      [FuseV1Options.LoadBrowserProcessSpecificV8Snapshot]: false,
      [FuseV1Options.GrantFileProtocolExtraPrivileges]: false,
      [FuseV1Options.WasmTrapHandlers]: true,
    }),
  ],
};
