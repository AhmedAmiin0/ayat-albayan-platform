import { describe, expect, it, vi } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { WorkerLeaseRepo } from '@/modules/platform/worker-lease/worker-lease.repo';

const HOLDER = '00000000-0000-4000-8000-00000000000a';

function repoAnswering(data: unknown, error: { message: string } | null = null) {
  const rpc = vi.fn(async () => ({ data, error }));
  return { repo: new WorkerLeaseRepo({ rpc } as unknown as Db), rpc };
}

describe('WorkerLeaseRepo', () => {
  it('take: the lease’s new end = held, null = another worker holds it', async () => {
    const held = repoAnswering('2026-12-18T10:00:15.123456+00:00');
    expect(await held.repo.take(HOLDER, 15_000)).toBe(true);
    expect(held.rpc).toHaveBeenCalledWith('take_worker_lease', {
      p_holder: HOLDER,
      p_ttl_ms: 15_000,
    });
    expect(await repoAnswering(null).repo.take(HOLDER, 15_000)).toBe(false);
  });

  it('take throws on a database error or an answer that is not an instant', async () => {
    await expect(repoAnswering(null, { message: 'boom' }).repo.take(HOLDER, 15_000)).rejects.toThrow(
      'boom',
    );
    await expect(repoAnswering(true).repo.take(HOLDER, 15_000)).rejects.toThrow();
  });

  it('release asks the database to free it for this holder only; an error throws', async () => {
    const ok = repoAnswering(null);
    await ok.repo.release(HOLDER);
    expect(ok.rpc).toHaveBeenCalledWith('release_worker_lease', { p_holder: HOLDER });
    await expect(repoAnswering(null, { message: 'down' }).repo.release(HOLDER)).rejects.toThrow(
      'down',
    );
  });
});
