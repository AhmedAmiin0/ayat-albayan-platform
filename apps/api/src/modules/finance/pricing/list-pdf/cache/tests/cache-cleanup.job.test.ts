import { afterEach, describe, expect, it, vi } from 'vitest';
import { PriceListPdfCacheJob } from '@/modules/finance/pricing/list-pdf/cache/cache-cleanup.job';
import type { PriceListPdfCacheCleanup } from '@/modules/finance/pricing/list-pdf/cache/cache-cleanup';

const DAY_MS = 86_400_000;

describe('PriceListPdfCacheJob', () => {
  afterEach(() => vi.useRealTimers());

  it('first runs 40 minutes after boot, then daily', async () => {
    vi.useFakeTimers();
    const purge = vi.fn(async () => 0);
    const job = new PriceListPdfCacheJob({ purge } as unknown as PriceListPdfCacheCleanup);
    job.onApplicationBootstrap();
    await vi.advanceTimersByTimeAsync(39 * 60_000);
    expect(purge).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(purge).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(DAY_MS);
    expect(purge).toHaveBeenCalledTimes(2);
    await job.beforeApplicationShutdown();
  });

  it('a failed run is logged, never thrown', async () => {
    const purge = vi.fn(async () => Promise.reject(new Error('storage down')));
    const job = new PriceListPdfCacheJob({ purge } as unknown as PriceListPdfCacheCleanup);
    await expect(job.runOnce(new Date())).resolves.toBe(0);
  });
});
