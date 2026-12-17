import { expect, test } from '@playwright/test';
import { BASE, edit, HOUR, rolledBack, seed, type Tx } from '../../support/edit-time';

// Migration 20261221000110 (docs/76 §5): a moved open lesson frees its attendance ask and ring
// keys, so the job asks and rings again for the new time; another lesson's keys stay. The teacher
// clash lock of this edit_lesson_time is covered by teacher-clash-lock.sql.spec.ts.

const bell = (tx: Tx, profile: string, key: string) =>
  tx`insert into public.push_notifications (profile_id, kind, title, body, data, dedup_key)
    values (${profile}, ${key.startsWith('lesson_attend_ask') ? 'lesson_attend_ask' : 'lesson_attend_ring'},
      't', 'b', '{}', ${key})`;

const keysOf = async (tx: Tx, like: string) =>
  (await tx<{ dedup_key: string }[]>`select dedup_key from public.push_notifications
    where dedup_key like ${like} order by dedup_key`).map((r) => r.dedup_key);

test.describe('edit_lesson_time: the attendance keys (docs/76)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'database only: one run'));

  test('a moved open lesson frees its ask and ring keys; another lesson keeps its own', async () => {
    await rolledBack(async (tx) => {
      const s = await seed(tx);
      const me = s.teacher.profile_id;
      const other = '00000000-0000-4000-8000-0000000000aa';
      const mine = [`lesson_attend_ask:lesson:${s.lesson}:${me}`, `lesson_attend_ring:lesson:${s.lesson}:1:${me}`];
      for (const key of [...mine, `lesson_attend_ring:lesson:${other}:1:${me}`]) await bell(tx, me, key);
      await edit(tx, { s, status: 'scheduled', from: BASE, to: BASE + 24 * HOUR, flags: { retime_open: true } });
      const moved = await keysOf(tx, `lesson_attend_%:lesson:${s.lesson}:%`);
      expect(moved).toHaveLength(2);
      for (const key of moved) expect(key).toMatch(/:old:/);
      expect(moved.some((k) => mine.includes(k))).toBe(false);
      expect(await keysOf(tx, `lesson_attend_ring:lesson:${other}:%`)).toEqual([
        `lesson_attend_ring:lesson:${other}:1:${me}`,
      ]);
    });
  });

  test('a time edit without retime_open keeps the keys', async () => {
    await rolledBack(async (tx) => {
      const s = await seed(tx);
      const key = `lesson_attend_ask:lesson:${s.lesson}:${s.teacher.profile_id}`;
      await bell(tx, s.teacher.profile_id, key);
      await edit(tx, { s, status: 'scheduled', from: BASE, to: BASE + 24 * HOUR });
      expect(await keysOf(tx, `lesson_attend_%:lesson:${s.lesson}:%`)).toEqual([key]);
    });
  });
});
