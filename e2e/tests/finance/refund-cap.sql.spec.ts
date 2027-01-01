import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import type { Sql } from 'postgres';
import { errorCode, errorMessage } from '../../support/core/db-error';
import { rolledBack, type Tx } from '../../support/core/rls';
import { withSql } from '../../support/core/schedule';
import { dropPaid, paidPackage, refund, refunded } from '../../support/finance/refund-cap';
import { gate, secondSession } from '../../support/messaging/crm-contacts/race';
import { code, pay, student, subscription } from '../../support/sales/assistant';

// Migration 20261229000510: refunds of one package wait on each other, so together they never pass
// what was paid. The races use two real sessions; committed rows are deleted.

type Write = (tx: Tx) => Promise<void>;

/** `held` runs and keeps its transaction open until `second` waits on it (or has finished). */
async function race(sql: Sql, held: Write, second: Write): Promise<unknown> {
  const [taken, release] = [gate(), gate()];
  const first = sql.begin(async (tx) => {
    await held(tx);
    taken.open();
    await release.wait;
  });
  await Promise.race([taken.wait, first]);
  const other = secondSession(second);
  const refused = (e: unknown) => ({ code: errorCode(e), text: errorMessage(e) });
  const outcome = other.run.then(() => 'ok', refused);
  await other.blocked();
  release.open();
  await first;
  return outcome;
}

async function onPaidPackage(run: (sql: Sql, sub: string) => Promise<void>): Promise<void> {
  await withSql(async (sql) => {
    const c = await paidPackage(sql);
    try {
      await run(sql, c.sub);
    } finally {
      await dropPaid(sql, c);
    }
  });
}

test.describe('refunds of one package never pass what was paid', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('down to zero and not a halala below; a payment is never capped', async () => {
    await rolledBack(async (tx) => {
      const st = await student(tx, { phone: '+966500001081' });
      const sub = await subscription(tx, st, { price: 200 });
      const other = await subscription(tx, st, { price: 90 });
      const refundOf = (amount: number) => code(tx, () => pay(tx, sub, { amount, kind: 'refund' }));
      await pay(tx, other, 90);
      expect(await refundOf(1), 'nothing paid on this package').toBe('refund_exceeds_paid');
      await pay(tx, sub, 200);
      expect(await refundOf(200.01)).toBe('refund_exceeds_paid');
      expect([await refundOf(150), await refundOf(50.01)]).toEqual(['ok', 'refund_exceeds_paid']);
      expect([await refundOf(50), await refundOf(0.01)]).toEqual(['ok', 'refund_exceeds_paid']);
      expect(await code(tx, () => pay(tx, sub, 500))).toBe('ok');
      expect(await refundOf(500)).toBe('ok');
    });
  });

  test('two refunds at once: the second waits, then is refused', async () => {
    await onPaidPackage(async (sql, sub) => {
      const outcome = await race(
        sql,
        (tx) => refund(tx, sub, { amount: 150, request: randomUUID() }),
        (tx) => refund(tx, sub, { amount: 100, request: randomUUID() }),
      );
      expect(outcome).toEqual({ code: 'P0001', text: 'refund_exceeds_paid' });
      expect(await refunded(sql, sub)).toBe(150);
    });
  });

  test('two refunds at once that both fit are both kept', async () => {
    await onPaidPackage(async (sql, sub) => {
      const outcome = await race(
        sql,
        (tx) => refund(tx, sub, { amount: 120, request: randomUUID() }),
        (tx) => refund(tx, sub, { amount: 80, request: randomUUID() }),
      );
      expect(outcome).toBe('ok');
      expect(await refunded(sql, sub)).toBe(200);
    });
  });

  test('one form sent twice at once meets its own unique id, not the cap', async () => {
    await onPaidPackage(async (sql, sub) => {
      const form = { amount: 200, request: randomUUID() };
      const outcome = await race(
        sql,
        (tx) => refund(tx, sub, form),
        (tx) => refund(tx, sub, form),
      );
      expect(outcome).toMatchObject({ code: '23505' });
      expect(outcome).toMatchObject({ text: expect.stringContaining('client_request_id') });
      expect(await refunded(sql, sub)).toBe(200);
    });
  });

  test('a row that only points at the package never waits for a refund in progress', async () => {
    await onPaidPackage(async (sql, sub) => {
      const outcome = await race(
        sql,
        (tx) => refund(tx, sub, { amount: 100, request: randomUUID() }),
        async (tx) => {
          await tx`select 1 from public.subscriptions where id = ${sub} for key share nowait`;
        },
      );
      expect(outcome).toBe('ok');
    });
  });

  test('a waiting refund holds no lock of its own, so the first writer cannot deadlock', async () => {
    await onPaidPackage(async (sql, sub) => {
      const [shared, release] = [gate(), gate()];
      const first = sql.begin(async (tx) => {
        await tx`select 1 from public.subscriptions where id = ${sub} for share`;
        shared.open();
        await release.wait;
        await tx`select 1 from public.subscriptions where id = ${sub} for update`;
      });
      await shared.wait;
      const other = secondSession((tx) => refund(tx, sub, { amount: 100, request: randomUUID() }));
      const outcomes = Promise.all([first, other.run].map((p) => p.then(() => 'ok', errorCode)));
      await other.blocked();
      release.open();
      expect(await outcomes).toEqual(['ok', 'ok']);
    });
  });
});
