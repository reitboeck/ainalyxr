// Stand-in for Codex in tests. Like the real one it talks to the provider named on its command
// line, so the tool check sees what this "version" offers. Environment variables that the
// connector must keep out, the folder and the prompt are reported in the answer.
import { readdirSync, readFileSync } from "node:fs";

const [mode, ...args] = process.argv.slice(2);
const value = (start) => args.find((a) => a.startsWith(start))?.slice(start.length);
let prompt = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => (prompt += chunk));
process.stdin.on("end", async () => {
  const command = args[0];
  if (command === "--version") return console.log("codex-cli 9.9.9-test");
  if (command === "login") {
    console.error(mode === "signed-out" ? "Not logged in" : "Logged in using ChatGPT");
    process.exitCode = mode === "signed-out" ? 1 : 0;
    return;
  }
  if (command === "debug") {
    const model = (slug, visibility) => ({ slug, display_name: slug.toUpperCase(), visibility, context_window: 272000, shell_type: "unified_exec",
      apply_patch_tool_type: "freeform", tool_mode: "code_mode_only", supported_reasoning_levels: [{ effort: "low" }, { effort: "high" }] });
    return console.log(JSON.stringify({ models: [model("gpt-x", "list"), model("versteckt", "hide")] }));
  }
  const provider = value("model_providers.ainalyxr_probe=");
  if (provider) {
    if (mode === "silent") return;
    const base = /base_url="([^"]+)"/.exec(provider)[1];
    const catalog = JSON.parse(readFileSync(JSON.parse(value("model_catalog_json=")), "utf8")).models[0];
    const tools = [{ name: "request_user_input" }];
    if (mode === "tools" || catalog.shell_type !== "disabled") tools.push({ type: "namespace", name: "functions", tools: [{ name: "exec" }] });
    await fetch(`${base}/responses`, { method: "POST", body: JSON.stringify({ input: [{ type: "additional_tools", tools }, { role: "user", content: prompt }] }) });
    return;
  }
  const event = (data) => console.log(JSON.stringify(data));
  if (mode === "acts") event({ type: "item.started", item: { type: "command_execution", command: "ls" } });
  if (mode === "fails") return event({ type: "turn.failed", error: { message: "usage limit" } });
  event({ type: "item.completed", item: { type: "agent_message", text: JSON.stringify({
    args, prompt, folder: readdirSync("."), home: process.env.HOME, codexHome: process.env.CODEX_HOME,
    leaked: Object.keys(process.env).filter((n) => /^(OPENAI|CODEX)_/.test(n) && n !== "CODEX_HOME"),
    catalog: JSON.parse(readFileSync(JSON.parse(value("model_catalog_json=")), "utf8")).models[0].shell_type,
  }) } });
  event({ type: "turn.completed", usage: { input_tokens: 11, cached_input_tokens: 4, output_tokens: 7, reasoning_output_tokens: 3 } });
});
