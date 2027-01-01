import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import {
  assistantIn,
  CAIRO,
  child,
  clock,
  paidAt,
  RIYADH,
} from '../../../support/finance/month-edges';
import { generate } from '../../../support/sales/assistant';

// One invented year of packages paid in the first and last three hours of every month. The prices
// differ by hour and by month, so a payment that slips into the next month changes both totals.

const PERCENT = {
  commission_type: 'percent',
  commission_value: 10,
  commission_starts_on: '2000-01-01',
} as const;
const HOURS = [
  { last: false, time: '00:00', price: 100 },
  { last: false, time: '02:59:59.999', price: 200 },
  { last: true, time: '21:00', price: 400 },
  { last: true, time: '23:59:59.999', price: 800 },
];
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

const firstOf = (month: number): string => `2025-${String(month).padStart(2, '0')}-01`;
const lastOf = (month: number): string =>
  new Date(Date.UTC(2025, month, 0)).toISOString().slice(0, 10);

test.describe('a year of commissions paid at the edges of the months', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const tz of [RIYADH, CAIRO]) {
    test(`each statement holds the payments of its own month, in ${tz}`, async () => {
      await rolledBack(async (tx) => {
        const by = await assistantIn(tx, tz, PERCENT);
        for (const month of MONTHS)
          for (const { last, time, price } of HOURS) {
            const day = last ? lastOf(month) : firstOf(month);
            const at = await clock(tx, `${day} ${time}`, tz);
            await paidAt(tx, { student: await child(tx, { by }), price: price * month, at });
          }
        for (const month of MONTHS) {
          const { totals } = await generate(tx, by, firstOf(month));
          const commissions = 150 * month;
          expect(totals, firstOf(month)).toEqual({
            SAR: { salary: 0, commissions, adjustments: 0, total: commissions },
          });
        }
      });
    });
  }
});
