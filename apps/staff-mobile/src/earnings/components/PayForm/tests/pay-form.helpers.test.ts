import { ApiError, t } from '@ab/mobile-kit';
import { egp } from '@/earnings/lib/format';
import { SESSIONS } from '@/earnings/testing/fixtures';
import {
  isSamePay,
  problemsOf,
  submitLabelOf,
  summaryOf,
} from '@/earnings/components/PayForm/pay-form.helpers';

const quiet = { earlier: undefined, error: null, unread: false };

test('the summary names the ticked sessions, or everything owed', () => {
  expect(summaryOf(new Map(), 110)).toBe(`${t.earnings.payAll}: ${egp(110)}`);
  const two = new Map(SESSIONS.slice(0, 2).map((row) => [row.id, row]));
  expect(summaryOf(two, 110)).toBe(
    t.earnings.chosenSummary.replace('{count}', '2').replace('{amount}', egp(110)),
  );
});

test('the lines above the button: what an earlier try booked, why it failed, no balance', () => {
  expect(problemsOf(quiet)).toEqual([]);
  expect(problemsOf({ ...quiet, error: new ApiError(500) })).toEqual([t.common.error]);
  expect(problemsOf({ ...quiet, earlier: { amount: 40 }, unread: true })).toEqual([
    t.payments.bookedEarlier.replace('{amount}', egp(40)),
    t.earnings.mobile.loadFailed,
  ]);
});

test('the button says what the form waits for: the save before the read', () => {
  expect(submitLabelOf({ saving: false, reading: false })).toBe(t.earnings.confirm);
  expect(submitLabelOf({ saving: false, reading: true })).toBe(t.common.loading);
  expect(submitLabelOf({ saving: true, reading: true })).toBe(t.earnings.saving);
});

test('a payment sent from another form is this one: the same sessions, no other amount typed', () => {
  const sent = { amount: 20, earningIds: ['e1', 'e2'] };
  expect(isSamePay({ typed: null, earningIds: ['e2', 'e1'] }, sent)).toBe(true);
  expect(isSamePay({ typed: 20, earningIds: ['e1', 'e2'] }, sent)).toBe(true);
  expect(isSamePay({ typed: 30, earningIds: ['e1', 'e2'] }, sent)).toBe(false);
  expect(isSamePay({ typed: 20, earningIds: ['e1'] }, sent)).toBe(false);
  expect(isSamePay({ typed: null, earningIds: undefined }, sent)).toBe(false);
});
