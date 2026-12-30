import { execFileSync } from "node:child_process";
import { chmod, mkdir, mkdtemp, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { detectAgents, findCodex, installations, loginHint, readSignIn, readVersion } from "../src/agents.js";
import { Application } from "../src/application.js";
import { runClient } from "../src/client.js";

const posix = process.platform !== "win32";
let root = "";

/** An executable that records that it was started. */
async function program(dir: string, name: string, body: string): Promise<string> {
  const path = join(root, dir, name);
  await mkdir(join(root, dir), { recursive: true });
  await writeFile(path, `#!/bin/sh\ntouch "${join(root, "started-" + dir + "-" + name)}"\n${body}\n`);
  await chmod(path, 0o755);
  return path;
}

beforeAll(async () => { root = await mkdtemp(join(tmpdir(), "ainalyxr-agents-")); });
afterAll(async () => { await rm(root, { recursive: true, force: true }); });

describe("reading the client's answers", () => {
  it("keeps kind of sign-in, provider and plan, and drops everything personal", () => {
    const signIn = readSignIn(JSON.stringify({ loggedIn: true, authMethod: "claude.ai", apiProvider: "firstParty", subscriptionType: "max", email: "a@example.org", orgName: "Org" }));
    expect(signIn).toEqual({ signedIn: true, method: "claude.ai", provider: "firstParty", plan: "max" });
  });
  it("reports an unreadable answer as unknown, not as signed out", () => {
    for (const bad of ["", "Not logged in", "[]", "null", JSON.stringify({ loggedIn: "yes" })]) expect(readSignIn(bad)).toBeNull();
    expect(readVersion("2.1.329 (Claude Code)")).toBe("2.1.329");
    expect(readVersion("command not found")).toBeNull();
  });
});

describe("Windows client discovery", () => {
  const machine = (...dirs: string[]) => ({ path: dirs.join(delimiter), home: root, platform: "win32" as const });
  const fixture = async (dir: string, name: string) => {
    const folder = join(root, dir);
    await mkdir(folder, { recursive: true });
    const path = join(folder, name);
    await writeFile(path, "", { mode: 0o755 });
    return path;
  };

  it("does not select a command script or an extensionless shim as a native Codex client", async () => {
    await fixture("npm bin", "codex.cmd");
    await fixture("npm bin", "codex");
    const scripts = join(root, "npm bin");
    expect(await findCodex(machine(scripts))).toBeNull();
    const native = await fixture("native", "codex.exe");
    expect(await findCodex(machine(scripts, join(root, "native")))).toBe(native);
  });

  it("keeps script paths with spaces and non-ASCII characters as one argument to Node", async () => {
    const path = await fixture("Prüfung & Test", "client.mjs");
    await writeFile(path, `console.log(process.argv[2] === "--version" ? "example 9.8.7" : '{"loggedIn":false}')`);
    const list = await detectAgents({ client: {
      command: process.execPath, leadingArgs: [path], model: "m", timeoutMs: 3000,
    } }, machine());
    expect(list).toMatchObject([{ used: true, provider: "claude", version: "9.8.7", signIn: { signedIn: false } }]);
  });

  it("reports standalone Windows shims without selecting them or trying to sign in", async () => {
    const claude = await fixture("scripts", "claude.cmd");
    const codex = await fixture("scripts", "codex.ps1");
    const list = await detectAgents({ client: { command: "claude", model: "m", timeoutMs: 1000 } }, machine(join(root, "scripts")));
    expect(list.map(a => a.path)).toEqual([claude, codex]);
    for (const agent of list) expect(agent).toMatchObject({ used: false, provider: null, signInHint: null, note: expect.stringContaining("EXE") });
  });

  it("uses the bound executable for both discovery and actual requests", async () => {
    const client = {
      command: "claude", windowsExecutable: process.execPath, model: "example", timeoutMs: 5000,
      leadingArgs: [join(import.meta.dirname, "stand-in.mjs")],
    };
    const list = await detectAgents({ client }, machine());
    expect(list).toMatchObject([{ used: true, path: process.execPath }]);
    const result = await runClient("Prüfung", client);
    expect(JSON.parse(result.text)).toMatchObject({ folder: [], promptLength: 7 });
    expect(result.model).toBe("stand-in");
  });

  it.runIf(!posix)("binds the default Claude call to the EXE in the application's search path", async () => {
    const dir = join(root, "API & tools");
    const script = await fixture("API & tools", "claude.cmd");
    const env = { Path: dir, AINALYXR_DATA: join(root, "profile"), AINALYXR_CODEX: script };
    const missing = await Application.create(env);
    expect(missing.connectors.targets.codex).toBeNull();
    expect(missing.connectors.targets.client.windowsExecutable).toBeNull();
    let sending = false;
    await expect(runClient("invented", missing.connectors.targets.client, undefined, undefined,
      async () => { sending = true; })).rejects.toThrow(/EXE/);
    expect(sending).toBe(false);
    const exe = await fixture("API & tools", "claude.exe");
    const available = await Application.create(env);
    expect(available.connectors.targets.client.windowsExecutable).toBe(exe);
    expect(missing.connectors.targets.client.windowsExecutable).toBeNull();
  });

  it("quotes PowerShell paths literally and never displays arbitrary configured arguments", () => {
    expect(loginHint("win32", "C:\\O'Brien\\client.exe", [])).toBe("& 'C:\\O''Brien\\client.exe' auth login");
    expect(loginHint("win32", "node.exe", ["cli.js", "--option", "private"])).toBeNull();
  });

  it.runIf(!posix)("runs both PowerShell hints against a stand-in and restores the previous home", async () => {
    const script = await fixture("O'Brien & $Test", "cli.mjs");
    await writeFile(script, "console.log(JSON.stringify([process.env.CODEX_HOME, ...process.argv.slice(2)]))");
    const probe = (home?: string) => {
      const hint = loginHint("win32", process.execPath, [script], home);
      const command = `$env:CODEX_HOME = 'previous'; ${hint}; Write-Output $env:CODEX_HOME`;
      const [log, after] = execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand",
        Buffer.from(command, "utf16le").toString("base64")], { encoding: "utf8", windowsHide: true }).trim().split(/\r?\n/);
      expect(after).toBe("previous");
      return JSON.parse(log!);
    };
    expect(probe()).toEqual(["previous", "auth", "login"]);
    expect(probe("D:\\O'Brien & $Test")).toEqual(["D:\\O'Brien & $Test", "login"]);
  }, 15_000);
});

describe.runIf(posix)("looking for agents", () => {
  it("asks only the client it uses, lists a second installation, and starts no other agent", async () => {
    const used = await program("one", "claude", 'if [ "$1" = "--version" ]; then echo "9.8.7 (Claude Code)"; else echo \'{"loggedIn":false,"authMethod":"none"}\'; exit 1; fi');
    const second = await program("two", "claude", "echo 1.0.0");
    const junie = await program("two", "junie", "echo 1.0.0");
    const before = process.env["PATH"];
    process.env["PATH"] = [join(root, "one"), join(root, "two"), before ?? ""].join(delimiter);
    try {
      const path = [join(root, "one"), join(root, "two")].join(delimiter);
      const agents = await detectAgents({ client: { command: "claude", model: "m", timeoutMs: 1000 } }, { path, home: join(root, "home"), platform: "linux" });
      expect(agents.map((a) => [a.id, a.path, a.used, a.version])).toEqual([
        ["claude", used, true, "9.8.7"], ["claude", second, false, null], ["junie", junie, false, null]]);
      // Signed out is reported although the client exits with an error.
      expect(agents[0]?.signIn?.signedIn).toBe(false);
      expect((await readdir(root)).filter((n) => n.startsWith("started-"))).toEqual(["started-one-claude"]);
    } finally {
      process.env["PATH"] = before;
    }
  });

  it("counts two names of one file once", async () => {
    const real = await program("three", "ollama", "true");
    await mkdir(join(root, "four"), { recursive: true });
    await symlink(real, join(root, "four", "ollama"));
    const path = [join(root, "four"), join(root, "three")].join(delimiter);
    expect(await installations(["ollama"], [], { path, home: root, platform: "linux" })).toEqual([join(root, "four", "ollama")]);
  });
});
