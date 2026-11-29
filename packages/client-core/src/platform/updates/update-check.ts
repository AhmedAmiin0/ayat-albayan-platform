import type {
  DueInput,
  UpdateChecker,
  UpdateCheckerOptions,
  UpdateFetch,
} from './update-check.types';

/** Expo's own check runs at launch; this one only follows the app back to the foreground. */
export const CHECK_INTERVAL_MS = 10 * 60_000;

/** A clock that went back counts as due, so a wrong device clock cannot stop the checks. */
export function isCheckDue({ lastAt, now }: DueInput): boolean {
  const elapsed = lastAt === null ? CHECK_INTERVAL_MS : now - lastAt;
  return elapsed >= CHECK_INTERVAL_MS || elapsed < 0;
}

export function createUpdateChecker({ source, now }: UpdateCheckerOptions): UpdateChecker {
  let lastAt: number | null = null;
  let busy = false;
  let ready = false;

  const fetchQuietly = async (): Promise<UpdateFetch> => {
    try {
      return await source.fetchIfAvailable();
    } catch {
      return 'none';
    }
  };

  return {
    async onActive() {
      const skip = ready || busy || !isCheckDue({ lastAt, now: now() });
      if (skip) return ready;
      busy = true;
      lastAt = now();
      ready = (await fetchQuietly()) === 'ready';
      busy = false;
      return ready;
    },
  };
}
