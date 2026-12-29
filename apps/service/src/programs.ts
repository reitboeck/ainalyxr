import type { ChildProcess } from "node:child_process";
import { S } from "./texts/index.js";

/**
 * Work outside this process that has not ended: started programs and requests to a local
 * server. A host that ends has to end them too, because a call that goes on after the window
 * is gone consumes budget for an answer nobody gets. The user can end each one before that.
 */
const active = new Set<(hard: boolean) => void>();

/**
 * Registers how to stop something; the returned function says that it has ended by itself.
 * `hard` asks to end it at once, without the time a program gets to end on its own.
 */
export function stoppable(stop: (hard: boolean) => void): () => void {
  active.add(stop);
  return () => void active.delete(stop);
}

/** The user's decision, not a failure. */
export class Cancelled extends Error {
  constructor(message = S().programs.cancelled) {
    super(message);
  }
}

const KILL_AFTER_MS = 3000;

/** Asks a program to end and, if it does not, ends it. What it still holds open is let go. */
function end(child: ChildProcess): void {
  const release = () => {
    child.stdout?.destroy();
    child.stderr?.destroy();
  };
  if (child.exitCode !== null || child.signalCode !== null) return release();
  child.kill();
  const timer = setTimeout(() => void child.kill("SIGKILL"), KILL_AFTER_MS);
  child.once("exit", () => {
    clearTimeout(timer);
    release();
  });
}

export function track<T extends ChildProcess>(child: T, signal?: AbortSignal): T {
  const stop = () => end(child);
  const gone = stoppable((hard) => (hard ? void child.kill("SIGKILL") : stop()));
  const ended = () => {
    gone();
    signal?.removeEventListener("abort", stop);
  };
  child.once("close", ended);
  child.once("error", ended);
  if (signal?.aborted) stop();
  else signal?.addEventListener("abort", stop, { once: true });
  return child;
}

/** Waits for something that cannot be stopped itself, but no longer than the user wants to. */
export function orCancelled<T>(work: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return work;
  return new Promise<T>((resolve, reject) => {
    const stop = () => reject(signal.reason as Error);
    if (signal.aborted) stop();
    signal.addEventListener("abort", stop, { once: true });
    work.then(resolve, reject).finally(() => signal.removeEventListener("abort", stop));
  });
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Stops everything and waits, so that a stopped call can still clean up (give memory back). */
export async function stopAll(limitMs = 5000): Promise<void> {
  for (const stop of [...active]) stop(false);
  const until = Date.now() + limitMs;
  do await wait(150); while (active.size > 0 && Date.now() < until);
}

/** Ends at once what has not ended yet: for a host that does not wait any longer. */
export function killAll(): void {
  for (const stop of [...active]) stop(true);
}

/** The signals that ask a host to end. A kill that cannot be caught is not among them. */
export const END_SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

/**
 * Lets a host end the way the desktop shell does: on a signal that asks it to end, everything
 * it started is stopped first, and only then `end` is called with that signal. Without this a
 * host that is ended alone (a plain `kill`, a process manager) leaves its client running, and
 * a model it loaded stays in memory. A terminal's Ctrl+C hid that, because the terminal sends
 * the signal to the started programs too.
 *
 * A second signal does not wait: whoever asks twice wants out now. What still runs is then
 * ended at once, so that it is not left behind; a model that was loaded for a call is not
 * given back in that case. Nothing here helps against a kill that cannot be caught, or a crash.
 */
export function stopOnSignal(
  source: { on(signal: NodeJS.Signals, listener: () => void): unknown },
  end: (signal: NodeJS.Signals) => void,
  before: () => void = () => undefined,
  stop: () => Promise<void> = stopAll,
  now: () => void = killAll,
): void {
  let stopping = false;
  for (const signal of END_SIGNALS) {
    source.on(signal, () => {
      if (stopping) {
        now();
        return end(signal);
      }
      stopping = true;
      before();
      void stop().catch(() => undefined).then(() => end(signal));
    });
  }
}
