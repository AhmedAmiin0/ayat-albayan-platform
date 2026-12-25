import { describe, expect, it, vi } from 'vitest';
import { probeTaker } from '@/common/jobs/work/testing/probe.work';
import type { WorkRepo } from '@/common/jobs/work/repo';
import type { WorkStore } from '@/common/jobs/work/work.types';
import { RowsWorkQueue } from './work-queue.rows.adapter';

function queue() {
  const add = vi.fn<WorkStore['add']>(() => Promise.resolve(2));
  const failedSince = vi.fn<WorkRepo['failedSince']>(() => Promise.resolve(3));
  const kick = vi.fn(() => Promise.resolve());
  return { add, failedSince, kick, queue: new RowsWorkQueue({ add, failedSince }, { kick }) };
}
const { spec } = probeTaker();

describe('RowsWorkQueue', () => {
  it('add writes one row a payload in one call and says how many were new', async () => {
    const t = queue();
    await expect(t.queue.add(spec, [{ n: 1 }, { n: 2 }])).resolves.toBe(2);
    const { kind } = spec;
    const row = (n: number) => ({ kind, subject: String(n), key: String(n), payload: { n } });
    expect(t.add.mock.calls).toEqual([[[row(1), row(2)]]]);
  });

  it('nothing to add asks the database nothing', async () => {
    const t = queue();
    await expect(t.queue.add(spec, [])).resolves.toBe(0);
    expect(t.add).not.toHaveBeenCalled();
  });

  it('failedSince asks for its own kind', async () => {
    const t = queue();
    const from = new Date('2026-12-24T09:00:00Z');
    await expect(t.queue.failedSince(spec, { from, upTo: 6 })).resolves.toBe(3);
    expect(t.failedSince).toHaveBeenCalledWith({ kind: spec.kind, from, upTo: 6 });
  });

  it('look tells the job which lane; a kick that fails is swallowed', async () => {
    const t = queue();
    t.kick.mockRejectedValueOnce(new Error('worker away'));
    await expect(t.queue.look('paper')).resolves.toBeUndefined();
    expect(t.kick).toHaveBeenCalledWith({ lane: 'paper' });
  });
});
