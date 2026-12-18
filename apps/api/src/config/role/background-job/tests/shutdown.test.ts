import { afterEach, describe, expect, it, vi } from 'vitest';
import { BackgroundJob } from '@/config/role/background-job/background-job';
import { jobGate } from '@/config/role/background-job/job-gate';

@BackgroundJob({ name: 'test-shutdown' })
class StoppingJob {
  booted = 0;
  stopped = 0;
  onApplicationBootstrap(): void {
    this.booted += 1;
  }
  beforeApplicationShutdown(): Promise<void> {
    this.stopped += 1;
    return Promise.resolve();
  }
}

@BackgroundJob({ name: 'test-no-shutdown' })
class PlainJob {
  /** Added by @BackgroundJob. */
  declare beforeApplicationShutdown: () => Promise<unknown>;
  booted = 0;
  onApplicationBootstrap(): void {
    this.booted += 1;
  }
}

afterEach(() => {
  jobGate.reset();
  vi.unstubAllEnvs();
});

describe('@BackgroundJob: shutdown follows the role (BE-14)', () => {
  it('all: beforeApplicationShutdown runs the job’s own stop', async () => {
    const job = new StoppingJob();
    await job.beforeApplicationShutdown();
    expect(job.stopped).toBe(1);
  });

  it('worker holding the lease: a started job’s own stop runs', async () => {
    vi.stubEnv('APP_ROLE', 'worker');
    await jobGate.open();
    const job = new StoppingJob();
    job.onApplicationBootstrap();
    await job.beforeApplicationShutdown();
    expect([job.booted, job.stopped]).toEqual([1, 1]);
  });

  it('worker without the lease: nothing to stop, and it never starts after the shutdown', async () => {
    vi.stubEnv('APP_ROLE', 'worker');
    const job = new StoppingJob();
    job.onApplicationBootstrap();
    await job.beforeApplicationShutdown();
    await jobGate.open();
    expect([job.booted, job.stopped]).toEqual([0, 0]);
  });

  it('api: the job never started, so its shutdown waits on nothing', async () => {
    vi.stubEnv('APP_ROLE', 'api');
    const job = new StoppingJob();
    await job.beforeApplicationShutdown();
    expect(job.stopped).toBe(0);
  });

  it('a job without the hook still gets one: a worker never starts it after the shutdown', async () => {
    vi.stubEnv('APP_ROLE', 'worker');
    const job = new PlainJob();
    job.onApplicationBootstrap();
    await job.beforeApplicationShutdown();
    await jobGate.open();
    expect(job.booted).toBe(0);
  });
});
