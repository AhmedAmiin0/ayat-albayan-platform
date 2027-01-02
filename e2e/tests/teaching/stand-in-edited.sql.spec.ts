import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { BASE } from '../../support/edit-time';
import { teacher } from '../../support/people/hr';
import { lessonAt, moveLesson } from '../../support/teaching/stand-in';

// hour_kept of lessons_before_at_same_hour (migration stand_in_open, docs/83-hr.md §5.7). Rolled
// back; database only.

test.describe('a stand-in lesson whose hour was edited', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('an hour edited there and back: the link leads here, the old message counts no more', async () => {
    await rolledBack(async (tx) => {
      const [first, second, third] = [
        await teacher(tx, { name: 'معلمة الحلقة' }),
        await teacher(tx, { name: 'المعلمة البديلة' }),
        await teacher(tx, { name: 'بديلة أخرى' }),
      ];
      const same = { fromStatus: 'scheduled', at: BASE } as const;
      const a = await lessonAt(tx, { teacher: first, at: BASE });
      const b = await moveLesson(tx, { ...same, lesson: a, teacher: second, standInFor: first });
      await tx`update public.lessons set time_edited_at = now() where id = ${b}`;
      const c = await moveLesson(tx, { ...same, lesson: b, teacher: third });
      const rows = await tx`select lesson_id, earlier_id, hour_kept
        from public.lessons_before_at_same_hour(${[b, c]}::uuid[])`;
      const [next] = await tx`select public.lesson_at_same_hour(${a}) as id`;
      const of = (lesson: string, earlier: string) =>
        rows.find((r) => r.lesson_id === lesson && r.earlier_id === earlier)?.hour_kept;
      expect([of(b, a), of(c, b), of(c, a)]).toEqual([false, true, false]);
      expect(next?.id).toBe(c);
    });
  });
});
