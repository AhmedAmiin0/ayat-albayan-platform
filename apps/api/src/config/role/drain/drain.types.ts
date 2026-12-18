/** Set when the stop begins; the load balancer's check reads it (lb-check.ts). */
export interface DrainState {
  draining: boolean;
}

/** The stop sequence's outside world: the process in enable-drain.ts, fakes in tests. */
export interface StopDeps {
  state: DrainState;
  drainMs: number;
  /** Resolves after `ms`, or as soon as `cut` aborts. */
  wait: (ms: number, cut: AbortSignal) => Promise<void>;
  /** app.close(): every Nest shutdown hook, in Nest's order, with the HTTP server among them. */
  close: () => Promise<void>;
  exit: (code: number) => void;
  /** Calls `onSignal` on every stop signal for the life of the process, never only once. */
  listen: (onSignal: () => void) => void;
}
