import { expect, test } from '@playwright/test';
import { dbError } from '../../support/core/db-error';
import { rolledBack, type Tx } from '../../support/core/rls';
import { booked } from '../../support/finance/package-cancel';
import { pay } from '../../support/sales/assistant';

// subscriptions_currency_unpaid (20261130000100): a package with a payment keeps its currency.

const setCurrency = (tx: Tx, sub: string) =>
  tx`update public.subscriptions
        set currency = case when currency = 'SAR' then 'OMR' else 'SAR' end where id = ${sub}`;

test.describe('package currency with a payment (20261130000100)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a package without a payment changes currency', async () => {
    await rolledBack(async (tx) => {
      const b = await booked(tx, { phone: '+966500001201', days: [5] });
      const before = await tx`select currency from public.subscriptions where id = ${b.sub}`;
      await setCurrency(tx, b.sub);
      const after = await tx`select currency from public.subscriptions where id = ${b.sub}`;
      expect(after[0]?.currency).not.toBe(before[0]?.currency);
    });
  });

  test('a package with a payment refuses it: package_not_unpaid, currency unchanged', async () => {
    await rolledBack(async (tx) => {
      const b = await booked(tx, { phone: '+966500001202', days: [5] });
      await pay(tx, b.sub, 50);
      const before = await tx`select currency from public.subscriptions where id = ${b.sub}`;
      const failed = await tx.savepoint(() => setCurrency(tx, b.sub)).then(
        () => null,
        (e: unknown) => dbError(e),
      );
      expect(failed?.message).toContain('package_not_unpaid');
      expect(failed?.code).toBe('P0001');
      const after = await tx`select currency from public.subscriptions where id = ${b.sub}`;
      expect(after).toEqual(before);
    });
  });
});
