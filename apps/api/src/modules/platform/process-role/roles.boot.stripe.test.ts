import { afterEach, describe, expect, it, vi } from 'vitest';
import { bootIn } from './roles.boot.probe';

// AppModule mounts the Stripe module only when the flag stands before it is loaded.
vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('the package renewals on the real AppModule with FEATURE_STRIPE', () => {
  it('worker: the job starts its timer and beats under its own name', async () => {
    const { jobTimers, beats } = await bootIn('worker');
    expect(jobTimers.has('package-renewals')).toBe(true);
    expect(beats).toContainEqual(['package-renewals', 'PackageRenewalsJob']);
  }, 60_000);

  it('api: it starts nothing, so two copies never write to a family twice', async () => {
    const { jobTimers } = await bootIn('api');
    expect([...jobTimers.keys()]).toEqual([]);
  }, 60_000);
});
