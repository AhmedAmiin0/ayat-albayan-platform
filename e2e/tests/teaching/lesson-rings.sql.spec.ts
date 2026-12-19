import { createHash, randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { z } from 'zod';
import { seedFamily, seedLesson, withSql } from '../../support/core/schedule';
import { as, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';

// Migration 20261226000110 (docs/79 §2, §5) against the real database: the day key refuses a
// third ring and the loser of two racing presses, every state change enqueues lesson_ring.updated
// once, a decline never touches the lesson (it only stops the ring), and no client reads the
// table. The race needs two connections, so its lesson is committed (far in the future, the e2e
// teacher's) and deleted after; the rings go with it (cascade).

const DAY = '2099-01-05';
const hash = () => createHash('sha256').update(randomUUID()).digest('hex');
const ENDS = '2099-01-05T12:00:30Z';

interface Seeded {
  lesson: string;
  student: string;
  caller: string;
}

const ring = (tx: Tx, s: Seeded, seq: number) =>
  tx<{ id: string }[]>`insert into public.lesson_rings (lesson_id, student_id, direction,
      caller_profile_id, academy_day, seq, decline_token_hash, ends_at)
    values (${s.lesson}, ${s.student}, 'to_student', ${s.caller}, ${DAY}, ${seq}, ${hash()},
      ${ENDS}) returning id`;

async function seed(): Promise<Seeded> {
  const { studentIds } = await seedFamily('ولي أمر الرنين', ['طالب الرنين']);
  const student = studentIds[0] ?? '';
  const [teacher] = await withSql(
    (sql) => sql<{ id: string; profile_id: string }[]>`
    select t.id, t.profile_id from public.teachers t join auth.users u on u.id = t.profile_id
    where u.email = ${USERS.teacher.email}`,
  );
  if (!teacher) throw new Error('e2e teacher missing (global setup)');
  const minute = Math.floor(Math.random() * 500_000);
  const startsAt = new Date(Date.parse('2099-01-05T00:00:00Z') + minute * 60_000);
  const teacherId = teacher.id;
  const lesson = await seedLesson({ teacherId, studentId: student, startsAt, minutes: 1 });
  return { lesson, student, caller: teacher.profile_id };
}

const drop = (s: Seeded) =>
  withSql((sql) => sql`delete from public.lessons where id = ${s.lesson}`);

const sqlState = z.object({ code: z.string() }).catch({ code: 'unknown' });

/** One press in its own connection and transaction: the ring's id, or the error's SQLSTATE. */
const press = (s: Seeded, seq: number) =>
  withSql((sql) => sql.begin(async (tx) => (await ring(tx, s, seq))[0]?.id ?? ''))
    .then((id) => ({ id }))
    .catch((e: unknown) => ({ code: sqlState.parse(e).code }));

test.describe('lesson_rings (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('two racing presses for one ring number: exactly one wins, the other is 23505', async () => {
    const s = await seed();
    try {
      const results = await Promise.all([press(s, 1), press(s, 1)]);
      expect(results.filter((r) => 'id' in r)).toHaveLength(1);
      expect(results.filter((r) => !('id' in r))).toEqual([{ code: '23505' }]);
    } finally {
      await drop(s);
    }
  });

  test('a third ring of the day is refused by the key; a number past 5 by the check', async () => {
    const s = await seed();
    try {
      expect('id' in (await press(s, 1))).toBe(true);
      expect('id' in (await press(s, 2))).toBe(true);
      expect(await press(s, 2)).toEqual({ code: '23505' });
      expect(await press(s, 6)).toEqual({ code: '23514' });
    } finally {
      await drop(s);
    }
  });

  test('each change enqueues lesson_ring.updated once; a decline leaves the lesson', async () => {
    const s = await seed();
    try {
      await rolledBack(async (tx) => {
        const lesson = async () => [
          (await tx<{ row: unknown }[]>`select to_jsonb(l) as row from public.lessons l
            where l.id = ${s.lesson}`)[0]?.row,
          (await tx<{ n: number }[]>`select count(*)::int as n from public.domain_events
            where payload ->> 'lesson_id' = ${s.lesson} and kind <> 'lesson_ring.updated'`)[0]?.n,
        ];
        const before = await lesson();
        const [row] = await ring(tx, s, 1);
        const id = row?.id ?? '';
        await tx`update public.lesson_rings set state = 'declined', ended_at = now()
          where id = ${id}`;
        await tx`update public.lesson_rings set ends_at = ends_at where id = ${id}`;
        const events = await tx<{ payload: { ring_id: string; lesson_id: string } }[]>`
          select payload from public.domain_events
          where kind = 'lesson_ring.updated' and payload ->> 'ring_id' = ${id}`;
        expect(events.map((e) => e.payload)).toEqual([
          { ring_id: id, lesson_id: s.lesson },
          { ring_id: id, lesson_id: s.lesson },
        ]);
        expect(await lesson()).toEqual(before);
      });
    } finally {
      await drop(s);
    }
  });

  test('RLS is on and a signed-in user reads no ring', async () => {
    const s = await seed();
    try {
      await rolledBack(async (tx) => {
        await ring(tx, s, 1);
        const [rls] = await tx<{ on: boolean }[]>`select relrowsecurity as on from pg_class
          where oid = 'public.lesson_rings'::regclass`;
        expect(rls?.on).toBe(true);
        const admin = await userId(tx, USERS.admin.email);
        const read = as(tx, admin, () => tx`select id from public.lesson_rings`);
        await expect(read).rejects.toThrow(/permission denied/);
      });
    } finally {
      await drop(s);
    }
  });

  test('the push kinds and the device flags exist', async () => {
    await rolledBack(async (tx) => {
      const kinds = await tx<{ k: string }[]>`
        select unnest(enum_range(null::public.push_kind))::text as k`;
      const wanted = ['lesson_call', 'lesson_call_missed'];
      expect(kinds.map((r) => r.k)).toEqual(expect.arrayContaining(wanted));
      const cols = await tx<{ column_name: string }[]>`select column_name
        from information_schema.columns where table_schema = 'public'
          and table_name = 'push_device_sessions'
          and column_name in ('call_screen', 'full_screen_ok')
        order by column_name`;
      expect(cols.map((c) => c.column_name)).toEqual(['call_screen', 'full_screen_ok']);
    });
  });
});
