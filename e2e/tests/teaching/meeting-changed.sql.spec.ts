import { expect, test } from '@playwright/test';
import { dbError } from '../../support/core/db-error';
import { as, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';

// Migration 20261229000640 against the real database: a meeting that ended, was cancelled or moved
// enqueues one meeting.changed each time; a new title none; no client calls the function. Rolled
// back; database only.

const START = '2027-02-01T12:00:00Z';
const LATER = '2027-02-01T15:00:00Z';

async function meeting(tx: Tx): Promise<string> {
  const creator = await userId(tx, USERS.admin.email);
  const [row] = await tx<{ id: string }[]>`
    insert into public.meetings (title, created_by, link_token_hash, starts_at, planned_end_at)
    values ('اجتماع تجريبي', ${creator}, encode(sha256(gen_random_uuid()::text::bytea), 'hex'),
      ${START}, ${START}::timestamptz + interval '1 hour') returning id`;
  if (!row) throw new Error('meeting not written');
  return row.id;
}

const changes = async (tx: Tx, id: string): Promise<number> => {
  const found = await tx<{ id: string }[]>`select id from public.domain_events
    where kind = 'meeting.changed' and payload = ${tx.json({ meeting_id: id })}`;
  return found.length;
};

const moveTo = (tx: Tx, id: string, startsAt: string) =>
  tx`update public.meetings set starts_at = ${startsAt},
      planned_end_at = ${startsAt}::timestamptz + interval '1 hour' where id = ${id}`;

test.describe('meeting.changed (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('ending, cancelling and revoking each enqueue one event', async () => {
    await rolledBack(async (tx) => {
      const [ended, cancelled, revoked] = [await meeting(tx), await meeting(tx), await meeting(tx)];
      await tx`update public.meetings set ends_at = now() where id = ${ended}`;
      await tx`update public.meetings set cancelled_at = now() where id = ${cancelled}`;
      await tx`update public.meetings set revoked = true where id = ${revoked}`;
      const counts = [
        await changes(tx, ended),
        await changes(tx, cancelled),
        await changes(tx, revoked),
      ];
      expect(counts).toEqual([1, 1, 1]);
    });
  });

  test('a move is one event, away and back two; the same time or a new title none', async () => {
    await rolledBack(async (tx) => {
      const id = await meeting(tx);
      expect(await changes(tx, id)).toBe(0);
      await tx`update public.meetings set title = 'عنوان آخر' where id = ${id}`;
      await moveTo(tx, id, START);
      expect(await changes(tx, id)).toBe(0);
      await moveTo(tx, id, LATER);
      expect(await changes(tx, id)).toBe(1);
      await moveTo(tx, id, START);
      expect(await changes(tx, id)).toBe(2);
    });
  });

  test('a signed-in client cannot call the function', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const allowed = await tx<{ ok: boolean }[]>`select
        has_function_privilege('authenticated', 'public.enqueue_meeting_changed()', 'execute')
        or has_function_privilege('anon', 'public.enqueue_meeting_changed()', 'execute') as ok`;
      expect(allowed[0]?.ok).toBe(false);
      const code = await tx
        .savepoint((sp) => as(sp, admin, () => sp`select public.enqueue_meeting_changed()`))
        .then(
          () => 'ok',
          (e: unknown) => dbError(e).code,
        );
      expect(code).toBe('42501');
    });
  });
});
