# Build ainalyxr from source

[English](build-from-source.md) | [Deutsch](../de/aus-dem-quelltext-bauen.md)

## Requirements

The [tested systems](project-status.md) include macOS on Apple silicon,
Windows 11 Pro and Server 2025 on x64, and Ubuntu on x64 and ARM64. Use the source
with the [platform fixes](../../CHANGELOG.md). We tested Node.js
24.15.0 and 26.8.1 with pnpm 11.24.0.

- The [manifest](../../package.json) accepts Node.js 24 from 24.15.0
  onwards or Node.js 26.0.0 and later. Node 25 is excluded. The allowed
  range extends beyond the tested versions.
- Install [pnpm](https://pnpm.io/installation) 11.24.0. With npm, one
  option is `npm install --global pnpm@11.24.0`. [Corepack](https://github.com/nodejs/corepack)
  is optional and requires separate installation from Node 25 onwards.
- Git for tests, Xcode command line tools on macOS and Poppler's
  `pdftotext` for full PDF acceptance checks.
- On Windows the test account needs permission to create symbolic links.
  Put `pdftotext.exe` on the search path for PDF text checks.
  Desktop acceptance requires a graphical session. On Ubuntu 24.04 read
  the sandbox note below before launching Electron.
- Installation, first desktop launch or packaging may download packages
  and the Electron runtime. Tests require no model account. For your own
  requests you need Claude Code, the Codex CLI or LM Studio.

## Build

Use a fresh copy of **ainalyxr**. If you get a source archive from
**Code → Download ZIP** on GitHub, extract it first. A ZIP exported by
the app contains review data and cannot be used to build ainalyxr.
Note the version and, if available, the commit for any later questions.

Open a terminal in the folder containing `package.json`, `pnpm-workspace.yaml`,
`pnpm-lock.yaml`, `.npmrc` and `patches/`. Run the commands here.
Keep the directory you intend to review separate.

```shell
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm build
```

The build produces the core, service, UI and desktop shell. It also checks
the actual DOMPurify module and licence texts for UI packages. If it fails,
investigate the cause and preserve the lockfile for the next run.

## Test

```shell
pnpm test
pnpm test:acceptance
```

The first command checks type contracts and runs tests across the workspace.
The second rebuilds and opens desktop windows with disposable profiles
in German and English. Tests use a stand-in client. Without `pdftotext`,
only PDF creation is checked. PDF contents remain unverified.

## Run in the browser

```shell
pnpm start
```

The service listens on `http://127.0.0.1:4310`. Open that address in a browser on the
same machine. It refuses requests from other machines and from other host names. Two
environment variables change the defaults:

| Variable | Default | Effect |
| --- | --- | --- |
| `AINALYXR_PORT` | `4310` | the port of the service |
| `AINALYXR_DATA` | `~/.ainalyxr` | the data folder |

Open a fresh terminal to try the service with separate review data.

**macOS and Linux**

```shell
probe=$(mktemp -d) && AINALYXR_DATA="$probe" AINALYXR_PORT=4311 pnpm start
```

**Windows (PowerShell)**

```powershell
$probe = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $probe -ErrorAction Stop
$env:AINALYXR_DATA = $probe
$env:AINALYXR_PORT = '4311'
pnpm start
```

Open `http://127.0.0.1:4311`. Stop the service with `Ctrl+C`. To see the trial
folder path, run `printf '%s\n' "$probe"` (macOS, Linux) or
`Write-Output $probe` (PowerShell) in the same terminal.
The unencrypted review data remains there. Close the terminal to
discard the PowerShell settings for this trial.

### First run without a model

1. Open **Handbook** in the top bar and find **Opening a project** in the contents.
2. Create an empty folder outside ainalyxr. Save this sentence as `README.md`
   inside it. “The morning shift must see the last order number after a restart.”
3. Enter the full folder path on the start page and select **Open**.
   Under **Files**, check that you can find the sentence in `README.md`.
4. In the [introductory interview](user-guide.md#getting-started-and-questions),
   consider who can confirm this requirement. You can stop here. Creating
   an overview requires a configured model and your confirmation to send material.

If the page is unreachable, check the terminal message. `EADDRINUSE` means
the port is taken. Choose an available port and adjust the address.
For version errors, compare `node --version` and `pnpm --version` in this
terminal with the requirements.

## Run the desktop app

```shell
pnpm desktop
```

Starts the Electron shell from the build. It uses the same service logic as the
browser host, but opens no port: the service runs in a utility process beside the
window, and the two talk through Electron's IPC.

**Ubuntu 24.04.** The desktop app needs a working Electron sandbox.
If Electron reports a `SUID sandbox helper` error at startup, AppArmor
may be restricting the required user namespaces. Ask your system
administrator to assess whether an [AppArmor profile for the specific
executable](https://documentation.ubuntu.com/release-notes/24.04/) is
appropriate. The path can change with an update. Keep the sandbox
and system-wide protections enabled. You can use the local browser
service with `pnpm start` independently of the Electron window.

On the tested Mac, Electron 44 occasionally reported
`sandbox_extension_issue_file failed` for `Electron Helper.app/Contents/Resources`
when starting from source or running desktop acceptance tests. The
development runtime lacked this empty directory. The window and service
started successfully. Local packaging creates the directory before signing.
Keep the sandbox enabled. Investigate separately if the message names a
different path or the window fails to appear.

## Package the desktop app

```shell
pnpm run package
```

This rebuilds the app. On the tested Mac the result is
`build/desktop/ainalyxr-darwin-arm64/ainalyxr.app`. Packaging checks
the executable, application archive and licence files, signs the app
locally and verifies the signature. A failed build can leave an older
package on disk. Its presence does not establish that the current run succeeded.

```shell
APP=build/desktop/ainalyxr-darwin-arm64/ainalyxr.app
test -x "$APP/Contents/MacOS/ainalyxr" && codesign --verify --deep --strict "$APP"
```

See `Contents/Resources/licenses/` for the project's licence and notices,
UI licences and notices for Monaco, DOMPurify, Electron and Chromium.
The local ad-hoc signature identifies no signer. Installers, notarisation
and approval for app distribution remain outstanding.

## Updating

Quit the app before you replace it. A call that is still running is lost when the app
quits; the progress panel shows whether one is running.
