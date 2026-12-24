import { afterEach, describe, expect, it, vi } from 'vitest';
import { BackgroundJob } from '@/config/role/background-job/background-job';
import { jobGate } from '@/config/role/background-job/job-gate';
import { kickWorker } from '@/config/role/worker-kick';

vi.mock('@/config/role/worker-kick', () => ({ kickWorker: vi.fn(async () => undefined) }));

@BackgroundJob({ name: 'work', kick: 'kick' })
class Work {
  readonly told: string[] = [];
  onApplicationBootstrap(): void {
    this.told.push('boot');
  }
  beforeApplicationShutdown(): void {
    this.told.push('stop');
  }
  kick(): void {
    this.told.push('kick');
  }
}

@BackgroundJob({ name: 'test-clock', kick: 'kick' })
class Clock extends Work {}

const live = async (job: Work) => {
  job.onApplicationBootstrap();
  job.kick();
  job.beforeApplicationShutdown();
  await Promise.resolve();
  return job.told;
};

afterEach(() => {
  jobGate.reset();
  vi.unstubAllEnvs();
});

describe('APP_ROLE=taker: a second process for heavy work', () => {
  it('runs the heavy work and no other job, without the worker lease', async () => {
    vi.stubEnv('APP_ROLE', 'taker');
    expect(await live(new Work())).toEqual(['boot', 'kick', 'stop']);
    expect(await live(new Clock())).toEqual([]);
  });

  it('a kick of any other job goes to the worker, as from an api copy', () => {
    vi.stubEnv('APP_ROLE', 'taker');
    new Clock().kick();
    expect(kickWorker).toHaveBeenLastCalledWith('test-clock', {});
  });
});
