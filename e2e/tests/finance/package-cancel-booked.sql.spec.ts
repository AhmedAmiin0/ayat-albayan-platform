import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { booked, cancelUnused, stateOf } from '../../support/finance/package-cancel';
import { code, pay } from '../../support/sales/assistant';
import { lesson } from '../../support/teaching/course-stop';

// cancel_unused_package (migration 20261129000100): the package, its rule and its booked lessons go in
// one transaction; a refusal leaves all three untouched.

const WEEK = [5, 9, 12, 16, 19, 23, 26, 30] as const;

test.describe('cancel_unused_package (20261129000100)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('an unpaid package with 8 booked lessons: cancelled with them, rule ended, student kept', async () => {
    await rolledBack(async (tx) => {
      const b = await booked(tx, { phone: '+966500001101', days: WEEK });
      const before = await stateOf(tx, b);
      const r = await cancelUnused(tx, b);
      expect(r.cancelled_lessons).toHaveLength(8);
      expect(r.ended_rules).toEqual([b.rule]);
      expect(await stateOf(tx, b)).toEqual({
        sub: 'cancelled',
        rule: 'ended',
        open: 0,
        cancelled: 8,
        student: before.student,
      });
      const [sub] =
        await tx`select cancel_kind, cancelled_by from public.subscriptions where id = ${b.sub}`;
      expect(sub).toEqual({ cancel_kind: 'unused', cancelled_by: b.actor });
      expect(before.student).not.toBe('churned');
    });
  });

  test('a payment refuses it: has_payments, and the rule and lessons are untouched', async () => {
    await rolledBack(async (tx) => {
      const b = await booked(tx, { phone: '+966500001102', days: WEEK });
      await pay(tx, b.sub, 50);
      const before = await stateOf(tx, b);
      expect(await code(tx, () => cancelUnused(tx, b))).toBe('has_payments');
      expect(await stateOf(tx, b)).toEqual(before);
    });
  });

  test('a held lesson refuses it: has_lessons, nothing half cancelled', async () => {
    await rolledBack(async (tx) => {
      const b = await booked(tx, { phone: '+966500001103', days: WEEK });
      await lesson(tx, { rule: b.rule, days: -1 });
      const before = await stateOf(tx, b);
      expect(await code(tx, () => cancelUnused(tx, b))).toBe('has_lessons');
      expect(await stateOf(tx, b)).toEqual(before);
      expect(before).toMatchObject({ sub: 'unpaid', rule: 'active', open: 8 });
    });
  });

  test('a cancelled package is already_cancelled; an unknown one subscription_not_found', async () => {
    await rolledBack(async (tx) => {
      const b = await booked(tx, { phone: '+966500001104', days: [5] });
      await cancelUnused(tx, b);
      expect(await code(tx, () => cancelUnused(tx, b))).toBe('already_cancelled');
      expect(await code(tx, () => cancelUnused(tx, { ...b, sub: crypto.randomUUID() }))).toBe(
        'subscription_not_found',
      );
    });
  });
});
