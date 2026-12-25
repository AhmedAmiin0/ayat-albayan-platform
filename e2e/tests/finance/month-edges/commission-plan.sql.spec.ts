import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import {
  assistantIn,
  CAIRO,
  child,
  clock,
  paidAt,
  planOf,
  RIYADH,
} from '../../../support/finance/month-edges';
import { pay, subscription } from '../../../support/sales/assistant';

// assistant_commission_plan by itself: what a package earns the assistant, and from which local
// day on. What becomes of the answer is in finance/assistant-commission*.sql.spec.ts.

const PERCENT = {
  commission_type: 'percent',
  commission_value: 10,
  commission_starts_on: '2026-02-01',
} as const;
const FIXED = { ...PERCENT, commission_type: 'fixed', commission_value: 75 } as const;
const IN_NOVEMBER = '2026-11-10T09:00:00Z';

test.describe('what a package earns the assistant', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a percent of the price in its currency, or the fixed amount in its own', async () => {
    await rolledBack(async (tx) => {
      const percent = await assistantIn(tx, RIYADH, PERCENT);
      const fixed = await assistantIn(tx, CAIRO, { ...FIXED, commission_currency: 'EGP' });
      const sub = await paidAt(tx, { student: await child(tx), price: 200, at: IN_NOVEMBER });
      const row = { subscription: sub, base: 200, baseCurrency: 'SAR' };
      const ofPercent = { ...row, type: 'percent', rate: 10, currency: 'SAR' };
      const ofFixed = { ...row, type: 'fixed', rate: 75, currency: 'EGP' };
      const renewal = { sub, kind: 'renewal' } as const;
      expect(await planOf(tx, { assistant: percent, sub })).toEqual([
        { ...ofPercent, amount: 20, share: 100 },
      ]);
      expect(await planOf(tx, { assistant: percent, ...renewal })).toEqual([
        { ...ofPercent, amount: 10, share: 50 },
      ]);
      expect(await planOf(tx, { assistant: fixed, sub })).toEqual([
        { ...ofFixed, amount: 75, share: 100 },
      ]);
      expect(await planOf(tx, { assistant: fixed, ...renewal })).toEqual([
        { ...ofFixed, amount: 37.5, share: 50 },
      ]);
    });
  });

  test('a percent of a package in dollars is in dollars, to the cent', async () => {
    await rolledBack(async (tx) => {
      const assistant = await assistantIn(tx, RIYADH, PERCENT);
      const own = { student: await child(tx), price: 80.55, at: IN_NOVEMBER, currency: 'USD' };
      const sub = await paidAt(tx, own);
      expect(await planOf(tx, { assistant, sub })).toMatchObject([
        { base: 80.55, baseCurrency: 'USD', amount: 8.06, currency: 'USD' },
      ]);
    });
  });

  test('nothing: not paid in full, free, already started, no terms, no such package', async () => {
    await rolledBack(async (tx) => {
      const assistant = await assistantIn(tx, RIYADH, PERCENT);
      const student = await child(tx);
      const part = await subscription(tx, student, { price: 200 });
      await pay(tx, part, { amount: 199, at: IN_NOVEMBER });
      const free = await subscription(tx, student, { price: 0 });
      const started = await subscription(tx, student, { price: 200, usedBefore: 1 });
      await pay(tx, started, { amount: 200, at: IN_NOVEMBER });
      for (const sub of [part, free, started, randomUUID()])
        expect(await planOf(tx, { assistant, sub })).toEqual([]);
      const sub = await paidAt(tx, { student, price: 200, at: IN_NOVEMBER });
      expect(await planOf(tx, { assistant, sub })).toHaveLength(1);
      expect(await planOf(tx, { assistant: await assistantIn(tx, CAIRO), sub })).toEqual([]);
    });
  });

  for (const tz of [RIYADH, CAIRO]) {
    test(`the terms begin at midnight of their first day, in ${tz}`, async () => {
      await rolledBack(async (tx) => {
        const assistant = await assistantIn(tx, tz, PERCENT);
        const student = await child(tx);
        const rows = async (local: string) => {
          const sub = await paidAt(tx, { student, price: 200, at: await clock(tx, local, tz) });
          return (await planOf(tx, { assistant, sub })).length;
        };
        expect(await rows('2026-01-31 21:00')).toBe(0);
        expect(await rows('2026-01-31 23:59:59.999')).toBe(0);
        expect(await rows('2026-02-01 00:00')).toBe(1);
        expect(await rows('2026-02-01 02:59:59.999')).toBe(1);
      });
    });
  }

  for (const { tz, brought } of [
    { tz: RIYADH, brought: '2026-03-01 00:30' },
    { tz: CAIRO, brought: '2026-03-01 23:30' },
  ])
    test(`a payment of the whole day of ${brought} counts, in ${tz}`, async () => {
      await rolledBack(async (tx) => {
        const assistant = await assistantIn(tx, tz, PERCENT);
        const student = await child(tx);
        const at = await clock(tx, brought, tz);
        const rows = async (local: string) => {
          const sub = await paidAt(tx, { student, price: 200, at: await clock(tx, local, tz) });
          return (await planOf(tx, { assistant, sub, brought: at })).length;
        };
        expect(await rows('2026-02-28 23:59:59.999')).toBe(0);
        expect(await rows('2026-03-01 00:00')).toBe(1);
      });
    });

  test('one instant is the last day in Cairo and the first in Riyadh', async () => {
    await rolledBack(async (tx) => {
      const at = await clock(tx, '2026-02-01 00:30', RIYADH);
      const sub = await paidAt(tx, { student: await child(tx), price: 200, at });
      const inRiyadh = await assistantIn(tx, RIYADH, PERCENT);
      const inCairo = await assistantIn(tx, CAIRO, PERCENT);
      expect(await planOf(tx, { assistant: inRiyadh, sub })).toHaveLength(1);
      expect(await planOf(tx, { assistant: inCairo, sub })).toEqual([]);
    });
  });

  test('renewals earn from one instant on, the same in every zone', async () => {
    await rolledBack(async (tx) => {
      const student = await child(tx);
      const before = await paidAt(tx, { student, price: 200, at: '2026-10-26T20:59:59.999Z' });
      const from = await paidAt(tx, { student, price: 200, at: '2026-10-26T21:00:00.000Z' });
      for (const tz of [RIYADH, CAIRO]) {
        const assistant = await assistantIn(tx, tz, PERCENT);
        expect(await planOf(tx, { assistant, sub: before, kind: 'renewal' })).toEqual([]);
        expect(await planOf(tx, { assistant, sub: before })).toHaveLength(1);
        expect(await planOf(tx, { assistant, sub: from, kind: 'renewal' })).toHaveLength(1);
      }
    });
  });
});
