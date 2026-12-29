import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { Application, Refusal } from "./application.js";
import { stopOnSignal } from "./programs.js";
import { S } from "./texts/index.js";

/**
 * Local service for one person. It holds the opened project and starts model calls, so
 * a web page in the same browser must not be able to reach it:
 *  - it listens on 127.0.0.1 only,
 *  - every API call needs the session cookie handed out with the page (SameSite=Strict,
 *    so another site cannot make the browser send it),
 *  - Host and Origin must name this service, which stops DNS rebinding and cross-site posts.
 */

const port = Number(process.env["AINALYXR_PORT"] ?? 4310);
const allowedHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
const session = randomBytes(24).toString("hex");
const uiDir = resolve(import.meta.dirname, "../../../build/ui/browser");
const application = await Application.create(process.env);

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".woff2": "font/woff2", ".map": "application/json",
};

function send(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  response.end(JSON.stringify(body));
}

async function body(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += (chunk as Buffer).length;
    if (size > 1_000_000) throw new Refusal(413, S().main.tooLarge);
    chunks.push(chunk as Buffer);
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>;
  } catch {
    throw new Refusal(400, S().main.badJson);
  }
}

async function page(path: string, response: ServerResponse): Promise<void> {
  const relative = normalize(path === "/" ? "index.html" : path.slice(1));
  if (relative.startsWith("..")) throw new Refusal(404, S().main.notFound);
  const data = await readFile(join(uiDir, relative)).catch(() => null);
  if (!data) throw new Refusal(404, S().main.notFound);
  const headers: Record<string, string> = { "content-type": types[extname(relative)] ?? "application/octet-stream" };
  if (relative === "index.html") headers["set-cookie"] = `ainalyxr=${session}; HttpOnly; SameSite=Strict; Path=/`;
  response.writeHead(200, headers);
  response.end(data);
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${port}`);
  void (async () => {
    if (!allowedHosts.has(request.headers.host ?? "")) throw new Refusal(403, S().main.unknownHost);
    if (!url.pathname.startsWith("/api/")) return await page(url.pathname, response);
    const origin = request.headers.origin;
    if (origin !== undefined && !allowedHosts.has(origin.replace(/^http:\/\//, ""))) throw new Refusal(403, S().main.foreignOrigin);
    if (!(request.headers.cookie ?? "").split(/;\s*/).includes(`ainalyxr=${session}`)) throw new Refusal(403, S().main.noSession);
    send(response, 200, await application.call(request.method ?? "GET", url.pathname, url.searchParams, await body(request)));
  })().catch((error: unknown) => {
    if (response.headersSent) return response.end();
    // Expected refusals (nothing sent, unknown file) reach the user as their message.
    send(response, error instanceof Refusal ? error.status : 400, { error: error instanceof Error ? error.message : String(error) });
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(S().main.listening(port, application.connectors.targets.client.model, application.connectors.targets.client.command));
});

// Ending the service ends what it started. The process then ends by the signal itself, so
// that whoever started it sees the same as before.
stopOnSignal(process, (signal) => {
  process.removeAllListeners(signal);
  process.kill(process.pid, signal);
}, () => {
  // No new call may start while the running ones are being stopped.
  server.close();
  server.closeAllConnections();
  const running = application.running();
  if (running > 0) console.log(S().main.ending(running));
});
