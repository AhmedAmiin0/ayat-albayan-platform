import { expect, test } from '@playwright/test';
import type { Tx } from '../../support/core/rls';
import { race } from '../../support/messaging/crm-contacts/race';
import { keepInLeave } from '../../support/teaching/stand-in';
import {
  giveToOther,
  heard,
  onWaitingLesson,
  withoutTheLock,
  type World,
} from '../../support/teaching/stand-in-race';

// Two people answer for one lesson of a leave at the same moment (docs/83-hr.md §5.3): only the
// first is heard. Two real sessions over committed rows, which are dropped again.

const keep = (w: World) => async (tx: Tx) => {
  expect(await keepInLeave(tx, { lesson: w.lesson, leave: w.off })).toBe('kept');
};

test.describe('«as usual» and a stand-in at once', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the stand-in waits for the answer before it, then is refused', async () => {
    await onWaitingLesson(async (sql, w) => {
      const outcome = await race(sql, keep(w), (tx) => giveToOther(tx, w));
      expect(outcome).toMatchObject({ code: 'P0001', text: 'leave_decided' });
      expect(await heard(sql, w)).toEqual({ kept: 1, given: 0 });
    });
  });

  test('the other way round: «as usual» reads that the lesson was given away', async () => {
    await onWaitingLesson(async (sql, w) => {
      const answers: string[] = [];
      const late = async (tx: Tx) => {
        answers.push(await keepInLeave(tx, { lesson: w.lesson, leave: w.off }));
      };
      expect(await race(sql, (tx) => giveToOther(tx, w), late)).toBe('ok');
      expect(answers).toEqual(['closed']);
      expect(await heard(sql, w)).toEqual({ kept: 0, given: 1 });
    });
  });

  test('it is the row lock that does it: without «for update» both would be heard', async () => {
    await onWaitingLesson(async (sql, w) => {
      const unlocked = async (tx: Tx) => giveToOther(tx, w, await withoutTheLock(tx));
      expect(await race(sql, keep(w), unlocked)).toBe('ok');
      expect(await heard(sql, w)).toEqual({ kept: 1, given: 1 });
    });
  });
});
