# Dependencies

[English](dependencies.md) | [Deutsch](../../de/technik/abhaengigkeiten.md)

The list is short on purpose. ainalyxr reads untrusted code and is meant to run in
managed environments; every package is attack surface and a licence to check.

## The decided list

| Package | Where | Purpose |
| --- | --- | --- |
| Node.js | everywhere | runtime, tested with 24.15.0 and 26.8.1 on macOS arm64, Windows x64 and Ubuntu x64 |
| pnpm 11 | everywhere | workspace, pinned via `packageManager` |
| TypeScript | everywhere | language |
| vitest | everywhere | tests |
| esbuild | desktop | bundling main, preload and host |
| Angular (`@angular/*`, `rxjs`, `tslib`) | ui | interface |
| Monaco (`monaco-editor`) | ui | read-only viewer |
| Electron, Electron Forge, `@electron/fuses` | desktop | shell and packaging |

`packages/core` and `apps/service` have no runtime dependencies besides each other.

## Rules

- Versions are exact (`save-exact`), peers strict, engines strict (`.npmrc`).
- `pnpm install --frozen-lockfile` must reproduce the lockfile.
- Build scripts of dependencies are off unless allowed by name in
  `pnpm-workspace.yaml` (`allowBuilds`).
- Transitive versions that needed pinning are listed as `overrides` in
  `pnpm-workspace.yaml` with the reason. They cover UI, build, tests and packaging.
- A new dependency needs an issue and the maintainer's yes first. Say what it
  replaces, its licence, its transitive weight, and why the standard library or an
  existing package does not do.
- An automated update is not merged because its number is higher. It is merged
  when the tests pass and the change log has been read.

Each Vitest process keeps its module cache in the package's own
`node_modules`. Parallel UI and core test processes can then rebuild
their caches without trying to remove the same directory.

## Checking the viewer build

Monaco 0.56.0 bundles a copy of DOMPurify 3.4.8. A lockfile override
cannot update that copy. The [patch](../../../patches/monaco-editor@0.56.0.patch)
makes the ES module import the separately resolved dependency.
The [build check](../../../apps/ui/scripts/check-viewer.mjs) inspects
Angular build statistics. Only the installed DOMPurify module may contribute
sanitizer code to the output. Recheck the import and the need for the
patch when upgrading Monaco.

Before release, evaluate `pnpm audit --json` and `pnpm audit --prod --json`
separately. Include the build tools and Electron runtime. The production
filter alone does not cover both.

## Packaging Electron

The maintainer approved both indirect packaging changes. The entries in
[pnpm-workspace.yaml](../../../pnpm-workspace.yaml) target the individual
tools.

- `@electron/packager` resolves `extract-zip` to the [successor](https://github.com/electron/extract-zip)
  already used by Electron, `@electron-internal/extract-zip@1.0.11` (MIT).
  The previous 2.0.1 could exit without an error code before packaging
  finished under Node 26.8.1.
- `@electron/universal` uses `minimatch@11.0.26` with
  `@isaacs/nonrecursive-glob-match@1.1.13` (BlueOak-1.0.0).
  Neither change adds runtime dependencies to the app. File patterns
  were checked. No universal package was built.

### Headers for native modules

During packaging, Electron Forge tools can read headers from an archive.
`@electron/node-gyp`, `@electron/rebuild` and `cacache` use `tar@8.2.3`.
The [node-gyp patch](../../../patches/electron-node-gyp@10.2.0-electron.2.patch)
passes the stream from the checksum transform as input to `tar.extract`.
The previous use of the extractor as a writable destination fails with
tar 8. The [tooling test](../../../scripts/check-headers.test.ts) supplies
invented data in place of downloads. It checks file filtering and
rejection of a mismatched checksum. Reassess the patch when changing
node-gyp or tar.

### Test tooling

Angular Build 22.1.6 lists Vitest 4 as an optional peer. The project
runs Vitest 5.0.5 directly. `pnpm peers check` reports this discrepancy.
Recheck compatibility before switching to Angular's test builder.

## Licence notices

The UI build checks the licence text for each package identified in
Angular build statistics against `3rdpartylicenses.txt`. For a new package,
record the source of the licence and check embedded components. Include
the copyright banner of the actual DOMPurify module and its `LICENSE-MPL`.
[NOTICE](../../../NOTICE) describes the Monaco modification.

The [packaging check](../../../apps/desktop/scripts/package.cjs) puts
notices inside the app outside `app.asar`, so they remain readable when
copying the app bundle. These technical checks do not constitute a full
rights review for binary distribution.
