import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { gitEnv, readGit } from "../src/git.js";

// A GIT_* variable in the user's environment must not turn a question about the reviewed
// project into one about another repository.

let base = "";
afterEach(async () => {
  delete process.env["GIT_DIR"];
  delete process.env["GIT_WORK_TREE"];
  if (base) await rm(base, { recursive: true, force: true });
});

const repo = async (dir: string, file: string): Promise<string> => {
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, file), "x\n");
  const git = (...args: string[]) => execFileSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args], { stdio: "pipe", env: gitEnv(process.env) });
  git("init", "-q"); git("add", "-A"); git("commit", "-qm", "x");
  return execFileSync("git", ["-C", dir, "rev-parse", "--short", "HEAD"], { env: gitEnv(process.env) }).toString().trim();
};

describe.skipIf(process.platform === "win32")("git without the user's GIT_* variables", () => {
  it("drops every GIT_* variable and keeps the rest", () => {
    expect(gitEnv({ PATH: "/bin", GIT_DIR: "/elsewhere/.git", git_work_tree: "/x", GIT_CONFIG_COUNT: "1", HOME: "/h" }))
      .toEqual({ PATH: "/bin", HOME: "/h", GIT_ALLOW_PROTOCOL: "none", GIT_TERMINAL_PROMPT: "0" });
  });

  it("reads the reviewed project even when GIT_DIR points at another repository", async () => {
    base = await mkdtemp(join(tmpdir(), "ainalyxr-gitenv-"));
    const head = await repo(join(base, "project"), "mine.py");
    await repo(join(base, "other"), "theirs.py");
    process.env["GIT_DIR"] = join(base, "other", ".git");
    process.env["GIT_WORK_TREE"] = join(base, "other");
    const view = await readGit(join(base, "project"));
    expect(view).toMatchObject({ head, tracked: ["mine.py"] });
  });
});
