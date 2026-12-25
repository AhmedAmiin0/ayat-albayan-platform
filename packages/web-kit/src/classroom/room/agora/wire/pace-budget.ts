const WINDOW_MS = 1000;

/** Agora's limit for the whole channel, whoever sends. */
const CHANNEL_PACKETS = 30;

/** Alone, the rest is left to whoever comes next; hardly ever do more than three write at once. */
const PACKETS_MAX = 20;
const PACKETS_MIN = 10;

const shareOf = (writers: number): number =>
  Math.max(PACKETS_MIN, Math.min(PACKETS_MAX, Math.floor(CHANNEL_PACKETS / writers)));

/** The bytes one person may send in a second, under Agora's 6 KB. */
const SECOND_BYTES = 5 * 1024;

/** What was sent in the last second, and how long the next packet must wait. */
export function createBudget(now: () => number, writers: () => number) {
  let spent: { at: number; size: number }[] = [];
  return {
    /** 0 = now; else ask again after so many ms, when the oldest packet leaves the second. */
    waitFor(size: number): number {
      const at = now();
      spent = spent.filter((sent) => at - sent.at < WINDOW_MS);
      const bytes = spent.reduce((sum, sent) => sum + sent.size, size);
      const fits = spent.length < shareOf(writers()) && bytes <= SECOND_BYTES;
      const [oldest] = spent;
      return fits || !oldest ? 0 : oldest.at + WINDOW_MS - at;
    },
    spend: (size: number): void => void spent.push({ at: now(), size }),
  };
}
