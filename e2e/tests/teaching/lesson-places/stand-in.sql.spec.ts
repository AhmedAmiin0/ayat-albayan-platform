import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import { teacher } from '../../../support/people/hr';
import { moneyOf, place, sharedWorld } from '../../../support/teaching/lesson-places';
import { stateOf } from '../../../support/teaching/stand-in';

// A lesson with a free place (R-SCH-13) that a stand-in takes (docs/83-hr.md §5.4): migration
// 20270101000260 writes apply_lesson_changes after 20261230000100 did. Rolled back; database only.

test.describe('a stand-in for a lesson with a free place', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the place stays free and the lesson stays confirmed', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const [lesson] = w.lessons;
      await place(tx, w, { counted: false });
      const standIn = await teacher(tx, { name: 'المعلمة البديلة' });
      const [was] = await tx<{ starts_at: string; ends_at: string }[]>`update public.lessons
        set status = 'confirmed', confirmed_at = now(), confirmed_by = ${w.actor}
        where id = ${lesson} returning starts_at::text, ends_at::text`;
      const id = randomUUID();
      const p = {
        actor: w.actor,
        changes: [
          { id: lesson, from_status: 'confirmed', to_status: 'rescheduled', chargeable: false },
        ],
        lessons: [
          {
            ...{
              id,
              rule_id: w.rule,
              teacher_id: standIn,
              student_ids: [w.first, w.added],
              ...was,
            },
            ...{ rescheduled_from_id: lesson, keep_confirmed: true, stand_in_for: w.teacher },
          },
        ],
      };
      await tx`select public.apply_lesson_changes(${tx.json(p)})`;
      expect(await stateOf(tx, id)).toMatchObject({
        ...{ status: 'confirmed', confirmed_by: w.actor, stand_in_for: w.teacher },
      });
      expect(await moneyOf(tx, id, w.added)).toEqual({ counted: false, chargeable: false });
      expect(await moneyOf(tx, id, w.first)).toEqual({ counted: true, chargeable: true });
    });
  });
});
