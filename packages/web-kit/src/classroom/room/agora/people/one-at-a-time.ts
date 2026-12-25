import type { OneAtATime } from './people.types';

/** Callers share one run; those who come after it asked share the next. */
export function oneAtATime(job: () => Promise<void>): OneAtATime {
  let running: Promise<void> | null = null;
  let queued: Promise<void> | null = null;
  let asked = false;

  const start = (): Promise<void> => {
    queued = null;
    asked = false;
    running = job().finally(() => {
      running = null;
    });
    return running;
  };
  return {
    run: () => {
      if (!running) return start();
      if (!asked) return running;
      queued ??= running.then(start);
      return queued;
    },
    asks: () => {
      asked = true;
    },
  };
}
