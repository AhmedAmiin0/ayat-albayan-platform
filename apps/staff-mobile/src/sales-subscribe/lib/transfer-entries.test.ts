import { openSub } from '@/sales-subscribe/testing/fixtures';
import { bookedEntry, changedEntry } from './transfer-entries';
import { draftFor } from './transfer-form';

const sub = openSub();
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

test('after a booked transfer: nothing entered, and a new id that the next change keeps', () => {
  const booked = bookedEntry(noted, 'renewed');
  expect(booked).toEqual({ sub, draft: null, clientRequestId: 'renewed' });
  const next = changedEntry(booked, start, (d) => d);
  expect(next).toEqual({ sub, draft: draftFor(sub), clientRequestId: 'renewed' });
  expect(bookedEntry(undefined, 'renewed')).toBeUndefined();
});
