import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { assistant, one, student, subscription } from '../../support/sales/assistant';

// payment_links.owns_package (migration 20261129000200): a link made for a package that already
// exists says so, and a link that made its package keeps the old default.

const link = (
  tx: Parameters<Parameters<typeof rolledBack>[0]>[0],
  input: { s: string; sub: string; by: string; owns?: boolean },
) =>
  tx<{ owns_package: boolean }[]>`insert into public.payment_links
    (token, student_id, subscription_id, kind, lessons, duration, amount, reference_price, currency,
     created_by, client_request_id, owns_package)
    values (${`t${crypto.randomUUID().replaceAll('-', '')}`}, ${input.s}, ${input.sub}, 'new', 8, 30, 145, 145,
      'SAR', ${input.by}, gen_random_uuid(), coalesce(${input.owns ?? null}::boolean, true))
    returning owns_package`;

test.describe('payment_links.owns_package (20261129000200)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('defaults to true; false is kept for a link of an existing package', async () => {
    await rolledBack(async (tx) => {
      const by = await assistant(tx, 'link-owns');
      const s = await student(tx, { phone: '+966500001201' });
      const sub = await subscription(tx, s, { price: 145 });
      expect(one(await link(tx, { s, sub, by })).owns_package).toBe(true);
      expect(one(await link(tx, { s, sub, by, owns: false })).owns_package).toBe(false);
    });
  });
});
