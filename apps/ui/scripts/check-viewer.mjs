// Monaco 0.56 also ships an embedded sanitizer. A clean dependency audit alone
// cannot show which implementation actually contributed bytes to the viewer.
import { copyFileSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const editor = require.resolve("monaco-editor/editor");
const dist = dirname(createRequire(editor).resolve("dompurify"));
const root = resolve(import.meta.dirname, "..");

export function checkViewer(outputs, notices) {
  const used = new Set();
  const packages = new Set();
  for (const output of Object.values(outputs)) {
    for (const [path, input] of Object.entries(output.inputs)) {
      if (!input.bytesInOutput) continue;
      const modulePath = path.replaceAll("\\", "/").split("node_modules/");
      if (modulePath.length > 1) {
        const parts = modulePath.at(-1).split("/");
        packages.add(parts.slice(0, parts[0].startsWith("@") ? 2 : 1).join("/"));
      }
      if (/[/\\]dompurify[/\\]/i.test(path)) used.add(realpathSync(resolve(root, path)));
    }
  }
  if (used.size !== 1 || !used.has(realpathSync(join(dist, "purify.es.mjs")))) {
    throw new Error("Expected only the installed DOMPurify module in the viewer. Check the Monaco patch and build inputs.");
  }

  // Compare emitted dependencies with Angular's actual notice file. Review new
  // contributors explicitly, including packages embedded inside other packages.
  const licensePaths = new Map([
    ["@angular/core", "LICENSE"], ["@angular/common", "LICENSE"], ["@angular/platform-browser", "LICENSE"],
    ["rxjs", "LICENSE.txt"], ["monaco-editor", "LICENSE"], ["dompurify", join(dist, "../LICENSE")],
  ]);
  for (const name of packages) {
    const file = licensePaths.get(name);
    if (!file) throw new Error(`Review licence and notices for new UI dependency: ${name}`);
    const original = readFileSync(resolve(root, "node_modules", name, file), "utf8").replaceAll("\r\n", "\n").trim();
    const entry = notices.split("\nPackage: " + name + "\n")[1]?.split("\nPackage: ")[0];
    if (!original || !entry?.includes(original)) throw new Error(`Incomplete licence entry for ${name}`);
  }
}

if (import.meta.main) {
  const ui = new URL("../../../build/ui/", import.meta.url);
  const { outputs } = JSON.parse(readFileSync(new URL("stats.json", ui), "utf8"));
  const notices = readFileSync(new URL("3rdpartylicenses.txt", ui), "utf8").replaceAll("\r\n", "\n");
  checkViewer(outputs, notices);

  // The generated list contains the Apache text but drops the copyright banner
  // and the second licence file. Preserve both from the actual installed module.
  const purify = new URL("browser/third-party/dompurify/", ui);
  const banner = readFileSync(join(dist, "purify.es.mjs"), "utf8").match(/^\/\*! @license DOMPurify [^\n]+?\*\//)?.[0];
  if (!banner) throw new Error("Missing DOMPurify licence banner");
  mkdirSync(purify, { recursive: true });
  writeFileSync(new URL("NOTICE", purify), banner + "\n");
  copyFileSync(join(dist, "../LICENSE-MPL"), new URL("LICENSE-MPL", purify));
}
