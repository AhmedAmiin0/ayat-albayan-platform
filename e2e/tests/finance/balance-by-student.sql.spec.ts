import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { booked } from '../../support/finance/package-cancel';

// The dashboard's task subjects read v_subscription_balance by student instead of by package
// (WorkRepo.taskSubjects): for every package in the seeded database both reads answer the same
// rows (two booked packages are added so the read is never empty). Rolled back; database only.

test.describe('v_subscription_balance by student = by package', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('every package keeps its balance, used lessons and ends', async () => {
    await rolledBack(async (tx) => {
      await booked(tx, { phone: '+966500001231', days: [-3, 2] });
      await booked(tx, { phone: '+966500001232', days: [-5] });
      const [diff] = await tx<{ packages: number; differ: number }[]>`
        with ids as (select id, student_id from public.subscriptions),
        by_package as (
          select b.* from public.v_subscription_balance b
          where b.subscription_id in (select id from ids)
        ),
        by_student as (
          select b.* from public.v_subscription_balance b
          where b.student_id in (select student_id from ids)
            and b.subscription_id in (select id from ids)
        )
        select (select count(*) from by_package)::int as packages,
          (select count(*) from ((select * from by_package except select * from by_student)
            union all (select * from by_student except select * from by_package)) d)::int as differ`;
      expect(diff?.packages).toBeGreaterThanOrEqual(2);
      expect(diff?.differ).toBe(0);
    });
  });
});
