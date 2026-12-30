import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { codexModels, codexSignIn, codexVersion, readEvents, readLoginStatus, runCodex, toolsIn, withoutTools } from "../src/codex.js";

let root = "";
beforeAll(async () => { root = await mkdtemp(join(tmpdir(), "ainalyxr-codex-")); });
afterAll(async () => { await rm(root, { recursive: true, force: true }); });

const options = (mode: string) => ({ command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "codex-stand-in.mjs"), mode], home: join(root, mode), timeoutMs: 20000 });
const choice = { provider: "codex" as const, model: "gpt-x", effort: "high" };

describe("calling Codex", () => {
  it("offers the listed models with their own efforts", async () => {
    expect(await codexModels(options("ok"))).toEqual([
      { provider: "codex", id: "gpt-x", label: "GPT-X", limits: { context: 272000, output: 64000 }, efforts: ["low", "high"] }]);
    expect(await codexVersion(options("ok"))).toBe("9.9.9-test");
    expect((await codexSignIn(options("ok")))?.method).toBe("ChatGPT");
  });

  it("rechecks the confirmed material after the probe and before handing over the prompt", async () => {
    const phases: string[] = [];
    await expect(runCodex("Frage", choice, options("ok"), (event) => {
      if (event?.phase) phases.push(event.phase);
    }, async () => { throw new Error("changed since preview"); })).rejects.toThrow("changed since preview");
    expect(phases).not.toContain("uebergeben");
  });

  it("runs in an empty folder and a home of its own, without other accounts' variables", async () => {
    process.env["OPENAI_API_KEY"] = "darf nicht mit";
    process.env["CODEX_SANDBOX_X"] = "darf nicht mit";
    try {
      const run = await runCodex("Frage äöü", choice, options("ok"));
      const seen = JSON.parse(run.text) as { args: string[]; prompt: string; folder: string[]; home: string; codexHome: string; leaked: string[]; catalog: string };
      expect([seen.prompt, seen.folder, seen.leaked, seen.catalog]).toEqual(["Frage äöü", [], [], "disabled"]);
      expect([seen.home, seen.codexHome]).toEqual([join(root, "ok"), join(root, "ok")]);
      const args = seen.args.join(" ");
      for (const part of ["--ephemeral", "--ignore-user-config", "--ignore-rules", "-s read-only", "-m gpt-x", "--disable shell_tool", 'web_search="disabled"', 'model_reasoning_effort="high"']) expect(args).toContain(part);
      expect(args).not.toContain("ainalyxr_probe");
      // Codex does not say which model answered, and cached input is part of the input.
      expect([run.model, run.inputTokens, run.outputTokens]).toEqual(["", 11, 7]);
      if (process.platform !== "win32") expect((await stat(join(root, "ok"))).mode & 0o077).toBe(0);
    } finally {
      delete process.env["OPENAI_API_KEY"];
      delete process.env["CODEX_SANDBOX_X"];
    }
  });

  it("sends nothing when a tool is left that can act", async () => {
    await expect(runCodex("geheim", choice, options("tools"))).rejects.toThrow(/Nicht gesendet: .*exec/);
  });

  it("sends nothing when the available tools cannot be determined", async () => {
    await expect(runCodex("geheim", choice, options("silent"))).rejects.toThrow(/Nicht gesendet: .*nicht feststellen/);
  });

  it("sends nothing while nobody is signed in", async () => {
    await expect(runCodex("geheim", choice, options("signed-out"))).rejects.toThrow(/nicht angemeldet/);
  });

  it("discards an answer when Codex did something besides answering", async () => {
    await expect(runCodex("x", choice, options("acts"))).rejects.toThrow(/command_execution.*verworfen/);
  });

  it("reports a failed Codex call", async () => {
    await expect(runCodex("x", choice, options("fails"))).rejects.toThrow(/usage limit/);
  });

  it("reports a program that cannot be started", async () => {
    await expect(runCodex("x", choice, { ...options("ok"), command: "gibt-es-nicht-ainalyxr" })).rejects.toThrow(/nicht starten/);
  });
});

describe("reading Codex", () => {
  it("finds tools at the top, inside the input and inside namespaces", () => {
    expect(toolsIn({ tools: [{ type: "web_search" }], input: [{ type: "additional_tools", tools: [{ name: "n", tools: [{ name: "exec" }] }] }, { role: "user" }] })).toEqual(["web_search", "exec"]);
  });
  it("takes every tool out of the catalogue and leaves the rest", () => {
    expect(withoutTools([{ slug: "a", shell_type: "unified_exec", apply_patch_tool_type: "freeform", experimental_supported_tools: ["x"], tool_mode: "code_mode_only", multi_agent_version: "v2" }]))
      .toEqual([{ slug: "a", shell_type: "disabled", apply_patch_tool_type: null, experimental_supported_tools: [], supports_search_tool: false, tool_mode: "direct", multi_agent_version: "disabled" }]);
  });
  it("keeps no part of a key from the sign-in state", () => {
    expect(JSON.stringify(readLoginStatus("Logged in using an API key - sk-abc***xyz"))).not.toContain("sk-");
    expect(readLoginStatus("etwas anderes")).toBeNull();
  });
  it("does not take an answer without reported consumption", () => {
    expect(() => readEvents('{"type":"item.completed","item":{"type":"agent_message","text":"halb"}}', "Abbruch", 1)).toThrow(/Abbruch/);
  });
});
