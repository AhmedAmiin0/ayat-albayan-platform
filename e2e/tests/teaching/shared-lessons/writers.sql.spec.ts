import { expect, test } from '@playwright/test';
import type { Attendance } from '@ab/catalog';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { childRow, siblingRow, teacherRow } from '../../../support/teaching/lesson-rows';
import { reportedLesson, submitReport, undone } from '../../../support/teaching/seat-lessons';
import {
  anotherTime,
  changeLesson,
  settleItself,
  toldOf,
  twoFamilies,
} from '../../../support/teaching/shared-lessons';
import type { Families } from '../../../support/teaching/shared-lessons';
import { outcome } from '../../../support/teaching/teacher-clash';

// Migration 20261230000200: an open lesson of two families that already holds a sent report.
// Whoever changes the whole lesson passes the guards of its row and of the children's rows.

const TAKEN_AWAY = {
  'cancelled by the teacher': { to_status: 'cancelled_by_teacher', chargeable: false },
  'cancelled by the academy': { to_status: 'cancelled_by_admin', cancel_reason: 'سبب' },
  'cancelled by the family': {
    to_status: 'excused',
    cancel_reason: 'سبب',
    attendance: 'excused',
  },
  moved: { to_status: 'rescheduled', chargeable: false },
};
const EVERYBODY = {
  held: { to_status: 'completed', attendance: 'on_time', chargeable: true },
  away: { to_status: 'no_show', attendance: 'absent', chargeable: true },
  excused: { to_status: 'excused', attendance: 'excused', chargeable: false },
};

async function halfTold(tx: Tx, said: Attendance): Promise<Families> {
  const families = await twoFamilies(tx);
  await submitReport(tx, { lesson: families.lesson, of: 0, attendance: said });
  return families;
}

test.describe('a lesson that holds the sent report of one of two families', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const [name, change] of Object.entries(TAKEN_AWAY))
    test(`is not ${name}`, async () => {
      await rolledBack(async (tx) => {
        const families = await halfTold(tx, 'excused');
        const before = await toldOf(tx, families);
        const answer = await outcome(tx, (sp) => changeLesson(sp, families, change));
        expect(answer).toBe('P0001 invalid_transition');
        expect(await toldOf(tx, families)).toEqual(before);
      });
    });

  test('keeps its time', async () => {
    await rolledBack(async (tx) => {
      const families = await halfTold(tx, 'absent');
      expect(await outcome(tx, (sp) => anotherTime(sp, families))).toBe('P0001 stale_time');
    });
  });

  test('closed by itself before the report, it is not cancelled by a correction either', async () => {
    await rolledBack(async (tx) => {
      const families = await twoFamilies(tx);
      await settleItself(tx, families);
      await submitReport(tx, { lesson: families.lesson, of: 0, attendance: 'absent' });
      const change = TAKEN_AWAY['cancelled by the teacher'];
      const answer = await outcome(tx, (sp) => changeLesson(sp, families, change));
      expect(answer).toBe('P0001 invalid_transition');
    });
  });

  for (const [said, name, status] of [
    ['absent', 'held', 'completed'],
    ['excused', 'away', 'no_show'],
    ['excused', 'excused', 'excused'],
  ] as const)
    test(`one ${said}, «${name}» for everybody: only the other child takes it`, async () => {
      await rolledBack(async (tx) => {
        const families = await halfTold(tx, said);
        const change = EVERYBODY[name];
        await changeLesson(tx, families, change);
        expect(await toldOf(tx, families)).toMatchObject({
          status,
          children: [
            [said, said !== 'excused'],
            [change.attendance, change.chargeable],
          ],
        });
      });
    });

  test('an outcome weaker than the sent report is refused: the api names the stronger one', async () => {
    await rolledBack(async (tx) => {
      const families = await halfTold(tx, 'late');
      const answer = await outcome(tx, (sp) => changeLesson(sp, families, EVERYBODY.away));
      expect(answer).toBe('P0001 invalid_transition');
    });
  });

  test('without a sent report everything goes as before, for two families too', async () => {
    await rolledBack(async (tx) => {
      const families = await twoFamilies(tx);
      const changes = [...Object.values(TAKEN_AWAY), ...Object.values(EVERYBODY)];
      for (const change of changes) {
        const seen = await undone(tx, async (sp) => {
          await changeLesson(sp, families, change);
          return toldOf(sp, families);
        });
        expect(seen.status).toBe(change.to_status);
      }
      expect(await outcome(tx, (sp) => anotherTime(sp, families))).toBe('ok');
    });
  });

  test('siblings: a write over the lesson their report closed passes as before', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const first = await childRow(tx);
      const children = [first, await siblingRow(tx, first)];
      const lesson = await reportedLesson(tx, { teacher, children });
      await submitReport(tx, { lesson, of: 0, attendance: 'absent' });
      const siblings = { teacher, lesson, packages: [] };
      await changeLesson(tx, siblings, EVERYBODY.held);
      const came: [string, boolean] = ['on_time', true];
      expect(await toldOf(tx, siblings)).toMatchObject({
        status: 'completed',
        children: [came, came],
      });
    });
  });
});
