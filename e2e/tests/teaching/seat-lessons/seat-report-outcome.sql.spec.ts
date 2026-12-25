import { expect, test } from '@playwright/test';
import type { Attendance } from '@ab/catalog';
import { rolledBack, type Tx, userId } from '../../../support/core/rls';
import { USERS } from '../../../support/core/users';
import { childRow, teacherRow } from '../../../support/teaching/lesson-rows';
import {
  everyOrder,
  type ReportedLesson,
  reportedLesson,
  seatRule,
  statusOf,
  submitReport,
  undone,
} from '../../../support/teaching/seat-lessons';

// R-GRP-04, migration 20261229000870: the reports of two children of a group settle their lesson,
// whichever comes first and whether or not the room was read before them.

type Step = 'room' | [of: number, attendance: Attendance];

const ALL: Attendance[] = ['on_time', 'late', 'absent', 'excused'];
/** When every child has a report: the first of these that one of them says. Late is there too. */
const SETTLED = { on_time: 'completed', late: 'completed', absent: 'no_show', excused: 'excused' };

/** The room saw the teacher and a child: the job closes the lesson when it is still open. */
const roomSaw = (tx: Tx, { id }: ReportedLesson) =>
  tx`update public.lessons set status = 'completed'
     where id = ${id} and status in ('scheduled', 'confirmed')`;

/** A fresh lesson of a group with this many children, none reported yet. */
async function reportedGroup(tx: Tx, size: number) {
  const teacher = await teacherRow(tx);
  const { id: rule } = await seatRule(tx, { teacher });
  const children = [];
  for (let i = 0; i < size; i += 1) children.push(await childRow(tx));
  return reportedLesson(tx, { teacher, rule, children });
}

/** What the steps leave it at. */
async function group(tx: Tx, size = 2) {
  const lesson = await reportedGroup(tx, size);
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
        const after = await group(tx);
        expect(await after(steps)).toBe(status);
      });
    });

  test('one late, one away, one excused: held, whoever is reported last', async () => {
    await rolledBack(async (tx) => {
      const after = await group(tx, 3);
      const reports: Step[] = [
        [0, 'late'],
        [1, 'absent'],
        [2, 'excused'],
      ];
      for (const steps of everyOrder(reports))
        expect(await after(steps), JSON.stringify(steps)).toBe('completed');
    });
  });

  test('the line of the history names who sent the report that settled the lesson', async () => {
    await rolledBack(async (tx) => {
      const lesson = await reportedGroup(tx, 2);
      const actor = await userId(tx, USERS.teacher.email);
      await submitReport(tx, { lesson, of: 1, attendance: 'late', actor });
      const lines = await tx`select actor_id, action, before, after from public.audit_log
        where entity = 'lessons' and entity_id = ${lesson.id}`;
      const after = { status: 'completed', via: 'report', report_id: lesson.reports[1]?.id };
      expect([...lines]).toEqual([
        { actor_id: actor, action: 'status_change', before: { status: 'scheduled' }, after },
      ]);
    });
  });

  for (const [i, first] of ALL.entries())
    test(`${first} and any other: one answer in every order`, async () => {
      await rolledBack(async (tx) => {
        const after = await group(tx);
        for (const second of ALL.slice(i))
          for (const steps of everyWay(first, second))
            expect(await after(steps), JSON.stringify(steps)).toBe(SETTLED[first]);
      });
    });
});
