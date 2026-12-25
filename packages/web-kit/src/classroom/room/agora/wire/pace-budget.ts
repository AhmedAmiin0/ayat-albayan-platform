const WINDOW_MS = 1000;

/** Under Agora's own limits: 30 packets a second in the whole channel, 6 KB for one person. */
const PACKETS_MAX = 20;

/** The bytes one person may send in a second. */
export const SECOND_BYTES = 5 * 1024;

/** What was sent in the last second, and how long the next packet must wait. */
export function createBudget(now: () => number) {
  let spent: { at: number; size: number }[] = [];
  return {
    /** 0 = now; else ask again after so many ms, when the oldest packet leaves the second. */
    waitFor(size: number): number {
      const at = now();
      spent = spent.filter((sent) => at - sent.at < WINDOW_MS);
      const bytes = spent.reduce((sum, sent) => sum + sent.size, size);
      const fits = spent.length < PACKETS_MAX && bytes <= SECOND_BYTES;
      const [oldest] = spent;
      return fits || !oldest ? 0 : oldest.at + WINDOW_MS - at;
    },
    spend: (size: number): void => void spent.push({ at: now(), size }),
  };
}
