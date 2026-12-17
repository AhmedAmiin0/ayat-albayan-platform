import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import {
  booked,
  cancelUnused,
  moved,
  pauseTook,
  refusal,
  startedPause,
  stateOf,
} from '../../support/finance/package-cancel';
import { code, pay } from '../../support/sales/assistant';
import { lesson } from '../../support/teaching/course-stop';

// cancel_unused_package (20261129000100, 20261130000100): the package, its rule and its booked
// lessons go in one transaction; a refusal leaves all three untouched.

const WEEK = [5, 9, 12, 16, 19, 23, 26, 30] as const;

test.describe('cancel_unused_package (20261129000100)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('an unpaid package with 8 booked lessons: cancelled with them, rule ended', async () => {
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
      expect(await refusal(tx, b)).toBe('has_payments');
      expect(await stateOf(tx, b)).toEqual(before);
    });
  });

  test('a held lesson refuses it: has_lessons, nothing half cancelled', async () => {
    await rolledBack(async (tx) => {
      const b = await booked(tx, { phone: '+966500001103', days: WEEK });
      await lesson(tx, { rule: b.rule, days: -1 });
      const before = await stateOf(tx, b);
      expect(await refusal(tx, b)).toBe('has_lessons');
      expect(await stateOf(tx, b)).toEqual(before);
      expect(before).toMatchObject({ sub: 'unpaid', rule: 'active', open: 8 });
    });
  });

  test('a rule that never ran ends the day before it starts (20261219000400)', async () => {
    await rolledBack(async (tx) => {
      const b = await booked(tx, { phone: '+966500001109', days: WEEK });
      await tx`update public.schedule_rules set starts_on = current_date + 4 where id = ${b.rule}`;
      await cancelUnused(tx, b);
      const [row] = await tx`select status, ends_on = starts_on - 1 as never_ran
        from public.schedule_rules where id = ${b.rule}`;
      expect(row).toEqual({ status: 'ended', never_ran: true });
    });
  });

  test('a cancelled package is already_cancelled; an unknown one is not found', async () => {
    await rolledBack(async (tx) => {
      const b = await booked(tx, { phone: '+966500001104', days: [5] });
      await cancelUnused(tx, b);
      expect(await code(tx, () => cancelUnused(tx, b))).toBe('already_cancelled');
      expect(await code(tx, () => cancelUnused(tx, { ...b, sub: crypto.randomUUID() }))).toBe(
        'subscription_not_found',
      );
    });
  });

  test('a started dated pause on its rule refuses it: has_lessons, nothing touched', async () => {
    await rolledBack(async (tx) => {
      const b = await booked(tx, { phone: '+966500001105', days: WEEK });
      await startedPause(tx, b);
      const before = await stateOf(tx, b);
      expect(await refusal(tx, b)).toBe('has_lessons');
      expect(await stateOf(tx, b)).toEqual(before);
      expect(before).toMatchObject({ sub: 'paused', rule: 'paused', open: 8, cancelled: 0 });
      const [pause] = await tx`select resumed_at from public.course_pauses where student_id = ${b.student}`;
      expect(pause).toEqual({ resumed_at: null });
    });
  });

  test('a moved lesson is not held: the replacement is cancelled and the tombstone stays', async () => {
    await rolledBack(async (tx) => {
      const b = await booked(tx, { phone: '+966500001106', days: [5] });
      const tombstone = await moved(tx, b, 3);
      const r = await cancelUnused(tx, b);
      expect(r.cancelled_lessons).toEqual(b.lessons);
      expect(await stateOf(tx, b)).toMatchObject({ sub: 'cancelled', rule: 'ended', cancelled: 1 });
      const [row] = await tx`select status::text from public.lessons where id = ${tombstone}`;
      expect(row).toEqual({ status: 'rescheduled' });
    });
  });

  test('a paused rule with no open pause is ended with the package', async () => {
    await rolledBack(async (tx) => {
      const b = await booked(tx, { phone: '+966500001107', days: WEEK });
      await tx`update public.schedule_rules set status = 'paused' where id = ${b.rule}`;
      const r = await cancelUnused(tx, b);
      expect(r.ended_rules).toEqual([b.rule]);
      expect(await stateOf(tx, b)).toMatchObject({ sub: 'cancelled', rule: 'ended', cancelled: 8 });
    });
  });

  test('a lesson an open pause took stays cancelled when that pause is resumed', async () => {
    await rolledBack(async (tx) => {
      const b = await booked(tx, { phone: '+966500001108', days: WEEK });
      const pause = await pauseTook(tx, b);
      await cancelUnused(tx, b);
      await tx`select public.course_pause_restore(${pause}, now())`;
      expect(await stateOf(tx, b)).toMatchObject({ open: 0, cancelled: 8 });
    });
  });
});
