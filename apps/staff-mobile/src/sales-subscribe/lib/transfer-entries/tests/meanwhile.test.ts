import {
  answeredElsewhere,
  bookedEntry,
  bookedMeanwhile,
  changedEntry,
} from '@/sales-subscribe/lib/transfer-entries';
import { openSub, PHONE, salesPayment } from '@/sales-subscribe/testing/fixtures';

const sub = openSub();
const begunOn = (listReadAt: number) =>
  changedEntry(undefined, { sub, clientRequestId: 'mine', begunOn: listReadAt }, (d) => d);

/** Booked from another screen, when the newest list was the one read at 7. */
const booked = (clientRequestId: string, of = sub, phone = PHONE) => ({
  data: {
    clientRequestId,
    nextId: 'renewed',
    booking: { payment: salesPayment(), earlier: false, same: true, listReadAt: 7, seen: false },
  },
  status: 'success' as const,
  variables: {
    ...{ subscriptionId: of.id, amount: 180, currency: 'SAR', paidAt: '', note: null },
    ...{ attachments: [], phone, entry: { ...begunOn(7), clientRequestId, sub: of } },
  },
});
const lost = { ...booked('lost'), data: undefined, status: 'error' as const };

test('booked elsewhere after the entry was begun: told, until a newer list is entered on', () => {
  expect(bookedMeanwhile(begunOn(5), [booked('other')])).toEqual(salesPayment());
  expect(bookedMeanwhile(begunOn(7), [booked('other')])).toEqual(salesPayment());
  expect(bookedMeanwhile(begunOn(8), [booked('other')])).toBeUndefined();
});

test('its own booking, one of another package, and a lost one are not told', () => {
  const saves = [booked('mine'), booked('other', openSub({ id: 'sub-2' })), lost];
  expect(bookedMeanwhile(begunOn(5), saves)).toBeUndefined();
});

test('nothing entered, or entered on another screen: not told', () => {
  expect(bookedMeanwhile(undefined, [booked('other')])).toBeUndefined();
  const { begunOn: _unknown, ...theirs } = begunOn(5);
  expect(bookedMeanwhile(theirs, [booked('other')])).toBeUndefined();
});

test('a later change keeps when the entry was begun; the next transfer begins anew', () => {
  const start = { sub, clientRequestId: 'mine', begunOn: 9 };
  const changed = changedEntry(begunOn(5), start, (d) => ({ ...d, note: 'من الأب' }));
  expect(changed.begunOn).toBe(5);
  const after = bookedEntry(changed, booked('mine').data);
  expect(after?.begunOn).toBeUndefined();
  expect(changedEntry(after && { ...after, booked: undefined }, start, (d) => d).begunOn).toBe(9);
});

test('answered to the family’s other chat: only what was booked there', () => {
  const saves = [booked('theirs', sub, '+966501112224'), booked('hers'), lost];
  expect(answeredElsewhere(saves, PHONE)).toEqual(['theirs']);
});
