import { openSub, PHONE, salesPayment } from '@/sales-subscribe/testing/fixtures';
import {
  besides,
  bookedEntry,
  changedEntry,
  countedIds,
  heldSubs,
  leftEntry,
  withSent,
} from '@/sales-subscribe/lib/transfer-entries';
import { draftFor } from '@/sales-subscribe/lib/transfer-form';

const sub = openSub();
const brother = openSub({ id: 'sub-2' });
const start = { sub, clientRequestId: 'first' };
const noted = changedEntry(undefined, start, (d) => ({ ...d, note: 'من الأب' }));

test('the first change starts from what is owed, with the id of the form', () => {
  expect(noted).toEqual({
    sub,
    draft: { ...draftFor(sub), note: 'من الأب' },
    clientRequestId: 'first',
  });
});

test('a later change keeps the rest and the first id, and takes the package as it is now', () => {
  const now = openSub({ paid: 100, due: 80 });
  const again = changedEntry(noted, { sub: now, clientRequestId: 'second' }, (d) => ({
    ...d,
    daysAgo: 1,
  }));
  expect(again).toEqual({
    sub: now,
    draft: { ...draftFor(sub), note: 'من الأب', daysAgo: 1 },
    clientRequestId: 'first',
  });
});

const booking = { payment: salesPayment(), earlier: false, listReadAt: 7, seen: false };
const answer = { clientRequestId: 'first', nextId: 'renewed', booking };
const booked = bookedEntry(noted, answer);

test('after a booked transfer: nothing entered, its confirmation, and a new id for the next', () => {
  expect(booked).toEqual({ sub, draft: null, clientRequestId: 'renewed', booked: booking });
  expect(bookedEntry(undefined, answer)).toBeUndefined();
});

test('a second answer for the same id leaves what is entered since', () => {
  const next = changedEntry(leftEntry(booked, 8), start, (d) => ({ ...d, amountText: '80' }));
  expect(bookedEntry(next, { ...answer, nextId: 'third' })).toBe(next);
});

test('a booking is told as long as no newer list is read, and is an ordinary package after it', () => {
  const again = leftEntry(booked, 7);
  expect(again).toEqual({ ...booked, booked: { ...booking, seen: true } });
  const told = leftEntry(again, 8);
  expect(told).toEqual({ sub, draft: null, clientRequestId: 'renewed' });
  expect(changedEntry(told, start, (d) => d)).toEqual({
    sub,
    draft: draftFor(sub),
    clientRequestId: 'renewed',
  });
  expect(leftEntry(noted, 8)).toBe(noted);
});

test('a photo that comes after the booking does not offer the old rest again', () => {
  expect(changedEntry(booked, start, (d) => d)).toBe(booked);
});

test('held although the list has lost them: every entry, and the confirmation on the screen', () => {
  const entries = { [sub.id]: booked, 'sub-2': { ...noted, sub: brother }, 'sub-3': undefined };
  expect(heldSubs(entries, sub.id)).toEqual([sub, brother]);
  expect(heldSubs(entries, 'sub-2')).toEqual([brother]);
});

test('beside the package on the screen: is anything entered, and what was booked unseen', () => {
  const entries = { [sub.id]: booked, 'sub-2': { ...noted, sub: brother } };
  expect(besides(entries, sub.id)).toEqual({ entered: true, booked: [] });
  expect(besides(entries, 'sub-2')).toEqual({ entered: false, booked: [booking.payment] });
  const seen = { [sub.id]: leftEntry(booked, 7) };
  expect(besides(seen, 'sub-2')).toEqual({ entered: false, booked: [] });
});

const input = {
  subscriptionId: sub.id,
  amount: 180,
  currency: 'SAR',
  paidAt: '',
  note: null,
  attachments: [],
  phone: PHONE,
};
const onItsWay = {
  data: undefined,
  status: 'pending' as const,
  variables: { ...input, entry: noted },
};
const answered = { ...onItsWay, data: answer, status: 'success' as const };

test('sent by a screen that is closed: its entry, and its booking once it is answered', () => {
  const lost = {
    ...onItsWay,
    status: 'error' as const,
    variables: { ...input, entry: { ...noted, clientRequestId: 'lost' } },
  };
  expect(withSent({}, { saves: [lost, onItsWay], openedWith: 7 })).toEqual({ [sub.id]: noted });
  expect(withSent({}, { saves: [answered, onItsWay], openedWith: 7 })).toEqual({
    [sub.id]: booked,
  });
});

test('booked before the list this screen was opened with was read: nothing of it is left', () => {
  expect(withSent({}, { saves: [answered], openedWith: 8 })).toEqual({ [sub.id]: undefined });
});

test('what this screen knows of a package counts, and still takes the answer of its id', () => {
  const mine = { [sub.id]: { ...noted, sub: openSub({ due: 80 }) } };
  const changed = { saves: [onItsWay], openedWith: 7 };
  expect(withSent(mine, changed)).toEqual(mine);
  expect(withSent({ [sub.id]: undefined }, changed)).toEqual({ [sub.id]: undefined });
  const settled = withSent(mine, { saves: [answered], openedWith: 7 });
  expect(settled[sub.id]).toMatchObject({
    draft: null,
    clientRequestId: 'renewed',
    booked: booking,
  });
});

const failed = (id: string, paid: number) => ({
  data: undefined,
  status: 'error' as const,
  variables: { ...input, entry: { ...noted, sub: openSub({ paid }), clientRequestId: id } },
});
const repeated = { ...failed('second', 80), status: 'pending' as const };

test('without an answer and counted: a try made on another paid sum than the list has now', () => {
  const list = [openSub({ paid: 80 }), brother];
  const saves = [failed('first', 0), failed('first', 80), failed('third', 80)];
  expect(countedIds(saves, list)).toEqual(['first']);
  expect(countedIds(saves, [brother])).toEqual([]);
  expect(countedIds([], list)).toEqual([]);
});

test('on its way once more: nobody can tell yet', () => {
  const list = [openSub({ paid: 80 })];
  expect(countedIds([failed('second', 0), repeated], list)).toEqual([]);
  expect(countedIds([{ ...repeated, status: 'success' as const }], list)).toEqual([]);
});
