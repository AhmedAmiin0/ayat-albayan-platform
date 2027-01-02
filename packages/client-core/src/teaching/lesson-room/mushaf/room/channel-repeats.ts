import type { Repeats, Throttled } from './channel-repeats.types';

/**
 * Right after a LiveKit full reconnect the data channel can lose what is sent without an error
 * (livekit-client 2.22 buffers sends during attemptReconnect and replays them only after a
 * resume), so a leader sends its page again this long after connecting or someone joining.
 */
const REPEAT_AFTER_MS: readonly number[] = [3000, 10_000];

/** At most one ask for a missing page in this window, however many messages arrive together. */
const ASK_GAP_MS = 3000;

type Timer = ReturnType<typeof setTimeout>;

/** Runs `run` after each of `after`; arming again starts the round over. */
export function repeater(run: () => void, after = REPEAT_AFTER_MS): Repeats {
  let timers: Timer[] = [];
  const stop = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
  const arm = () => {
    stop();
    timers = after.map((ms) => setTimeout(run, ms));
  };
  return { arm, stop };
}

/** Runs `run` at once, then not again until ASK_GAP_MS has passed. */
export function throttled(run: () => void): Throttled {
  let timer: Timer | null = null;
  const fire = () => {
    if (timer !== null) return;
    run();
    timer = setTimeout(() => void (timer = null), ASK_GAP_MS);
  };
  const stop = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  return { fire, stop };
}
