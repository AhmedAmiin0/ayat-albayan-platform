import { t } from '@ab/mobile-kit';
import { doneNotes } from './done-notes';

const pl = t.paymentLinks;

test('doneNotes: a paid link says so whatever Stripe returned', () => {
  expect(doneNotes({ r: 'done', status: 'paid', timedOut: true })).toEqual({
    notes: [pl.mobile.paid],
    stuck: false,
  });
});

test('doneNotes: an open link back from Stripe is confirming, then not confirmed', () => {
  expect(doneNotes({ r: 'done', status: 'open', timedOut: false })).toEqual({
    notes: [pl.mobile.confirming],
    stuck: false,
  });
  expect(doneNotes({ r: 'done', status: 'open', timedOut: true })).toEqual({
    notes: [pl.mobile.notConfirmed],
    stuck: true,
  });
});

test('doneNotes: a cancelled payment on an open link says it was cancelled', () => {
  expect(doneNotes({ r: 'cancelled', status: 'open', timedOut: true })).toEqual({
    notes: [pl.pay.cancelTitle],
    stuck: false,
  });
});

test('doneNotes: no return value, or a closed link, adds no note', () => {
  expect(doneNotes({ r: undefined, status: 'open', timedOut: true }).notes).toEqual([]);
  expect(doneNotes({ r: 'cancelled', status: 'expired', timedOut: false }).notes).toEqual([]);
});
