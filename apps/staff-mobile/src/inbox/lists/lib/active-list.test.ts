import { isGoneList, listOf } from './active-list';

test('listOf: the id of a list choice, null for every other choice', () => {
  expect(listOf({ list: 'l1' })).toBe('l1');
  expect(listOf('all')).toBeNull();
  expect(listOf('unread')).toBeNull();
  expect(listOf({ stage: 'new' })).toBeNull();
});

const base = { listId: 'l1', allowed: true, loaded: true, ids: ['l1'] };

test('isGoneList: an active list still loaded is not gone', () => {
  expect(isGoneList(base)).toBe(false);
});

test('isGoneList: no active list is never gone', () => {
  expect(isGoneList({ ...base, listId: null, allowed: false })).toBe(false);
});

test('isGoneList: gone once lists are not allowed', () => {
  expect(isGoneList({ ...base, allowed: false })).toBe(true);
});

test('isGoneList: gone when the loaded lists lack it, unknown while loading', () => {
  expect(isGoneList({ ...base, ids: ['l2'] })).toBe(true);
  expect(isGoneList({ ...base, ids: [], loaded: false })).toBe(false);
});
