import { chmod, mkdir, mkdtemp, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { detectAgents, installations, readSignIn, readVersion } from "../src/agents.js";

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
