/** Each catch-up re-reads the last day once an hour per number; the runs between read less. */
export const DAY_READ_EVERY_MS = 60 * 60_000;
/** A quick run starts this long before the newest stored message (Kapso's late stamps). */
export const QUICK_OVERLAP_MS = 15 * 60_000;

/**
 * A quick run's start: the newest stored message less the overlap, but never further back than
 * the last day read could have missed (an hour and the overlap): that read covers older gaps.
 */
export function quickSince(newest: Date | null, now: Date): Date {
  const reach = now.getTime() - DAY_READ_EVERY_MS - QUICK_OVERLAP_MS;
  const fromNewest = newest ? newest.getTime() - QUICK_OVERLAP_MS : reach;
  return new Date(Math.max(fromNewest, reach));
}

/**
 * When each number last finished a day read, in this process: a restart or a failed read makes
 * the next run a day read again.
 */
export class DayReads {
  private readonly at = new Map<string, number>();

  due(key: string, now: Date): boolean {
    const last = this.at.get(key);
    return last === undefined || now.getTime() - last >= DAY_READ_EVERY_MS;
  }

  done(key: string, now: Date): void {
    this.at.set(key, now.getTime());
  }
}
