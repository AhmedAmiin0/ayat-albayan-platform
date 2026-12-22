import { expect, test } from '@playwright/test';
import { BASE, edit, HOUR, rolledBack, seed, type Tx } from '../../support/edit-time';

// Migration 20261229000110 against the real database: every end for everyone is its own
// lesson_room.ended event (an end after a reopen in the same slot is not dropped as a duplicate),
// a reopen enqueues lesson_room.reopened once, and a lesson moved by edit_lesson_time (which also
// resets room_ended_at) enqueues no reopen. Rolled back; database only.

type Seeded = Awaited<ReturnType<typeof seed>>;

const events = (tx: Tx, s: Seeded) =>
  tx<{ kind: string; id: string }[]>`select kind, id::text from public.domain_events
    where kind in ('lesson_room.ended', 'lesson_room.reopened')
      and payload = ${tx.json({ lesson_id: s.lesson })}
    order by kind`;
const kinds = async (tx: Tx, s: Seeded) => (await events(tx, s)).map((e) => e.kind);

const endAt = (tx: Tx, input: { s: Seeded; minute: number }) =>
  tx`update public.lessons set room_ended_at = starts_at + make_interval(mins => ${input.minute})
    where id = ${input.s.lesson} and room_ended_at is null`;
const reopen = (tx: Tx, s: Seeded) =>
  tx`update public.lessons set room_ended_at = null
    where id = ${s.lesson} and room_ended_at is not null`;

test.describe('lesson room end and reopen events (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('end → reopen → end in one slot: two ended events and one reopened', async () => {
    await rolledBack(async (tx) => {
      const s = await seed(tx);
      await endAt(tx, { s, minute: 9 });
      await reopen(tx, s);
      await endAt(tx, { s, minute: 40 });
      expect(await kinds(tx, s)).toEqual([
        'lesson_room.ended',
        'lesson_room.ended',
        'lesson_room.reopened',
      ]);
      const ids = (await events(tx, s)).map((e) => e.id);
      expect(new Set(ids).size).toBe(3);
    });
  });

  test('a reopen of a room that is not ended enqueues nothing', async () => {
    await rolledBack(async (tx) => {
      const s = await seed(tx);
      await reopen(tx, s);
      await tx`update public.lessons set room_ended_at = null where id = ${s.lesson}`;
      expect(await kinds(tx, s)).toEqual([]);
    });
  });

  test('a lesson moved by edit_lesson_time resets the end without a reopened event', async () => {
    await rolledBack(async (tx) => {
      const s = await seed(tx);
      await endAt(tx, { s, minute: 9 });
      await edit(tx, { s, status: 'scheduled', from: BASE, to: BASE + 24 * HOUR });
      const [row] = await tx<{ room_ended_at: Date | null }[]>`select room_ended_at
        from public.lessons where id = ${s.lesson}`;
      expect(row?.room_ended_at).toBeNull();
      expect(await kinds(tx, s)).toEqual(['lesson_room.ended']);
    });
  });
});
