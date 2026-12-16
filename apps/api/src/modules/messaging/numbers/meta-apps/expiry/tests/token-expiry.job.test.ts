import { describe, expect, it, vi } from 'vitest';
import { TokenExpiryJob } from '@/modules/messaging/numbers/meta-apps/expiry';
import type { TokenExpiry } from '@/modules/messaging/numbers/meta-apps/expiry/token-expiry';

const NOW = new Date('2026-12-16T12:00:00Z');

describe('TokenExpiryJob', () => {
  it('runs one pass on the server clock it is given', async () => {
    const run = vi.fn(async () => 2);
    const job = new TokenExpiryJob({ run } as unknown as TokenExpiry);
    expect(await job.runOnce(NOW)).toBe(2);
    expect(run).toHaveBeenCalledWith(NOW);
  });

  it('a failing pass is logged and counted as none, never thrown', async () => {
    const run = vi.fn(async () => Promise.reject(new Error('db down')));
    const job = new TokenExpiryJob({ run } as unknown as TokenExpiry);
    expect(await job.runOnce(NOW)).toBe(0);
  });
});
