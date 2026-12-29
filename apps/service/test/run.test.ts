import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { runClient } from "../src/client.js";

const standIn = { command: process.execPath, leadingArgs: [resolve(import.meta.dirname, "stand-in.mjs")], model: "m", timeoutMs: 20000 };

describe("starting the client", () => {
  it("passes the prompt on stdin, switches tools and MCP servers off and runs in an empty folder", async () => {
    const run = await runClient("Frage äöü", standIn);
    const seen = JSON.parse(run.text) as { args: string[]; folder: string[]; promptLength: number };
    expect(seen.promptLength).toBe(9);
    expect(seen.folder).toEqual([]);
    expect(seen.args.join(" ")).toContain('--tools  --strict-mcp-config --setting-sources  --no-session-persistence');
    expect(seen.args).toContain("-p");
    expect([run.inputTokens, run.outputTokens, run.model]).toEqual([5, 3, "stand-in"]);
  });
  it("passes model and effort on, and no effort when none was chosen", async () => {
    const args = async (options: object) => (JSON.parse((await runClient("x", { ...standIn, ...options })).text) as { args: string[] }).args.join(" ");
    expect(await args({ model: "claude-sonnet-5-5", effort: "high" })).toContain("--model claude-sonnet-5-5 --effort high --output-format");
    expect(await args({ effort: null })).not.toContain("--effort");
    expect(await args({})).not.toContain("--effort");
  });
  it("reports a call the client marks as failed", async () => {
    await expect(runClient("BITTE SCHEITERN", standIn)).rejects.toThrow(/Failed to authenticate/);
  });
  it("reports a client that is not installed instead of hanging", async () => {
    await expect(runClient("x", { ...standIn, command: "gibt-es-nicht-ainalyxr", leadingArgs: [] })).rejects.toThrow(/nicht starten/);
  });
});
