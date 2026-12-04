import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { pastLesson, teacherWithRates } from '../../support/finance/earnings';
import { cardRows, paidPackage, payAt, studentOf } from '../../support/finance/finance-card';

// finance_card_totals (migration 20261203000200, docs/65 DATA-6): a student flagged as a test
// record adds no payment and no lesson cost share; a real student on the same lesson still does.
// The window is one hour of a day long past, so no other seeded data falls in it.

const DAYS_AGO = 840;
const HOUR = 3_600_000;
const EXPENSE_MONTH = '2001-03-01';

async function sharedLesson(tx: Tx) {
  const t = await teacherWithRates(tx);
  await tx`update public.teachers set tz = 'Asia/Riyadh' where id = ${t.id}`;
  const lesson = await pastLesson(tx, {
    teacher: t.id,
    minutes: 30,
    status: 'completed',
    daysAgo: DAYS_AGO,
  });
  const [l] = await tx<{ starts_at: Date }[]>`select starts_at from public.lessons
    where id = ${lesson}`;
  return { lesson, start: l?.starts_at.getTime() ?? 0 };
}

const iso = (ms: number) => new Date(ms).toISOString();
const hourOf = (start: number) => ({
  from: iso(start),
  to: iso(start + HOUR),
  month: EXPENSE_MONTH,
});
const NONE_UNRATED = { kind: 'unrated', month: '', currency: '', key: '', amount: 0, n: 0 };

test.describe('finance card without test students (20261203000200)', () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'database only: one run');
  });

  test('leaves out the payment and cost share of a test student', async () => {
    await rolledBack(async (tx) => {
      const { lesson, start } = await sharedLesson(tx);
      const real = await studentOf(tx, { phone: '+966511100301', source: 'referral', lesson });
      const fake = await studentOf(tx, { phone: '+966511100302', source: 'facebook_ad', lesson });
      await tx`update public.students set is_test = true where id = ${fake}`;
      const at = iso(start + 10 * 60_000);
      const realSub = await paidPackage(tx, { student: real, currency: 'SAR', fxRate: null });
      const fakeSub = await paidPackage(tx, { student: fake, currency: 'SAR', fxRate: null });
      await payAt(tx, realSub, { amount: 100, at });
      await payAt(tx, fakeSub, { amount: 70, at });
      const month = iso(start + 3 * HOUR).slice(0, 7);
      const rows = await cardRows(tx, hourOf(start));
      expect(rows).toEqual([
        { kind: 'cost', month, currency: 'EGP', key: 'referral', amount: 25, n: 1 },
        { kind: 'payment', month, currency: 'SAR', key: 'referral', amount: 100, n: 1 },
        NONE_UNRATED,
      ]);
    });
  });

  test('a lesson whose only student is a test record adds no cost', async () => {
    await rolledBack(async (tx) => {
      const { lesson, start } = await sharedLesson(tx);
      const fake = await studentOf(tx, { phone: '+966511100303', source: null, lesson });
      await tx`update public.students set is_test = true where id = ${fake}`;
      const rows = await cardRows(tx, hourOf(start));
      expect(rows).toEqual([NONE_UNRATED]);
    });
  });
});
