import { isEarlierTry, movedBefore } from '@/sales-subscribe/lib/transfer-entries';
import { draftFor } from '@/sales-subscribe/lib/transfer-form';
import { openSub, PHONE, salesPayment } from '@/sales-subscribe/testing/fixtures';

const HERE = Symbol('this screen');
const THERE = Symbol('another screen');
const PAID_AT = '2026-10-12T09:00:00Z';

const sent = (screen: symbol, paid: number, moved = false) => {
  const sub = openSub({ paid });
  const entry = { sub, draft: draftFor(sub), clientRequestId: 'r1' };
  const transfer = {
    subscriptionId: sub.id,
    amount: 180,
    currency: 'SAR',
    paidAt: PAID_AT,
    note: null,
  };
  return { ...transfer, attachments: [], phone: PHONE, entry, screen, moved };
};

test('a screen that knew of no try, on a sum that moved since the first one', () => {
  expect(movedBefore([sent(THERE, 0)], sent(HERE, 40))).toBe(true);
  expect(movedBefore([sent(THERE, 0)], sent(HERE, 0))).toBe(false);
  expect(movedBefore([], sent(HERE, 40))).toBe(false);
});

test('the screen that sent it knows it, whatever moved since', () => {
  expect(movedBefore([sent(HERE, 0)], sent(HERE, 40))).toBe(false);
  expect(movedBefore([sent(THERE, 0), sent(HERE, 40, true)], sent(HERE, 40))).toBe(true);
});

test('the doubt goes on with the id to the next screen', () => {
  expect(movedBefore([sent(HERE, 0), sent(THERE, 40, true)], sent(Symbol('third'), 40))).toBe(true);
});

test('a try for another day leaves it open which of the two is booked', () => {
  const today = { ...sent(HERE, 0), paidAt: '2026-10-13T09:00:00Z' };
  expect(movedBefore([sent(HERE, 0)], today)).toBe(true);
});

const booked = (amount: number, replayed?: boolean) => ({
  ...salesPayment(),
  amount,
  ...(replayed === undefined ? {} : { replayed }),
});

test.each([
  ['this press booked it', { payment: booked(180, false), moved: true }, false],
  ['an earlier send, the sum had moved', { payment: booked(180, true), moved: true }, true],
  ['an earlier send, on the same sum', { payment: booked(180, true), moved: false }, false],
  ['an earlier send, another amount', { payment: booked(100, true), moved: false }, true],
  ['an older server: a moved sum alone', { payment: booked(180), moved: true }, false],
  ['an older server: another amount', { payment: booked(100), moved: false }, true],
])('%s', (_what, { payment, moved }, earlier) => {
  expect(isEarlierTry(payment, sent(HERE, 0, moved))).toBe(earlier);
});
