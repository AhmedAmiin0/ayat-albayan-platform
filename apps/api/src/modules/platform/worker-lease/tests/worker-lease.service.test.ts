import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { jobGate } from '@/config/role/background-job';
import type { WorkerLeaseRepo } from '@/modules/platform/worker-lease/worker-lease.repo';
import { WorkerLease } from '@/modules/platform/worker-lease/worker-lease.service';

function leaseWith(held: boolean) {
  const repo = {
    take: vi.fn<(holder: string, ttlMs: number) => Promise<boolean>>(async () => held),
    release: vi.fn<(holder: string) => Promise<void>>(async () => undefined),
  };
  return { lease: new WorkerLease(repo as unknown as WorkerLeaseRepo), repo };
}

/** A job's hooks as the gate gets them; counts its runs. */
function fakeJob() {
  const job = { started: 0, stopped: 0 };
  const hooks = {
    start: () => {
      job.started += 1;
    },
    stop: () => {
      job.stopped += 1;
    },
  };
  return { job, hooks };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
});

afterEach(() => {
  jobGate.reset();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('WorkerLease (Nest lifecycle)', () => {
  it('worker: the lease is taken before any job boots, so the jobs start with the app', async () => {
    vi.stubEnv('APP_ROLE', 'worker');
    const { lease, repo } = leaseWith(true);
    await lease.onModuleInit();
    const { job, hooks } = fakeJob();
    jobGate.add(job, hooks);
    expect(job.started).toBe(1);
    expect(repo.take).toHaveBeenCalledWith(expect.stringMatching(/^[0-9a-f-]{36}$/), 15_000);
  });

  it('SIGTERM: the jobs end first (Nest order), then the lease goes back for the same holder', async () => {
    vi.stubEnv('APP_ROLE', 'worker');
    const { lease, repo } = leaseWith(true);
    await lease.onModuleInit();
    const { job, hooks } = fakeJob();
    jobGate.add(job, hooks);
    lease.onModuleDestroy();
    await jobGate.end(job);
    expect(repo.release).not.toHaveBeenCalled();
    await lease.onApplicationShutdown();
    expect(job.stopped).toBe(1);
    expect(repo.release).toHaveBeenCalledWith(repo.take.mock.calls[0]?.[0]);
    expect(jobGate.isOpen).toBe(false);
  });

  it('worker while another holds it: no job starts', async () => {
    vi.stubEnv('APP_ROLE', 'worker');
    const { lease } = leaseWith(false);
    await lease.onModuleInit();
    const { job, hooks } = fakeJob();
    jobGate.add(job, hooks);
    expect(job.started).toBe(0);
    await lease.onApplicationShutdown();
  });

  it('all and api never ask for the lease nor release it (no database at their boot)', async () => {
    for (const role of ['all', 'api']) {
      vi.stubEnv('APP_ROLE', role);
      const { lease, repo } = leaseWith(true);
      await lease.onModuleInit();
      lease.onModuleDestroy();
      await lease.onApplicationShutdown();
      expect([repo.take.mock.calls.length, repo.release.mock.calls.length]).toEqual([0, 0]);
    }
  });
});
