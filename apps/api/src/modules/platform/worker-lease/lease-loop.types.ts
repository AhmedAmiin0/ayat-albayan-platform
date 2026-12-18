/** The worker lease's timing, in ms (docs/09 «Worker handover»). */
export interface LeaseTiming {
  /** A lease nobody renews ends after this: a worker killed without letting go blocks no longer. */
  ttlMs: number;
  /** The holder renews this often. */
  renewMs: number;
  /** A worker without the lease asks this often: the longest the jobs wait after a release. */
  waitMs: number;
  /** The holder stops starting passes this long before the database could give the lease away. */
  marginMs: number;
}

export interface LeaseLoopOptions {
  /** Takes or renews it: true = held, false = another worker holds it; rejects = no answer. */
  take: () => Promise<boolean>;
  /** Lets it go, only if it is still this process's. */
  release: () => Promise<void>;
  /** Where the jobs start and stop (jobGate). */
  gate: { open: () => Promise<void>; close: () => Promise<void> };
  timing: LeaseTiming;
}
