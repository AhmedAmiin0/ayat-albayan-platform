import { describe, expect, it } from 'vitest';
import { planEarningSync } from './earning-sync';
import type { SyncEarning, SyncInput, SyncLesson } from './earning-sync';

const RATES = { 30: 50, 45: 70, 60: 90, 90: null };
const earning = (patch: Partial<SyncEarning> = {}): SyncEarning => ({
  teacherId: 't1', minutes: 45, rate: 70, amount: 70, paid_amount: 0, status: 'earned', ...patch,
});
const input = (
  patch: Partial<SyncInput> & { status?: string; minutes?: number } = {},
): SyncInput => ({
  lesson: { status: patch.status ?? 'completed', minutes: patch.minutes ?? 45, teacherId: 't1' },
  earning: patch.earning ?? null,
  rates: RATES,
  countLate: patch.countLate ?? false,
  countNoShow: patch.countNoShow ?? false,
});

describe('planEarningSync: which lessons count (payout_count_late / payout_count_no_show)', () => {
  it('completed → an earning at the teacher rate for its length', () => {
    expect(planEarningSync(input())).toEqual({ kind: 'insert', rate: 70, amount: 70 });
  });

  it('late and no_show count only when the owner turned them on', () => {
    expect(planEarningSync(input({ status: 'late' }))).toEqual({ kind: 'none' });
    expect(planEarningSync(input({ status: 'late', countLate: true }))).toMatchObject({ kind: 'insert' });
    expect(planEarningSync(input({ status: 'no_show' }))).toEqual({ kind: 'none' });
    expect(planEarningSync(input({ status: 'no_show', countNoShow: true }))).toMatchObject({ kind: 'insert' });
    expect(planEarningSync(input({ status: 'late', countNoShow: true }))).toEqual({ kind: 'none' });
  });

  it('other statuses never count; a standard length without a rate: nothing', () => {
    for (const status of ['scheduled', 'confirmed', 'cancelled', 'excused']) expect(planEarningSync(input({ status }))).toEqual({ kind: 'none' });
    expect(planEarningSync(input({ minutes: 90 }))).toEqual({ kind: 'none' });
  });

  it('an unusual length is pro-rated from the nearest rate (R-PAY-02)', () => {
    expect(planEarningSync(input({ minutes: 50 }))).toEqual({ kind: 'insert', rate: 77.78, amount: 77.78 });
  });

  it('a trial lesson counts only with payout_count_trials', () => {
    const trial = input();
    expect(planEarningSync({ ...trial, lesson: { ...trial.lesson, isTrial: true } })).toEqual({ kind: 'none' });
    expect(planEarningSync({ ...trial, countTrials: true, lesson: { ...trial.lesson, isTrial: true } })).toMatchObject({ kind: 'insert' });
  });
});

describe('planEarningSync: a corrected duration (PATCH /lessons/:id/time)', () => {
  it('unpaid: re-priced with the rate for the new length', () => {
    const r = planEarningSync(input({ minutes: 60, earning: earning() }));
    expect(r).toEqual({ kind: 'update', rate: 90, amount: 90, status: 'earned' });
  });

  it('partly paid: follows the lesson; status stays partially_paid, or turns paid when the new amount is covered', () => {
    const part = earning({ paid_amount: 40, status: 'partially_paid' });
    expect(planEarningSync(input({ minutes: 60, earning: part }))).toEqual({ kind: 'update', rate: 90, amount: 90, status: 'partially_paid' });
    expect(planEarningSync(input({ minutes: 30, earning: { ...part, paid_amount: 50 } }))).toEqual({ kind: 'update', rate: 50, amount: 50, status: 'paid' });
  });

  it('fully paid: frozen, a correction changes nothing', () => {
    const paid = earning({ paid_amount: 70, status: 'paid' });
    expect(planEarningSync(input({ minutes: 60, earning: paid }))).toEqual({ kind: 'none' });
  });

  it('same length keeps the frozen rate even when the teacher rate changed', () => {
    const r = planEarningSync({
      ...input({ earning: earning({ rate: 60, amount: 60 }) }),
      rates: { ...RATES, 45: 100 },
    });
    expect(r).toEqual({ kind: 'update', rate: 60, amount: 60, status: 'earned' });
  });

  it('a new length without a rate cannot be priced: unpaid is removed', () => {
    expect(planEarningSync(input({ minutes: 90, earning: earning() }))).toEqual({ kind: 'delete' });
  });
});

describe('planEarningSync: the lesson stops counting (corrected report)', () => {
  it('unpaid earning is deleted', () => {
    expect(planEarningSync(input({ status: 'cancelled', earning: earning() }))).toEqual({ kind: 'delete' });
  });

  it('partly paid earning is capped at what was paid; a paid one stays', () => {
    const part = earning({ paid_amount: 30, status: 'partially_paid' });
    expect(planEarningSync(input({ status: 'excused', earning: part }))).toEqual({ kind: 'cap', amount: 30 });
    expect(planEarningSync(input({ status: 'excused', earning: earning({ paid_amount: 70, status: 'paid' }) }))).toEqual({ kind: 'none' });
  });

  it('late → completed again after the owner turned late off: back to counted', () => {
    expect(planEarningSync(input({ status: 'completed', earning: earning() }))).toMatchObject({ kind: 'update' });
  });
});

describe('planEarningSync: a group lesson whose rule carries its own pay', () => {
  const group = (pay: SyncLesson['rulePay'], heads = 3): SyncInput => {
    const base = input();
    return { ...base, lesson: { ...base.lesson, rulePay: pay, heads } };
  };

  it('a fixed sum wins over the rate of the teacher', () => {
    expect(planEarningSync(group({ fixedMinor: 12_050 }))).toEqual({
      kind: 'insert',
      rate: 120.5,
      amount: 120.5,
    });
  });

  it('a sum per child is multiplied by the children on the lesson', () => {
    expect(planEarningSync(group({ headMinor: 2_550 }))).toMatchObject({ amount: 76.5 });
    expect(planEarningSync(group({ headMinor: 2_550 }, 0))).toMatchObject({ amount: 0 });
  });

  it('without its own pay the rate of the teacher stays', () => {
    expect(planEarningSync(group(null))).toMatchObject({ amount: 70 });
    expect(planEarningSync(group({}))).toMatchObject({ amount: 70 });
  });

  it('given to another teacher the amount is worked out again', () => {
    const written = { ...earning({ rate: 100, amount: 100 }), teacherId: 't2' };
    const given = { ...group({ headMinor: 2_550 }), earning: written };
    expect(planEarningSync(given)).toMatchObject({ kind: 'update', rate: 76.5, amount: 76.5 });
  });

  it('an earning already written keeps its amount when a child leaves later', () => {
    const written = earning({ rate: 76.5, amount: 76.5 });
    const later = group({ headMinor: 2_550 }, 2);
    expect(planEarningSync({ ...later, earning: written })).toMatchObject({ amount: 76.5 });
  });

  it('a lesson that does not count pays nothing, whatever the rule says', () => {
    const off = group({ fixedMinor: 12_050 });
    const cancelled = { ...off, lesson: { ...off.lesson, status: 'cancelled' } };
    expect(planEarningSync(cancelled)).toEqual({ kind: 'none' });
  });
});
