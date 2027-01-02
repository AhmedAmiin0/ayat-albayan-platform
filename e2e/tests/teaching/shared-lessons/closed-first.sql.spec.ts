import { expect, test } from '@playwright/test';
import type { Attendance } from '@ab/catalog';
import { rolledBack } from '../../../support/core/rls';
import { submitReport } from '../../../support/teaching/seat-lessons';
import { settleItself, toldOf, twoFamilies } from '../../../support/teaching/shared-lessons';

// Migration 20261230000200: the job closed the lesson because nobody said yes, and the reports of
// the two families come after it. A sent report raises the outcome and never lowers it.

type Report = [of: number, attendance: Attendance];

test.describe('the reports of two families after the lesson closed as «nobody came»', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const [name, reports, status] of [
    ['one late, the other not told: late', [[0, 'late']], 'late'],
    ['one on time: held', [[0, 'on_time']], 'completed'],
    ['one away: nobody came stays', [[0, 'absent']], 'no_show'],
    ['one excused: nobody came stays', [[0, 'excused']], 'no_show'],
    [
      'away, then late: late',
      [
        [0, 'absent'],
        [1, 'late'],
      ],
      'late',
    ],
    [
      'late, then away: late stays',
      [
        [0, 'late'],
        [1, 'absent'],
      ],
      'late',
    ],
  ] satisfies [string, Report[], string][])
    test(name, async () => {
      await rolledBack(async (tx) => {
        const families = await twoFamilies(tx);
        await settleItself(tx, families, 'no_show');
        for (const [of, attendance] of reports)
          await submitReport(tx, { lesson: families.lesson, of, attendance });
        const told = await toldOf(tx, families);
        expect(told.status).toBe(status);
        const said = new Map<number, string>(reports);
        expect(told.children.map(([attendance]) => attendance)).toEqual(
          [0, 1].map((of) => said.get(of) ?? null),
        );
      });
    });
});
