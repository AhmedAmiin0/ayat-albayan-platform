import { afterEach, describe, expect, it, vi } from 'vitest';
import { beatAfter } from '@/common/jobs/testing/beat-after.test-util';
import { GoogleSyncJob } from '@/modules/platform/google-sync/sync/google-sync.job';
import type { GoogleItemsRepo } from '@/modules/platform/google-sync/sync/google-items.repo';
import type { GoogleSyncProcessor } from '@/modules/platform/google-sync/sync/google-sync.processor';

const FIRST_MS = 45_000;

const jobWith = (runOnce: () => Promise<unknown>, reconcile = async () => 0) =>
  new GoogleSyncJob(
    { runOnce } as unknown as GoogleSyncProcessor,
    { reconcile } as unknown as GoogleItemsRepo,
  );

afterEach(() => vi.useRealTimers());

describe('what the heartbeat says of a Google pass', () => {
  it('a pass that broke off is no success', async () => {
    const beat = await beatAfter(jobWith(async () => Promise.reject(new Error('db down'))), FIRST_MS);
    expect(beat).toMatchObject({ lastOkAt: null, lastError: expect.stringContaining('db down') });
  });

  it('a pass with items that wait for another try is one', async () => {
    const beat = await beatAfter(jobWith(async () => ({ claimed: 2, retried: 2 })), FIRST_MS);
    expect(beat).toMatchObject({ lastOkAt: expect.any(Number), lastError: null });
  });

  it('a nightly look at the window that failed shows as the last error', async () => {
    vi.useFakeTimers({ now: new Date('2026-11-25T01:59:00Z') });
    const job = jobWith(
      async () => ({ claimed: 0 }),
      async () => Promise.reject(new Error('window unread')),
    );
    const beat = await beatAfter(job, 61_000);
    expect(beat?.lastError).toContain('window unread');
  });
});
