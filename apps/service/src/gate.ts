/**
 * How many calls go to a model at the same time (decision 56). Confirming several parts
 * at once used to hand them all over together; now at most this many run and the rest wait in
 * the order they came. One gate serves every project and every kind of call of the service.
 */
export const MODEL_CALLS_AT_ONCE = 2;

interface Waiting { go: () => void; place: (n: number) => void; told: number }

export class Gate {
  private running = 0;
  private readonly queue: Waiting[] = [];

  constructor(readonly size: number = MODEL_CALLS_AT_ONCE) {}

  /**
   * Waits for a free place and returns the function that gives it back; call that exactly once.
   * `place` hears the position in the queue (1 = next) while waiting, and 0 once it may go.
   * Aborting the signal while waiting leaves the queue and rejects with the signal's reason; a
   * place already taken is not affected by a later abort.
   */
  enter(signal: AbortSignal | undefined, place: (n: number) => void = () => undefined): Promise<() => void> {
    if (signal?.aborted) return Promise.reject(signal.reason instanceof Error ? signal.reason : new Error("aborted"));
    let left = false;
    const leave = () => {
      if (left) return;
      left = true;
      this.running -= 1;
      this.next();
    };
    if (this.running < this.size && this.queue.length === 0) {
      this.running += 1;
      place(0);
      return Promise.resolve(leave);
    }
    return new Promise((resolve, reject) => {
      const me: Waiting = {
        go: () => { signal?.removeEventListener("abort", onAbort); this.running += 1; place(0); resolve(leave); },
        place,
        told: -1,
      };
      const onAbort = () => {
        const i = this.queue.indexOf(me);
        if (i >= 0) this.queue.splice(i, 1);
        this.tell();
        reject(signal?.reason instanceof Error ? signal.reason : new Error("aborted"));
      };
      signal?.addEventListener("abort", onAbort, { once: true });
      this.queue.push(me);
      this.tell();
    });
  }

  /** How many calls run and wait now. */
  get state(): { running: number; waiting: number } {
    return { running: this.running, waiting: this.queue.length };
  }

  private next(): void {
    while (this.running < this.size && this.queue.length > 0) this.queue.shift()?.go();
    this.tell();
  }

  private tell(): void {
    // Only a place that changed is told.
    this.queue.forEach((w, i) => { if (w.told !== i + 1) { w.told = i + 1; w.place(i + 1); } });
  }
}
