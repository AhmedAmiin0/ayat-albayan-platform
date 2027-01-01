interface Timers<Handle> {
  setTimeout: (run: () => void, ms: number) => Handle;
  clearTimeout: (handle: Handle) => void;
}

/** LiveKit's waits for an answer (ping, publication, negotiation); its retry delays are shorter. */
const DEADLINE_MS = 10_000;
const STEP_MS = 1_000;

/**
 * React Native stops an app's timers while Android shows another window over it (the screen share's
 * permission box, another app), so LiveKit sends no ping meanwhile. A plain 15 s deadline for the
 * answer is then over on the way back and drops a healthy connection. A deadline here runs in steps
 * that stop with the other timers, so only the time the app is awake counts.
 */
export function awakeDeadlines<Handle>(timers: Timers<Handle>): Timers<Handle> {
  // Taken now: the result replaces these on the very same object.
  const { setTimeout: start, clearTimeout: stop } = timers;
  const steps = new Map<Handle, Handle>();
  const deadline = (run: () => void, ms: number): Handle => {
    let left = ms - STEP_MS;
    const last = () => {
      steps.delete(handle);
      run();
    };
    const next = () => {
      const wait = Math.min(left, STEP_MS);
      left -= wait;
      steps.set(handle, start(left > 0 ? next : last, wait));
    };
    const handle = start(next, STEP_MS);
    return handle;
  };
  return {
    setTimeout: (run, ms) => (ms < DEADLINE_MS ? start(run, ms) : deadline(run, ms)),
    clearTimeout: (handle) => {
      stop(steps.get(handle) ?? handle);
      steps.delete(handle);
    },
  };
}
