import { expect, test } from '@playwright/test';
import { errorCode } from '../../support/core/db-error';
import { as, rolledBack, type Tx } from '../../support/core/rls';
import { seed } from '../../support/edit-time';

// Migration 20261224000210 (docs/76 §9): two rings per student and direction in one lesson,
// a ring stops on its own 30 s after it starts, an answer enqueues lesson_ring.answered once,
// a login reads only the rings it started, and the table rides the Realtime publication.

type Seeded = Awaited<ReturnType<typeof seed>>;

const ring = (tx: Tx, input: { s: Seeded; seq: number }) =>
  tx<{ id: string; ttl: number }[]>`insert into public.lesson_rings
    (lesson_id, student_id, direction, seq, caller_profile_id)
    values (${input.s.lesson}, ${input.s.student}, 'teacher_to_family', ${input.seq},
      ${input.s.teacher.profile_id})
    returning id, extract(epoch from expires_at - created_at)::int as ttl`;

const tried = (tx: Tx, input: { s: Seeded; seq: number }) =>
  tx.savepoint(() => ring(tx, input)).then(() => 'ok', errorCode);

const answeredEvents = (tx: Tx, id: string) =>
  tx<{ n: number }[]>`select count(*)::int as n from public.domain_events
    where kind = 'lesson_ring.answered' and payload ->> 'ring_id' = ${id}`.then((r) => r[0]?.n);

test.describe('lesson_rings (docs/76 §9)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('rings 30 s, twice per student and direction, never a third time', async () => {
    await rolledBack(async (tx) => {
      const s = await seed(tx);
      const [first] = await ring(tx, { s, seq: 1 });
      expect(first?.ttl).toBe(30);
      expect(await tried(tx, { s, seq: 1 })).toBe('23505');
      expect(await tried(tx, { s, seq: 2 })).toBe('ok');
      expect(await tried(tx, { s, seq: 3 })).toBe('23514');
    });
  });

  test('an answer enqueues lesson_ring.answered once, and needs its instant', async () => {
    await rolledBack(async (tx) => {
      const s = await seed(tx);
      const [r] = await ring(tx, { s, seq: 1 });
      const id = r?.id ?? '';
      expect(await answeredEvents(tx, id)).toBe(0);
      const half = tx.savepoint(() => tx`update public.lesson_rings set answer = 'joined'
        where id = ${id}`);
      expect(await half.then(() => 'ok', errorCode)).toBe('23514');
      await tx`update public.lesson_rings set answer = 'declined', answered_at = now() where id = ${id}`;
      await tx`update public.lesson_rings set answered_at = now() where id = ${id}`;
      expect(await answeredEvents(tx, id)).toBe(1);
    });
  });

  test('a login reads only the rings it started and writes none', async () => {
    await rolledBack(async (tx) => {
      const s = await seed(tx);
      await ring(tx, { s, seq: 1 });
      const mine = await as(tx, s.teacher.profile_id, () =>
        tx`select id from public.lesson_rings where lesson_id = ${s.lesson}`);
      expect(mine).toHaveLength(1);
      const stranger = '00000000-0000-4000-8000-0000000000bb';
      const theirs = await as(tx, stranger, () =>
        tx`select id from public.lesson_rings where lesson_id = ${s.lesson}`);
      expect(theirs).toHaveLength(0);
      const write = tx.savepoint(() =>
        as(tx, s.teacher.profile_id, () => tx`update public.lesson_rings set answer = 'joined',
          answered_at = now() where lesson_id = ${s.lesson}`),
      );
      expect(await write.then(() => 'ok', errorCode)).toBe('42501');
    });
  });

  test('rides the Realtime publication', async () => {
    await rolledBack(async (tx) => {
      const rows = await tx`select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'lesson_rings'`;
      expect(rows).toHaveLength(1);
    });
  });
});
