import { earlierWords } from '@ab/client-core';
import { ApiError, t } from '@ab/mobile-kit';
import { egp } from '@/earnings/lib/format';
import { SESSIONS } from '@/earnings/testing/fixtures';
import {
  isSamePay,
  problemsOf,
  restOf,
  submitLabelOf,
  summaryOf,
} from '@/earnings/components/PayForm/pay-form.helpers';

const quiet = { same: false, earlier: undefined, error: null, unread: false, rest: undefined };

test('the summary names the ticked sessions, or everything owed', () => {
  expect(summaryOf(new Map(), 110)).toBe(`${t.earnings.payAll}: ${egp(110)}`);
  const two = new Map(SESSIONS.slice(0, 2).map((row) => [row.id, row]));
  expect(summaryOf(two, 110)).toBe(
    t.earnings.chosenSummary.replace('{count}', '2').replace('{amount}', egp(110)),
  );
});

test('the rest is named once it is read, and not for ticks that may not count a payment', () => {
  const left = { owed: 70, counted: false, ticked: true, read: 'current' as const };
  expect(restOf(left)).toBe(70);
  expect(restOf({ ...left, read: 'reading' })).toBeUndefined();
  expect(restOf({ ...left, counted: true })).toBeUndefined();
  expect(restOf({ ...left, counted: true, ticked: false })).toBe(70);
});

test('the lines above the button: what an earlier try booked, why it failed, no balance', () => {
  expect(problemsOf(quiet)).toEqual([]);
  expect(problemsOf({ ...quiet, error: new ApiError(500) })).toEqual([t.common.error]);
  const earlier = { amount: 40 };
  const said = (rest?: string) => earlierWords(t.payments, { amount: egp(40), rest, same: false });
  expect(problemsOf({ ...quiet, earlier, unread: true })).toEqual([
    said(),
    t.earnings.mobile.loadFailed,
  ]);
  expect(problemsOf({ ...quiet, earlier, rest: 70 })).toEqual([said(egp(70))]);
  const same = earlierWords(t.payments, { amount: egp(40), rest: egp(70), same: true });
  expect(problemsOf({ ...quiet, earlier, same: true, rest: 70 })).toEqual([same]);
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
