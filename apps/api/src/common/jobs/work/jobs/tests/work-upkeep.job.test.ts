import { afterEach, describe, expect, it, vi } from 'vitest';
import { WorkTakers } from '@/common/jobs/work/takers';
import { probeTaker } from '@/common/jobs/work/testing/probe.work';
import type { WorkHealth } from '@/common/jobs/work/work.schemas';
import type { WorkUpkeep } from '@/common/jobs/work/work.types';
import { WorkUpkeepJob } from '@/common/jobs/work/jobs';

const NOW = new Date('2026-12-24T12:00:00Z');
const minutesAgo = (n: number) => new Date(NOW.getTime() - n * 60_000).toISOString();
const health = (kind: string, oldest_due_at: string | null): WorkHealth => ({
  kind,
  waiting: 1,
  held: 0,
  failed: 0,
  oldest_due_at,
});

function job(rows: WorkHealth[] = []) {
  const clean = vi.fn<WorkUpkeep['clean']>(() => Promise.resolve({ late: 0, removed: 0 }));
  const repo = { clean, health: () => Promise.resolve(rows) };
  const takers = new WorkTakers(['probe.first', 'probe.second']);
  const askMissing = { first: vi.fn(() => Promise.resolve(0)), second: vi.fn() };
  takers.register({ ...probeTaker(), askMissing: askMissing.first });
  takers.register({ ...probeTaker(undefined, 'probe.second'), askMissing: askMissing.second });
  return { clean, askMissing, job: new WorkUpkeepJob(repo, takers) };
}

afterEach(() => vi.unstubAllEnvs());

describe('WorkUpkeepJob', () => {
  it('cleans the table and writes the items of things that wait without one', async () => {
    const t = job();
    await t.job.runOnce(NOW);
    expect(t.clean).toHaveBeenCalledTimes(1);
    expect(t.askMissing.first).toHaveBeenCalledTimes(1);
  });

  it('leaves a closed kind alone: its rows wait by intent, however long', async () => {
    vi.stubEnv('WORK_OFF', 'probe.second');
    const t = job([health('probe.second', minutesAgo(600))]);
    await expect(t.job.runOnce(NOW)).resolves.toBeUndefined();
    expect(t.askMissing.second).not.toHaveBeenCalled();
  });

  it('an open kind whose oldest item waits half an hour fails the pass', async () => {
    const t = job([health('probe.first', minutesAgo(30)), health('probe.second', null)]);
    await expect(t.job.runOnce(NOW)).rejects.toThrow('probe.first');
  });

  it('so does a kind that no taker is registered for', async () => {
    const t = job([health('probe.renamed', minutesAgo(30))]);
    await expect(t.job.runOnce(NOW)).rejects.toThrow('probe.renamed');
  });

  it('naming that kind in WORK_OFF ends its alarm', async () => {
    vi.stubEnv('WORK_OFF', 'probe.renamed');
    const t = job([health('probe.renamed', minutesAgo(600))]);
    await expect(t.job.runOnce(NOW)).resolves.toBeUndefined();
  });

  it('under half an hour is no alarm', async () => {
    const t = job([health('probe.first', minutesAgo(29))]);
    await expect(t.job.runOnce(NOW)).resolves.toBeUndefined();
  });

  it('a clean-up that fails does not keep the missing items from being asked for', async () => {
    const t = job();
    t.clean.mockRejectedValue(new Error('db away'));
    await expect(t.job.runOnce(NOW)).rejects.toThrow('db away');
    expect(t.askMissing.first).toHaveBeenCalledTimes(1);
  });
});
