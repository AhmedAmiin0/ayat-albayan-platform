import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { earningId, pastLesson, pay, teacherWithRates } from '../../support/finance/earnings';
import { cardRows } from '../../support/finance/finance-card';

// finance_card_totals (migration 20261203000100, docs/65 DATA-1): a lesson's cost is booked on the
// payouts page's rule, the teacher's own wall clock and month, and the paid share shows beside it.
// The range is read on the Riyadh wall clock (UTC+3); the teacher's zone is UTC+2 all year, so
// the teacher's clock is one hour behind it whatever the date.

const DAYS_AGO = 820;
const HOUR = 3_600_000;
const EXPENSE_MONTH = '2001-03-01';

async function zoneLesson(tx: Tx) {
  const t = await teacherWithRates(tx);
  await tx`update public.teachers set tz = 'Africa/Johannesburg' where id = ${t.id}`;
  const lesson = await pastLesson(tx, {
    teacher: t.id,
    minutes: 30,
    status: 'completed',
    daysAgo: DAYS_AGO,
  });
  const [l] = await tx<{ starts_at: Date }[]>`select starts_at from public.lessons
    where id = ${lesson}`;
  return { teacher: t.id, lesson, start: l?.starts_at.getTime() ?? 0 };
}

const iso = (ms: number) => new Date(ms).toISOString();
const NONE_UNRATED = { kind: 'unrated', month: '', currency: '', key: '', amount: 0, n: 0 };
const teacherMonth = (ms: number) => iso(ms + 2 * HOUR).slice(0, 7);

test.describe('finance card on the teacher month (20261203000100)', () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'database only: one run');
  });

  test('counts a lesson by the teacher wall clock, not the Riyadh instant', async () => {
    await rolledBack(async (tx) => {
      const { start } = await zoneLesson(tx);
      const inside = await cardRows(tx, {
        from: iso(start - HOUR),
        to: iso(start),
        month: EXPENSE_MONTH,
      });
      const outside = await cardRows(tx, {
        from: iso(start),
        to: iso(start + HOUR),
        month: EXPENSE_MONTH,
      });
      const month = teacherMonth(start);
      expect(inside).toEqual([
        { kind: 'cost', month, currency: 'EGP', key: 'unknown', amount: 50, n: 1 },
        NONE_UNRATED,
      ]);
      expect(outside).toEqual([NONE_UNRATED]);
    });
  });

  test('adds the paid share of the same lessons as a paid row', async () => {
    await rolledBack(async (tx) => {
      const { teacher, lesson, start } = await zoneLesson(tx);
      const earning = await earningId(tx, lesson);
      await pay(tx, { teacher, amount: 20, items: [{ earning_id: earning, amount: 20 }] });
      const rows = await cardRows(tx, {
        from: iso(start - HOUR),
        to: iso(start),
        month: EXPENSE_MONTH,
      });
      const month = teacherMonth(start);
      expect(rows).toEqual([
        { kind: 'cost', month, currency: 'EGP', key: 'unknown', amount: 50, n: 1 },
        { kind: 'paid', month, currency: 'EGP', key: '', amount: 20, n: 1 },
        NONE_UNRATED,
      ]);
    });
  });
});
