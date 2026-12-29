import { mayGo, type Choice, type HeldRun, type RunKind } from "@ainalyxr/core";

/**
 * One run while it is under way (decision 89): what it was confirmed for, what it spent, and
 * which of its calls are under way. Calls ask to be let out right before they are handed to the
 * model, after they had their place in the queue; once one is kept back, every later one is
 * too, so that a run stops cleanly and never skips ahead. A call already sent runs to its end.
 */
export class Run {
  private reported = 0;
  private estimated = 0;
  private readonly underWay = new Map<string, number>();
  private readonly done = new Set<string>();
  private readonly stopped = new Set<string>();
  /** When the limit first kept a call back; from then on nothing of this run leaves. */
  heldAt: string | null = null;

  constructor(
    readonly id: string,
    readonly kind: RunKind,
    readonly limit: number | null,
    private readonly targets: string[],
    readonly basis: string,
    readonly choice: Choice,
    readonly lang: string,
    readonly promptVersion: string,
    /** For a run about check points in groups: the points every group is asked (decision 90). */
    readonly points: readonly string[] | null = null,
    readonly preview?: string,
    private readonly material?: string,
  ) {}

  /** A summary in stages learns its later groups only as it goes. */
  add(target: string): void {
    if (!this.targets.includes(target)) this.targets.push(target);
  }

  has(target: string): boolean {
    return this.targets.includes(target);
  }

  /** Whether the call of a job may leave now; a call kept back is counted as not sent. */
  admit(job: string, target: string, tokens: number): boolean {
    if (this.heldAt === null && mayGo(this.limit, { reported: this.reported, estimated: this.estimated }, [...this.underWay.values()].reduce((n, x) => n + x, 0), tokens)) {
      this.underWay.set(job, tokens);
      return true;
    }
    this.heldAt ??= new Date().toISOString();
    this.stopped.add(target);
    return false;
  }

  /**
   * A call that left has ended. `used` is what the provider reported, or null when there was no
   * report; then its estimate is counted, as an estimate. `stored`: its result was kept.
   */
  settle(job: string, target: string, used: number | null, stored: boolean): void {
    const tokens = this.underWay.get(job);
    if (tokens === undefined) return;
    this.underWay.delete(job);
    if (used === null) this.estimated += tokens;
    else this.reported += used;
    if (stored) this.done.add(target);
  }

  /** Whether calls of the run are still under way. */
  get busy(): boolean {
    return this.underWay.size > 0;
  }

  /** The run as it is kept once the limit stopped it; null while nothing was kept back. */
  held(): HeldRun | null {
    if (this.heldAt === null || this.limit === null) return null;
    return {
      id: this.id, kind: this.kind, at: this.heldAt, limit: this.limit, targets: [...this.targets],
      done: this.targets.filter((t) => this.done.has(t)), stopped: this.targets.filter((t) => this.stopped.has(t)),
      spent: { reported: this.reported, estimated: this.estimated },
      basis: this.basis, ...(this.material ? { material: this.material } : {}), choice: this.choice, lang: this.lang, promptVersion: this.promptVersion,
      ...(this.points ? { points: [...this.points] } : {}),
    };
  }
}

/** A call the limit of its run kept back: nothing was sent, and it is no failure. */
export class LimitStop extends Error {}
