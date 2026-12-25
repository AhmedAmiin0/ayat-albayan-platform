import { expect, test } from '@playwright/test';
import type { Attendance } from '@ab/catalog';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { childRow, teacherRow } from '../../../support/teaching/lesson-rows';
import {
  type ReportedLesson,
  reportedLesson,
  seatRule,
  statusOf,
  submitReport,
  undone,
} from '../../../support/teaching/seat-lessons';

// Migration 20261229000870: the reports of two children of a group settle their lesson, whichever
// comes first and whether or not the room was read before them.

type Step = 'room' | [of: number, attendance: Attendance];

const ALL: Attendance[] = ['on_time', 'late', 'absent', 'excused'];
/** When every child has a report: the first of these that one of them says. */
const SETTLED = { on_time: 'completed', late: 'late', absent: 'no_show', excused: 'excused' };

/** The room saw the teacher and a child: the job closes the lesson when it is still open. */
const roomSaw = (tx: Tx, { id }: ReportedLesson) =>
  tx`update public.lessons set status = 'completed'
     where id = ${id} and status in ('scheduled', 'confirmed')`;

/** What the steps leave a fresh lesson of two children at. */
async function groupOfTwo(tx: Tx) {
  const teacher = await teacherRow(tx);
  const { id: rule } = await seatRule(tx, { teacher });
  const children = [await childRow(tx), await childRow(tx)];
  const lesson = await reportedLesson(tx, { teacher, rule, children });
  return (steps: Step[]) =>
    undone(tx, async (sp) => {
      for (const step of steps)
        await (step === 'room'
          ? roomSaw(sp, lesson)
          : submitReport(sp, { lesson, of: step[0], attendance: step[1] }));
      return statusOf(sp, lesson);
    });
}

/** Both reports in either order, the room read never, before, between or after them. */
const everyWay = (first: Attendance, second: Attendance): Step[][] => {
  const reports: Step[] = [
    [0, first],
    [1, second],
  ];
  return [reports, [...reports].reverse()].flatMap((pair) => [
    pair,
    ...[0, 1, 2].map((at): Step[] => [...pair.slice(0, at), 'room', ...pair.slice(at)]),
  ]);
};

test.describe('the reports of a group’s children settle the lesson', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const [name, steps, status] of [
    ['one away, the other not told: still open', [[0, 'absent']], 'scheduled'],
    ['one excused, the other not told: still open', [[0, 'excused']], 'scheduled'],
    ['one came: held', [[0, 'on_time']], 'completed'],
    ['one came late, the other not told: held', [[0, 'late']], 'completed'],
    ['the room saw it, then one was away: held', ['room', [0, 'absent']], 'completed'],
    [
      'corrected to away while the other is not told: held stays',
      [
        [0, 'on_time'],
        [0, 'absent'],
      ],
      'completed',
    ],
    [
      'corrected to away, then the other away too: nobody came',
      [
        [0, 'on_time'],
        [0, 'absent'],
        [1, 'absent'],
      ],
      'no_show',
    ],
  ] satisfies [string, Step[], string][])
    test(name, async () => {
      await rolledBack(async (tx) => {
        const after = await groupOfTwo(tx);
        expect(await after(steps)).toBe(status);
      });
    });

  for (const [i, first] of ALL.entries())
    test(`${first} and any other: one answer in every order`, async () => {
      await rolledBack(async (tx) => {
        const after = await groupOfTwo(tx);
        for (const second of ALL.slice(i))
          for (const steps of everyWay(first, second))
            expect(await after(steps), JSON.stringify(steps)).toBe(SETTLED[first]);
      });
    });
});
