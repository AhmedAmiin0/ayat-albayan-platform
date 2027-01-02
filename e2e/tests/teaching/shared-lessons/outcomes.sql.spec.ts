import { expect, test } from '@playwright/test';
import type { Attendance } from '@ab/catalog';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { setSettingTx } from '../../../support/finance/pay-rule';
import { everyOrder, submitReport, undone } from '../../../support/teaching/seat-lessons';
import { settleItself, toldOf, twoFamilies, usedOf } from '../../../support/teaching/shared-lessons';
import type { Families, Told } from '../../../support/teaching/shared-lessons';

// Migration 20261230000200: on a lesson on a package with students of two families each report
// speaks for its own child, whichever comes first and whether or not the job closed it meanwhile.

type Step = 'job' | [of: number, attendance: Attendance];
const ALL: Attendance[] = ['on_time', 'late', 'absent', 'excused'];
/** Both told: the first of these that one of them says. */
const SETTLED = { on_time: 'completed', late: 'late', absent: 'no_show', excused: 'excused' };
const UNTOLD: Told['children'][0] = [null, true];

const run = async (tx: Tx, families: Families, steps: Step[]) => {
  for (const step of steps)
    await (step === 'job'
      ? settleItself(tx, families)
      : submitReport(tx, { lesson: families.lesson, of: step[0], attendance: step[1] }));
};
const own = (said: Attendance): Told['children'][0] => [said, said !== 'excused'];

/** Both reports in either order, the job never, before, between or after them. */
const everyWay = (first: Attendance, second: Attendance): Step[][] => {
  const reports: Step[] = [
    [0, first],
    [1, second],
  ];
  return [reports, [...reports].reverse()].flatMap((pair) => [
    pair,
    ...[0, 1, 2].map((at): Step[] => [...pair.slice(0, at), 'job', ...pair.slice(at)]),
  ]);
};

test.describe('the reports of two families on one lesson', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const [name, steps, status, pays, first] of [
    ['one came: held at once, paid', [[0, 'on_time']], 'completed', '70.00', own('on_time')],
    ['one away: still open', [[0, 'absent']], 'scheduled', null, own('absent')],
    ['one excused: still open', [[0, 'excused']], 'scheduled', null, own('excused')],
    ['one late: still open', [[0, 'late']], 'scheduled', null, own('late')],
    ['closed by itself, then one away: held', ['job', [0, 'absent']], 'completed', '70.00', own('absent')],
    [
      'corrected to away: held stays until the other report',
      [
        [0, 'on_time'],
        [0, 'absent'],
      ],
      'completed',
      '70.00',
      own('absent'),
    ],
  ] satisfies [string, Step[], string, string | null, Told['children'][0]][])
    test(`${name}, the other child untouched`, async () => {
      await rolledBack(async (tx) => {
        const families = await twoFamilies(tx);
        await run(tx, families, steps);
        expect(await toldOf(tx, families)).toEqual({ status, pays, children: [first, UNTOLD] });
      });
    });

  test('held with an unpaid earning, then both away: nobody came and the earning goes', async () => {
    await rolledBack(async (tx) => {
      const families = await twoFamilies(tx);
      await run(tx, families, ['job', [0, 'absent']]);
      expect(await toldOf(tx, families)).toMatchObject({ status: 'completed', pays: '70.00' });
      await run(tx, families, [[1, 'absent']]);
      expect(await toldOf(tx, families)).toMatchObject({ status: 'no_show', pays: null });
      expect(await usedOf(tx, families)).toEqual([1, 1]);
    });
  });

  for (const [i, first] of ALL.entries())
    test(`${first} and any other: one answer in every order, each child as its report says`, async () => {
      await rolledBack(async (tx) => {
        const families = await twoFamilies(tx);
        for (const second of ALL.slice(i))
          for (const steps of everyWay(first, second)) {
            const seen = await undone(tx, async (sp) => {
              await run(sp, families, steps);
              return { ...(await toldOf(sp, families)), used: await usedOf(sp, families) };
            });
            expect(seen, JSON.stringify(steps)).toEqual({
              status: SETTLED[first],
              pays: first === 'on_time' ? '70.00' : null,
              children: [own(first), own(second)],
              used: [first, second].map((said) => (said === 'excused' ? 0 : 1)),
            });
          }
      });
    });

  for (const [paid, pays] of [
    [true, '70.00'],
    [false, null],
  ] as const)
    test(`late and away: late, paid by the setting of the academy (${String(paid)})`, async () => {
      await rolledBack(async (tx) => {
        await setSettingTx(tx, 'payout_count_late', paid);
        const families = await twoFamilies(tx);
        await run(tx, families, [
          [0, 'late'],
          [1, 'absent'],
        ]);
        expect(await toldOf(tx, families)).toMatchObject({ status: 'late', pays });
      });
    });

  test('two brothers and a child of another family: nobody is written for anybody else', async () => {
    await rolledBack(async (tx) => {
      const families = await twoFamilies(tx, 1);
      const reports: [number, Attendance][] = [
        [0, 'absent'],
        [1, 'late'],
        [2, 'excused'],
      ];
      for (const order of everyOrder(reports)) {
        const seen = await undone(tx, async (sp) => {
          const after = [];
          for (const report of order) {
            await run(sp, families, [report]);
            after.push(await toldOf(sp, families));
          }
          return after;
        });
        for (const [n, { status, children }] of seen.entries()) {
          const told = order.slice(0, n + 1);
          const want = reports.map(([of, said]) =>
            told.some(([by]) => by === of) ? own(said) : UNTOLD,
          );
          expect(children, JSON.stringify(told)).toEqual(want);
          expect(status).toBe(n === 2 ? 'late' : 'scheduled');
        }
      }
    });
  });
});
