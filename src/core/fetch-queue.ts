export class TimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TimeoutError";
  }
}

export const withTimeout = <T>(
  promise: Promise<T>,
  timeoutMs: number,
  context: string
): Promise<T> => {
  let handle: number | undefined;
  const timeout = new Promise<never>((_, reject) => {
    handle = window.setTimeout(
      () => reject(new TimeoutError(`${context} timed out after ${timeoutMs} ms`)),
      timeoutMs
    );
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (handle !== undefined) {
      window.clearTimeout(handle);
    }
  }) as Promise<T>;
};

const DEFAULT_DELAY_MS = 500;

interface QueueEntry {
  inFlight: boolean;
  queued: boolean;
  /** Delay the collapsed rerun is owed; the most recent request sets it. */
  queuedDelay?: number;
  timeout?: number;
}

/**
 * Debounces and serializes the loads of one target.
 *
 * While a request is running, further requests are collapsed into a single
 * queued rerun. While the dashboard is hidden, requests are parked and replayed
 * once it becomes visible again.
 */
export class FetchQueue<K extends string> {
  private readonly _entries = new Map<K, QueueEntry>();
  private readonly _parked = new Set<K>();

  constructor(
    private readonly _isActive: () => boolean,
    private readonly _run: (key: K) => Promise<void>
  ) {}

  public schedule(key: K, delayMs: number = DEFAULT_DELAY_MS): void {
    const entry = this._entry(key);

    if (!this._isActive()) {
      this._clearTimer(entry);
      entry.queued = true;
      entry.queuedDelay = delayMs;
      this._parked.add(key);
      return;
    }

    if (entry.inFlight) {
      this._clearTimer(entry);
      entry.queued = true;
      // The rerun keeps the delay it was asked for. A retry scheduled from
      // inside a failing run would otherwise collapse onto the default and
      // hammer a recorder that is already not answering, and a range change
      // arriving later would still get its own, shorter delay back.
      entry.queuedDelay = delayMs;
      return;
    }

    this._clearTimer(entry);
    entry.timeout = window.setTimeout(() => {
      entry.timeout = undefined;
      if (!this._isActive()) {
        entry.queued = true;
        this._parked.add(key);
        return;
      }
      void this._execute(key, entry);
    }, delayMs);
  }

  /**
   * Repeats a failed load, unless one is waiting already. That one was asked for
   * by something newer, such as another range, and must not be put off.
   */
  public retry(key: K, delayMs: number): void {
    const entry = this._entry(key);
    if (entry.queued || entry.timeout !== undefined) {
      return;
    }
    this.schedule(key, delayMs);
  }

  public isRunning(key: K): boolean {
    return this._entry(key).inFlight;
  }

  /** Keys that were requested while the queue was inactive. */
  public takeParked(): K[] {
    const parked = Array.from(this._parked);
    this._parked.clear();
    return parked;
  }

  public pause(): void {
    this._entries.forEach((entry) => this._clearTimer(entry));
  }

  public dispose(): void {
    this._entries.forEach((entry) => {
      this._clearTimer(entry);
      entry.inFlight = false;
      entry.queued = false;
      entry.queuedDelay = undefined;
    });
    this._parked.clear();
  }

  private async _execute(key: K, entry: QueueEntry): Promise<void> {
    entry.inFlight = true;
    entry.queued = false;
    entry.queuedDelay = undefined;
    try {
      await this._run(key);
    } finally {
      entry.inFlight = false;
      if (entry.queued) {
        const delay = entry.queuedDelay;
        entry.queued = false;
        entry.queuedDelay = undefined;
        this.schedule(key, delay);
      }
    }
  }

  private _entry(key: K): QueueEntry {
    let entry = this._entries.get(key);
    if (!entry) {
      entry = { inFlight: false, queued: false };
      this._entries.set(key, entry);
    }
    return entry;
  }

  private _clearTimer(entry: QueueEntry): void {
    if (entry.timeout) {
      window.clearTimeout(entry.timeout);
      entry.timeout = undefined;
    }
  }
}
