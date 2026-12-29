// Three bundles: the main process, the preload (a sandboxed preload must be one CommonJS
// file) and the service host, which runs in a process of its own.
import { build } from "esbuild";

const common = { bundle: true, platform: "node", target: "node24", format: "cjs", external: ["electron"], logLevel: "warning" };
for (const name of ["main", "preload", "host"]) {
  await build({ ...common, entryPoints: [`src/${name}.ts`], outfile: `dist/${name}.cjs` });
}
