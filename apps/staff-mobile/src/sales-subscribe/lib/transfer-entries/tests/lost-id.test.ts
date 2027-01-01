import { bookedEntry, changedEntry, withSent } from '@/sales-subscribe/lib/transfer-entries';
import { openSub, PHONE, salesPayment } from '@/sales-subscribe/testing/fixtures';

const sub = openSub();
const entered = (clientRequestId: string) =>
  changedEntry(undefined, { sub, clientRequestId }, (d) => ({ ...d, note: clientRequestId }));

/** Sent from another screen, and ended without an answer. */
const lost = (clientRequestId: string, of = sub) => ({
  data: undefined,
  status: 'error' as const,
  variables: {
    ...{ subscriptionId: of.id, amount: 180, currency: 'SAR', paidAt: '', note: null },
    ...{ attachments: [], phone: PHONE, entry: { ...entered(clientRequestId), sub: of } },
  },
});
const booking = { payment: salesPayment(), earlier: false, same: true, listReadAt: 7, seen: false };
const booked = (clientRequestId: string) => ({
  ...lost(clientRequestId),
  data: { clientRequestId, nextId: 'renewed', booking },
  status: 'success' as const,
});

const after = (...saves: (ReturnType<typeof lost> | ReturnType<typeof booked>)[]) =>
  withSent({ [sub.id]: entered('mine') }, { saves, openedWith: 7 })[sub.id];

test('never sent: the last save without an answer may be booked, so its id is repeated', () => {
  expect(after(lost('first'), lost('second'))).toEqual({
    ...entered('mine'),
    clientRequestId: 'second',
  });
});

test('its own save was lost too: it repeats its own id', () => {
  expect(after(lost('mine'), lost('other'))).toEqual(entered('mine'));
});

test('of another package, or answered since: the entry keeps its id', () => {
  expect(after(lost('other', openSub({ id: 'sub-2' })))).toEqual(entered('mine'));
  expect(after(lost('other'), booked('other'))).toEqual(entered('mine'));
});

test('sent again under the lost id: the entry takes that answer', () => {
  const settled = withSent(
    { [sub.id]: { ...entered('mine'), clientRequestId: 'other' } },
    { saves: [lost('other'), booked('other')], openedWith: 7 },
  );
  expect(settled[sub.id]).toEqual(
    bookedEntry({ ...entered('mine'), clientRequestId: 'other' }, booked('other').data),
  );
});
