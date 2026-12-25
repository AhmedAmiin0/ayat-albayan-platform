import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { probeTaker } from '@/common/jobs/work/testing/probe.work';
import { WorkTakers } from '@/common/jobs/work/takers';
import type { WorkDelivery } from '@/common/jobs/work/work-delivery.port';
import { WorkJob } from '@/common/jobs/work/jobs';

function job() {
  const delivery = {
    start: vi.fn<WorkDelivery['start']>(),
    stop: vi.fn<WorkDelivery['stop']>(() => Promise.resolve('stopped')),
    look: vi.fn<WorkDelivery['look']>(() => Promise.resolve()),
  };
  const takers = new WorkTakers(['probe.first', 'probe.second']);
  const taker = { first: probeTaker(), second: probeTaker(undefined, 'probe.second') };
  takers.register(taker.first);
  takers.register(taker.second);
  return { delivery, taker, job: new WorkJob(delivery, takers) };
}

beforeEach(() => vi.stubEnv('APP_ROLE', 'all'));
afterEach(() => vi.unstubAllEnvs());

describe('WorkJob', () => {
  it('starts the delivery with every open kind, the most important first', () => {
    const t = job();
    t.job.onApplicationBootstrap();
    expect(t.delivery.start).toHaveBeenCalledWith([t.taker.first, t.taker.second]);
  });

  it('WORK_OFF keeps a kind out, so its rows wait', () => {
    vi.stubEnv('WORK_OFF', 'probe.first');
    const t = job();
    t.job.onApplicationBootstrap();
    expect(t.delivery.start).toHaveBeenCalledWith([t.taker.second]);
  });

  it('WORK_OFF says which names it does not know, and only the known ones as off', () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockReturnValue(undefined);
    vi.stubEnv('WORK_OFF', 'probe.first, probe-second');
    const t = job();
    t.job.onApplicationBootstrap();
    expect(t.delivery.start).toHaveBeenCalledWith([t.taker.second]);
    expect(warn.mock.calls.map(([text]) => String(text))).toEqual([
      'WORK_OFF: probe.first waits in work_items',
      'WORK_OFF: no kind of work is called probe-second',
    ]);
    warn.mockRestore();
  });

  it('a kick looks at its lane; without a lane, or with one it does not know, at all', async () => {
    const t = job();
    await t.job.kick({ lane: 'paper' });
    await t.job.kick();
    await t.job.kick({ lane: 'nosuch' });
    expect(t.delivery.look.mock.calls).toEqual([['paper'], ['paper'], ['paper']]);
  });

  it('stops within the bound every job has', async () => {
    const t = job();
    await t.job.beforeApplicationShutdown();
    expect(t.delivery.stop).toHaveBeenCalledWith(20_000);
  });

  it('an api process takes nothing', () => {
    vi.stubEnv('APP_ROLE', 'api');
    const t = job();
    t.job.onApplicationBootstrap();
    expect(t.delivery.start).not.toHaveBeenCalled();
  });
});
