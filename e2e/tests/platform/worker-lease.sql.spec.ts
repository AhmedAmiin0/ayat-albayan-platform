import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { errorCode } from '../../support/core/db-error';

// Migration 20261219000800 (docs/09 «Worker handover»): one worker at a time runs the jobs.
// take_worker_lease takes or renews the one lease and refuses it while another holder's has not
// expired; release_worker_lease frees it for its own holder only. Rolled back; database only.

const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';
const TTL_MS = 15_000;

const code = (tx: Tx, q: () => Promise<unknown>) => tx.savepoint(q).then(() => 'ok', errorCode);

/** Runs `q` as `role` (JWT role claim too), then back to the owner with no claims. */
type Role = 'service_role' | 'anon' | 'authenticated';

async function as<T>(tx: Tx, role: Role, q: () => Promise<T>): Promise<T> {
  await tx`select set_config('request.jwt.claims', ${JSON.stringify({ role })}, true)`;
  await tx.unsafe(`set local role ${role}`);
  const out = await q();
  await tx`reset role`;
  await tx`select set_config('request.jwt.claims', '', true)`;
  return out;
}

/** The lease's new end as the service role, or null when refused. */
async function take(tx: Tx, holder: string, ttlMs = TTL_MS): Promise<Date | null> {
  const [row] = await as(
    tx,
    'service_role',
    () => tx<{ until: Date | null }[]>`
      select public.take_worker_lease(${holder}::uuid, ${ttlMs}) as until`,
  );
  return row?.until ?? null;
}

const release = (tx: Tx, holder: string) =>
  as(tx, 'service_role', () => tx`select public.release_worker_lease(${holder}::uuid)`);

const holder = async (tx: Tx) =>
  (await tx<{ holder: string }[]>`select holder::text from public.worker_lease`)[0]?.holder ?? null;

test.describe('worker lease (migration 20261219000800)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('take, then renew: the holder keeps it and its end moves forward', async () => {
    await rolledBack(async (tx) => {
      const first = await take(tx, A);
      expect(first).not.toBeNull();
      await tx`select pg_sleep(0.01)`;
      const renewed = await take(tx, A);
      expect(renewed?.getTime()).toBeGreaterThan(first?.getTime() ?? Infinity);
      expect(await holder(tx)).toBe(A);
    });
  });

  test('refused while another holder’s lease runs; taken once it has expired', async () => {
    await rolledBack(async (tx) => {
      await take(tx, A);
      expect(await take(tx, B)).toBeNull();
      expect(await holder(tx)).toBe(A);
      await tx`update public.worker_lease set expires_at = clock_timestamp() - interval '1 second'`;
      expect(await take(tx, B)).not.toBeNull();
      expect(await holder(tx)).toBe(B);
      expect(await take(tx, A)).toBeNull();
    });
  });

  test('only the holder releases it, and a released lease is taken at once', async () => {
    await rolledBack(async (tx) => {
      await take(tx, A);
      await release(tx, B);
      expect(await holder(tx)).toBe(A);
      await release(tx, A);
      expect(await holder(tx)).toBeNull();
      expect(await take(tx, B)).not.toBeNull();
    });
  });

  test('a ttl outside 1 s .. 5 min is refused', async () => {
    await rolledBack(async (tx) => {
      expect(await code(tx, () => take(tx, A, 0))).toBe('P0001');
      expect(await code(tx, () => take(tx, A, 600_000))).toBe('P0001');
    });
  });

  test('anon and authenticated may neither call the functions nor read the lease', async () => {
    await rolledBack(async (tx) => {
      for (const role of ['anon', 'authenticated'] as const) {
        const call = () => tx`select public.take_worker_lease(${A}::uuid, ${TTL_MS})`;
        expect(await code(tx, () => as(tx, role, call))).toBe('42501');
        const free = () => tx`select public.release_worker_lease(${A}::uuid)`;
        expect(await code(tx, () => as(tx, role, free))).toBe('42501');
        const read = () => tx`select 1 from public.worker_lease`;
        expect(await code(tx, () => as(tx, role, read))).toBe('42501');
      }
    });
  });
});
