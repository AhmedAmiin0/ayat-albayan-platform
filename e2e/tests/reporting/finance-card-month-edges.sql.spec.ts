import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { cardRows } from '../../support/finance/finance-card';
import { CAIRO, child, clock, paidAt, RIYADH } from '../../support/finance/month-edges';
import { lessonRow, teacherRow } from '../../support/teaching/lesson-rows';

// finance_card_totals over an invented year, 2003, that no other row is in: payments fall into
// months on Riyadh's clock, lessons on the teacher's own. The amounts differ by month, so one that
// slips into the next month changes both.

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const monthOf = (month: number): string => `2003-${String(month).padStart(2, '0')}`;
const lastOf = (month: number): string =>
  new Date(Date.UTC(2003, month, 0)).toISOString().slice(0, 10);

async function yearOf(tx: Tx, kind: string): Promise<Record<string, [number, number]>> {
  const from = await clock(tx, '2003-01-01 00:00', RIYADH);
  const to = await clock(tx, '2004-01-01 00:00', RIYADH);
  const rows = await cardRows(tx, { from, to, month: '2003-01-01' });
  const own = rows.filter((row) => row.kind === kind);
  return Object.fromEntries(own.map(({ month, amount, n }) => [month, [amount, n]]));
}

test.describe('the finance card at the edges of the months', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a payment belongs to its month in Riyadh', async () => {
    await rolledBack(async (tx) => {
      const student = await child(tx);
      for (const month of MONTHS) {
        const first = await clock(tx, `${monthOf(month)}-01 00:00`, RIYADH);
        const last = await clock(tx, `${lastOf(month)} 23:59:59.999`, RIYADH);
        await paidAt(tx, { student, price: 10 * month, at: first });
        await paidAt(tx, { student, price: 100 * month, at: last });
      }
      expect(await yearOf(tx, 'payment')).toEqual(
        Object.fromEntries(MONTHS.map((month) => [monthOf(month), [110 * month, 2]])),
      );
    });
  });

  for (const tz of [RIYADH, CAIRO]) {
    test(`a lesson belongs to its month on the clock of a teacher in ${tz}`, async () => {
      await rolledBack(async (tx) => {
        const teacher = await teacherRow(tx, { rate30: 50, rate45: 70, rate60: 90 });
        await tx`update public.teachers set tz = ${tz} where id = ${teacher}`;
        const held = async (local: string, minutes: number) => {
          const at = await clock(tx, local, tz);
          await lessonRow(tx, { teacher, at, minutes, status: 'completed' });
        };
        for (const month of MONTHS) {
          await held(`${monthOf(month)}-01 00:00`, 30);
          await held(`${lastOf(month)} 23:00`, month % 2 === 0 ? 60 : 45);
        }
        expect(await yearOf(tx, 'cost')).toEqual(
          Object.fromEntries(MONTHS.map((m) => [monthOf(m), [m % 2 === 0 ? 140 : 120, 2]])),
        );
      });
    });
  }
});
