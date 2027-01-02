import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { BASE } from '../../support/edit-time';
import { lessonRow, moment } from '../../support/teaching/lesson-rows';
import { seatRule } from '../../support/teaching/seat-lessons';
import { partOn, scopeWorld } from '../../support/teaching/stand-in-scope';

// A stand-in who also has the child in a group (migration stand_in_scope, docs/83-hr.md §5.10).
// Rolled back; database only.

test.describe('a stand-in with the child in a group of their own', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the group opens nothing, the stand-in lesson the file and never the phone', async () => {
    await rolledBack(async (tx) => {
      await partOn(tx, true);
      const { standIn, student, give, has, familyPhone } = await scopeWorld(tx);
      const { id: rule } = await seatRule(tx, { teacher: standIn });
      const at = await moment(tx, '3 hours');
      await lessonRow(tx, { rule, teacher: standIn, at, children: [student] });
      expect([await has(standIn), await familyPhone(standIn)]).toEqual([false, false]);
      await give(BASE);
      expect([await has(standIn), await familyPhone(standIn)]).toEqual([true, false]);
    });
  });

  test('a private lesson of their own beside the group opens both, as before', async () => {
    await rolledBack(async (tx) => {
      await partOn(tx, true);
      const { standIn, student, give, has, familyPhone } = await scopeWorld(tx);
      const { id: rule } = await seatRule(tx, { teacher: standIn });
      const at = await moment(tx, '3 hours');
      await lessonRow(tx, { rule, teacher: standIn, at, children: [student] });
      await give(BASE, null);
      expect([await has(standIn), await familyPhone(standIn)]).toEqual([true, true]);
    });
  });
});
