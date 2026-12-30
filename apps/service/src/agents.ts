import { execFile } from "node:child_process";
import { access, constants, realpath, stat } from "node:fs/promises";
import { delimiter, join } from "node:path";
import { codexSignIn, codexVersion } from "./codex.js";
import { windowsScript } from "./client.js";
import type { Provider } from "@ainalyxr/core";
import type { Targets } from "./connectors.js";
import { LmStudioRefused, lmStudioModels } from "./lmstudio.js";
import { S } from "./texts/index.js";

/**
 * Which agents exist on this machine. Found, signed in and usable by ainalyxr are three
 * different things and are reported apart.
 *
 * Only what ainalyxr itself can call is asked, and only for version, sign-in and models; no
 * model is called. Other agents are looked up as files and never started: a start can install
 * updates or call home. Of the sign-in state only the kind of sign-in, provider
 * and plan are kept, never an address, an organisation or a token.
 */

export interface SignIn { readonly signedIn: boolean; readonly method: string | null; readonly provider: string | null; readonly plan: string | null }

export interface AgentInfo {
  readonly id: string;
  readonly name: string;
  readonly path: string;
  /** null: not asked, or not readable. */
  readonly version: string | null;
  /** null: not asked, or the client's answer could not be read. */
  readonly signIn: SignIn | null;
  /** ainalyxr can make calls through this one. */
  readonly used: boolean;
  /** Whose calls go through it; null for what is only listed. */
  readonly provider: Provider | null;
  readonly note: string;
  /** How the user signs in, when the program says that nobody is. */
  readonly signInHint: string | null;
}

interface Known { readonly id: string; readonly name: string; readonly commands: readonly string[]; readonly places: readonly string[] }

function knownAgents(home: string, platform: NodeJS.Platform): Known[] {
  const mac = platform === "darwin";
  return [
    { id: "codex", name: "Codex", commands: ["codex"], places: mac ? ["/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex"] : [] },
    { id: "lmstudio", name: "LM Studio", commands: ["lms"], places: [join(home, ".lmstudio/bin/lms")] },
    { id: "ollama", name: "Ollama", commands: ["ollama"], places: [] },
    { id: "hermes", name: "Hermes", commands: ["hermes"], places: [join(home, ".local/bin/hermes")] },
    { id: "junie", name: "Junie", commands: ["junie"], places: [join(home, ".local/bin/junie")] },
    { id: "cursor", name: "Cursor Agent", commands: ["cursor-agent"], places: [join(home, ".local/bin/cursor-agent")] },
    { id: "gemini", name: "Gemini CLI", commands: ["gemini"], places: [] },
    { id: "opencode", name: "OpenCode", commands: ["opencode"], places: [] },
    { id: "copilot", name: "Copilot CLI", commands: ["copilot"], places: [] },
  ];
}

export interface Machine { readonly path: string; readonly home: string; readonly platform: NodeJS.Platform; readonly codexScript?: string }

/** Every installation of a command in search order; two names of one file count once. */
export async function installations(commands: readonly string[], places: readonly string[], machine: Machine): Promise<string[]> {
  const suffixes = machine.platform === "win32" ? [".exe", ".cmd", ".bat", ".ps1", ""] : [""];
  const dirs = machine.path.split(delimiter).map(dir => machine.platform === "win32" ? dir.replace(/^"(.+)"$/, "$1") : dir).filter(Boolean);
  const candidates = [...dirs.flatMap((dir) => commands.flatMap((c) => suffixes.map((s) => join(dir, c + s)))), ...places];
  const found = new Map<string, string>();
  for (const candidate of candidates) {
    const usable = await access(candidate, constants.X_OK).then(() => true, () => false);
    if (!usable || !await stat(candidate).then(info => info.isFile(), () => false)) continue;
    const real = await realpath(candidate).catch(() => candidate);
    if (!found.has(real)) found.set(real, candidate);
  }
  return [...found.values()];
}

/** Standard output whatever the exit code: a signed-out client may report that as a failure. */
function ask(command: string, args: readonly string[], signal?: AbortSignal): Promise<string> {
  return new Promise((resolve) => {
    const child = execFile(command, args, { timeout: 15_000, windowsHide: true, ...(signal ? { signal } : {}) }, (_error, stdout) => resolve(String(stdout ?? "")));
    child.stdin?.on("error", () => undefined);
    child.stdin?.end();
  });
}

export function readVersion(output: string): string | null {
  return /\b\d+\.\d+\.\d+\b/.exec(output)?.[0] ?? null;
}

export function readSignIn(output: string): SignIn | null {
  let raw: unknown;
  try {
    raw = JSON.parse(output);
  } catch {
    return null;
  }
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r["loggedIn"] !== "boolean") return null;
  const word = (key: string) => (typeof r[key] === "string" ? r[key] : null);
  return { signedIn: r["loggedIn"], method: word("authMethod"), provider: word("apiProvider"), plan: word("subscriptionType") };
}

/** Discovery also lists shims. Direct process calls never go through a command interpreter. */
const direct = (machine: Machine, path: string) => machine.platform !== "win32" || /\.exe$/i.test(path);

export async function findClaude(machine: Machine): Promise<string | null> {
  return (await installations(["claude"], [], machine)).find(path => direct(machine, path)) ?? null;
}

export async function findCodex(machine: Machine): Promise<string | null> {
  const known = knownAgents(machine.home, machine.platform).find((k) => k.id === "codex");
  return known ? (await installations(known.commands, known.places, machine)).find(path => direct(machine, path)) ?? null : null;
}

const quoted = (text: string) => `"${text}"`;

/** Text for the user only. Never copy arbitrary client arguments into a login command. */
export function loginHint(platform: NodeJS.Platform, command: string, args: readonly string[], home?: string): string | null {
  const action = home === undefined ? "auth login" : "login";
  if (platform !== "win32") return (home === undefined ? "" : `CODEX_HOME=${quoted(home)} `) + quoted(command) + " " + action;
  if (args.length && (args.length !== 1 || !/\.[cm]?js$/i.test(args[0]!))) return null;
  const literal = (text: string) => "'" + text.replaceAll("'", "''") + "'";
  const call = "& " + [command, ...args].map(literal).join(" ") + " " + action;
  if (home === undefined) return call;
  // Keep the sign-in local to this client even when the terminal is reused.
  return `& { $old = $env:CODEX_HOME; try { $env:CODEX_HOME = ${literal(home)}; ${call} } finally { $env:CODEX_HOME = $old } }`;
}

async function codexAgent(targets: Targets, platform: NodeJS.Platform): Promise<AgentInfo[]> {
  const codex = targets.codex;
  if (!codex) return [];
  const [version, signIn] = await Promise.all([codexVersion(codex).catch(() => null), codexSignIn(codex).catch(() => null)]);
  return [{
    id: "codex", name: "Codex", path: codex.command, version, signIn, used: true, provider: "codex",
    note: S().agents.codex,
    signInHint: loginHint(platform, codex.command, codex.leadingArgs ?? [], codex.home),
  }];
}

async function lmStudioAgent(targets: Targets, found: string | null): Promise<AgentInfo[]> {
  const options = targets.lmstudio;
  if (!options) return [];
  const state = await lmStudioModels(options).then((models) => ({ models: models.length, error: null }), (error: unknown) => ({ models: 0, error }));
  if (state.error !== null && found === null) return [];
  const refused = state.error instanceof LmStudioRefused ? state.error.message : S().agents.lmStudioSilent;
  return [{
    id: "lmstudio", name: "LM Studio", path: found ?? options.base, version: null, signIn: null, used: state.error === null, provider: "lmstudio",
    note: state.error === null ? S().agents.lmStudio(options.base, state.models) : refused, signInHint: null,
  }];
}

export async function detectAgents(targets: Targets, machine: Machine): Promise<AgentInfo[]> {
  const { client } = targets;
  const lead = client.leadingArgs ?? [];
  const known = knownAgents(machine.home, machine.platform);
  const lms = known.find((k) => k.id === "lmstudio");
  const others = await installations(["claude"], [], machine);
  const blocked = machine.platform === "win32" && windowsScript(client.command);
  const own = client.windowsExecutable !== undefined ? client.windowsExecutable
    : client.command === "claude" ? others.find(path => direct(machine, path)) ?? null : client.command;
  const command = machine.platform !== "win32" ? client.command : blocked ? null : own;
  const [version, status, codex, lmStudio] = await Promise.all([
    command ? ask(command, [...lead, "--version"], client.signal) : "",
    command ? ask(command, [...lead, "auth", "status"], client.signal) : "",
    codexAgent(targets, machine.platform),
    (lms ? installations(lms.commands, lms.places, machine) : Promise.resolve([])).then((paths) => lmStudioAgent(targets, paths[0] ?? null)),
  ]);
  // What was cancelled did not answer; that must not read as "not there".
  client.signal?.throwIfAborted();
  const answered = version !== "" || status !== "";
  const agents: AgentInfo[] = blocked || (own === null && !answered) ? [] : [{
    id: "claude", name: client.command === "claude" ? "Claude Code" : S().agents.ownClient, path: own ?? client.command,
    // With the full path: in a terminal, "claude" may find another installation than the one ainalyxr calls.
    version: readVersion(version), signIn: readSignIn(status), used: true, provider: "claude", note: S().agents.connected,
    signInHint: loginHint(machine.platform, own ?? client.command, lead),
  }];
  const further = (id: string, name: string, path: string, note: string): AgentInfo =>
    ({ id, name, path, version: null, signIn: null, used: false, provider: null, note, signInHint: null });
  if (blocked) agents.push(further("claude", "Claude Code", client.command, S().agents.windowsScript));
  if (machine.codexScript) agents.push(further("codex", "Codex", machine.codexScript, S().agents.windowsScript));
  for (const path of others) if (path !== own) agents.push(further("claude", "Claude Code", path,
    direct(machine, path) ? S().agents.further : S().agents.windowsScript));
  agents.push(...codex, ...lmStudio);
  for (const one of known) {
    for (const path of await installations(one.commands, one.places, machine)) {
      if (agents.some((a) => a.path === path)) continue;
      const listed = agents.some((a) => a.id === one.id);
      const script = one.id === "codex" && !direct(machine, path);
      agents.push(further(one.id, one.name, path, script ? S().agents.windowsScript : listed ? S().agents.further : S().agents.notConnected));
    }
  }
  return agents;
}
