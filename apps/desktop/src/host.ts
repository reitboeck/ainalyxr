import { Application } from "@ainalyxr/service/application";
import { stopAll } from "@ainalyxr/service/programs";
import type { CallAnswer, FromHost, ToHost } from "./contract.js";

/**
 * The service without a web server, in a process of its own: reading and hashing a large
 * project must not stop the window, and no port is open.
 */
const application = Application.create(process.env);

async function answer(message: ToHost): Promise<CallAnswer> {
  try {
    const app = await application;
    if (message.kind === "running") return { ok: true, data: app.running() };
    if (message.kind === "stop") {
      await stopAll();
      return { ok: true, data: null };
    }
    const url = new URL(message.request.path, "http://host");
    return { ok: true, data: await app.call(message.request.method, url.pathname, url.searchParams, message.request.body ?? {}) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

process.parentPort.on("message", (event) => {
  const message = event.data as ToHost;
  void answer(message).then((result) => process.parentPort.postMessage({ id: message.id, answer: result } satisfies FromHost));
});
