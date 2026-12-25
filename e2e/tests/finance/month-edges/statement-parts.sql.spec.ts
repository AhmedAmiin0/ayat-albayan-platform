import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { assistantIn, CAIRO, child, paidAt, RIYADH } from '../../../support/finance/month-edges';
import { code, generate, one, pay } from '../../../support/sales/assistant';

// build_assistant_statement: which salary, commissions and corrections a month's draft takes. The
// steps from draft to paid are in finance/assistant-statements.sql.spec.ts.

const PERCENT = {
  commission_type: 'percent',
  commission_value: 10,
  commission_starts_on: '2000-01-01',
} as const;
const [JANUARY, FEBRUARY, MARCH] = ['2026-01-01', '2026-02-01', '2026-03-01'] as const;
const NONE = { salary: 0, commissions: 0, adjustments: 0, total: 0 };

const build = (tx: Tx, statement: string) =>
  tx<{ totals: unknown }[]>`select public.build_assistant_statement(${statement}) as totals`;

const correction = (tx: Tx, by: string, c: { month: string; amount: number; currency: string }) =>
  tx`insert into public.assistant_adjustments
    (assistant_id, kind, amount, currency, reason, effective_month)
    values (${by}, 'manual', ${c.amount}, ${c.currency}, 'تصحيح', ${c.month})`;

/** Another assistant with money of January: none of it is the first one's. */
async function someoneElse(tx: Tx) {
  const by = await assistantIn(tx, CAIRO, PERCENT);
  const student = await child(tx, { by });
  await paidAt(tx, { student, price: 7000, at: '2026-01-15T09:00:00Z' });
  await correction(tx, by, { month: JANUARY, amount: 900, currency: 'SAR' });
}

const corrections = async (tx: Tx, by: string) =>
  one(
    await tx<{ n: number }[]>`select count(*)::int as n from public.assistant_adjustments
      where assistant_id = ${by}`,
  ).n;

test.describe('what the draft of a month takes', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('commissions an earlier month left behind, none of a later one', async () => {
    await rolledBack(async (tx) => {
      const by = await assistantIn(tx, RIYADH, PERCENT);
      const paid = async (price: number, at: string) =>
        paidAt(tx, { student: await child(tx, { by }), price, at });
      await paid(100, '2026-01-15T09:00:00Z');
      await paid(200, '2026-02-15T09:00:00Z');
      await paid(400, '2026-03-15T09:00:00Z');
      await someoneElse(tx);
      const february = await generate(tx, by, FEBRUARY);
      expect(february.totals).toEqual({ SAR: { ...NONE, commissions: 30, total: 30 } });
      const march = await generate(tx, by, MARCH);
      expect(march.totals).toEqual({ SAR: { ...NONE, commissions: 40, total: 40 } });
    });
  });

  for (const tz of [RIYADH, CAIRO]) {
    test(`a whole salary for a month it begins in, even on the last day, in ${tz}`, async () => {
      await rolledBack(async (tx) => {
        const salary = { salary_amount: 1000, salary_currency: 'EGP' };
        const by = await assistantIn(tx, tz, { ...salary, salary_starts_on: '2026-02-28' });
        expect((await generate(tx, by, JANUARY)).totals).toEqual({});
        expect((await generate(tx, by, FEBRUARY)).totals).toEqual({
          EGP: { ...NONE, salary: 1000, total: 1000 },
        });
      });
    });
  }

  test('corrections up to its month, each currency by itself', async () => {
    await rolledBack(async (tx) => {
      const by = await assistantIn(tx, RIYADH, PERCENT);
      await correction(tx, by, { month: JANUARY, amount: 5, currency: 'SAR' });
      await correction(tx, by, { month: FEBRUARY, amount: -7.5, currency: 'EGP' });
      await correction(tx, by, { month: MARCH, amount: 11, currency: 'SAR' });
      await someoneElse(tx);
      const { statement_id: id, totals } = await generate(tx, by, FEBRUARY);
      const taken = {
        EGP: { ...NONE, adjustments: -7.5, total: -7.5 },
        SAR: { ...NONE, adjustments: 5, total: 5 },
      };
      expect(totals).toEqual(taken);
      expect(one(await build(tx, id)).totals).toEqual(taken);
    });
  });

  test('a commission taken back after the approval leaves no correction behind', async () => {
    await rolledBack(async (tx) => {
      const by = await assistantIn(tx, RIYADH, PERCENT);
      const at = '2026-02-15T09:00:00Z';
      const sub = await paidAt(tx, { student: await child(tx, { by }), price: 200, at });
      const { statement_id: id } = await generate(tx, by, FEBRUARY);
      await tx`select public.approve_assistant_statement(${id}, null)`;
      await pay(tx, sub, { amount: 200, kind: 'refund' });
      expect(await corrections(tx, by)).toBe(1);
      await tx`update public.assistant_statements
        set status = 'draft', approved_at = null where id = ${id}`;
      expect(one(await build(tx, id)).totals).toEqual({});
      expect(await corrections(tx, by)).toBe(0);
    });
  });

  test('refused: a statement that is not there, or no longer a draft', async () => {
    await rolledBack(async (tx) => {
      const by = await assistantIn(tx, RIYADH, PERCENT);
      await correction(tx, by, { month: FEBRUARY, amount: 5, currency: 'SAR' });
      const { statement_id: id } = await generate(tx, by, FEBRUARY);
      expect(await code(tx, () => build(tx, randomUUID()))).toBe('statement_not_found');
      await tx`select public.approve_assistant_statement(${id}, null)`;
      expect(await code(tx, () => build(tx, id))).toBe('invalid_transition');
    });
  });
});
