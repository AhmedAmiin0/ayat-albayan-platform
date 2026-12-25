import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GivenUpAlerts } from '@/modules/platform/health/jobs/given-up/given-up-alerts';
import {
  GIVEN_UP_EVERY_MS,
  GIVEN_UP_FIRST_MS,
  GivenUpJob,
} from '@/modules/platform/health/jobs/given-up/given-up.job';

const BOOT = new Date('2026-11-23T08:00:00Z');

describe('GivenUpJob', () => {
  beforeEach(() => vi.useFakeTimers({ now: BOOT }));
  afterEach(() => vi.useRealTimers());

  it('looks 45 s after boot, then every 15 minutes, and not after a stop', async () => {
    const check = vi.fn<GivenUpAlerts['check']>().mockResolvedValue(undefined);
    const job = new GivenUpJob({ check } as unknown as GivenUpAlerts);
    expect([GIVEN_UP_FIRST_MS, GIVEN_UP_EVERY_MS]).toEqual([45_000, 900_000]);
    job.onApplicationBootstrap();
    await vi.advanceTimersByTimeAsync(GIVEN_UP_FIRST_MS - 1);
    expect(check).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(check.mock.calls).toEqual([[new Date('2026-11-23T08:00:45Z')]]);
    await vi.advanceTimersByTimeAsync(GIVEN_UP_EVERY_MS - GIVEN_UP_FIRST_MS);
    expect(check).toHaveBeenCalledTimes(2);
    await job.beforeApplicationShutdown();
    await vi.advanceTimersByTimeAsync(GIVEN_UP_EVERY_MS * 2);
    expect(check).toHaveBeenCalledTimes(2);
  });
});
