import { isEarlierTry, mayBeSecond } from '@/sales-subscribe/lib/transfer-entries';
import { draftFor } from '@/sales-subscribe/lib/transfer-form';
import { openSub, PHONE, salesPayment } from '@/sales-subscribe/testing/fixtures';

const HERE = Symbol('this screen');
const THERE = Symbol('another screen');
const PAID_AT = '2026-10-12T09:00:00Z';

const sent = (screen: symbol, paid: number, inDoubt = false) => {
  const sub = openSub({ paid });
  const entry = { sub, draft: draftFor(sub), clientRequestId: 'r1' };
  const transfer = {
    subscriptionId: sub.id,
    amount: 180,
    currency: 'SAR',
    paidAt: PAID_AT,
    note: null,
  };
  return { ...transfer, attachments: [], phone: PHONE, entry, screen, inDoubt };
};

test('a screen that knew of no try, also on the sum of the first one: that may be refunded since', () => {
  expect(mayBeSecond([sent(THERE, 0)], sent(HERE, 40))).toBe(true);
  expect(mayBeSecond([sent(THERE, 0)], sent(HERE, 0))).toBe(true);
  expect(mayBeSecond([], sent(HERE, 40))).toBe(false);
});

test('the screen that sent it knows it, whatever moved since', () => {
  expect(mayBeSecond([sent(HERE, 0)], sent(HERE, 40))).toBe(false);
  expect(mayBeSecond([sent(THERE, 0), sent(HERE, 40, true)], sent(HERE, 40))).toBe(true);
});

test('the doubt goes on with the id to the next screen', () => {
  expect(mayBeSecond([sent(HERE, 0), sent(THERE, 40, true)], sent(Symbol('third'), 40))).toBe(true);
});

test('a try for another day leaves it open which of the two is booked', () => {
  const today = { ...sent(HERE, 0), paidAt: '2026-10-13T09:00:00Z' };
  expect(mayBeSecond([sent(HERE, 0)], today)).toBe(true);
});

const booked = (amount: number, replayed?: boolean) => ({
  ...salesPayment(),
  amount,
  ...(replayed === undefined ? {} : { replayed }),
});

test.each([
  ['this press booked it', { payment: booked(180, false), inDoubt: true }, false],
  ['an earlier send, of which the screen did not know', { payment: booked(180, true), inDoubt: true }, true],
  ['an earlier send of this screen', { payment: booked(180, true), inDoubt: false }, false],
  ['an earlier send, another amount', { payment: booked(100, true), inDoubt: false }, true],
  ['an older server: the doubt alone', { payment: booked(180), inDoubt: true }, false],
  ['an older server: another amount', { payment: booked(100), inDoubt: false }, true],
])('%s', (_what, { payment, inDoubt }, earlier) => {
  expect(isEarlierTry(payment, sent(HERE, 0, inDoubt))).toBe(earlier);
});
