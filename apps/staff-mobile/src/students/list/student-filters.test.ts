import { activeCount, countOf, countParams, totalOf, listParams, NO_FILTERS, type StudentFilters } from './student-filters';

const set: StudentFilters = { ...NO_FILTERS, status: 'trial', teacher: 'none', package: 'low', tz: 'Africa/Cairo', sort: 'remaining' };

test('no filters: an empty request in the default order', () => {
  expect(Object.values(listParams(NO_FILTERS)).every((v) => v === undefined)).toBe(true);
  expect(activeCount(NO_FILTERS)).toBe(0);
});

test('list params carry every set filter and the sort', () => {
  expect(listParams(set)).toMatchObject({ status: 'trial', teacher: 'none', package: 'low', tz: 'Africa/Cairo', sort: 'remaining', dir: 'asc' });
  expect(listParams(set).program).toBeUndefined();
});

test('status counts ignore the status filter itself', () => {
  expect(countParams(set)).toMatchObject({ teacher: 'none', package: 'low' });
  expect('status' in countParams(set)).toBe(false);
});

test('active count excludes the sort', () => {
  expect(activeCount(set)).toBe(4);
  expect(activeCount({ ...NO_FILTERS, sort: 'name' })).toBe(0);
});

test('counts: numbers only, the total needs every status', () => {
  const counts = {
    new: 6,
    trial: 2,
    pending_subscription: 7,
    active: 5,
    pending_renewal: 4,
    expired: 8,
    paused: 1,
    churned: 3,
  };
  expect(countOf(counts, 'active')).toBe(5);
  expect(countOf(counts, 'pending_renewal')).toBe(4);
  expect(totalOf(counts)).toBe(36);
  expect(totalOf({ ...counts, pending_renewal: undefined })).toBeUndefined();
  expect(totalOf({ ...counts, expired: undefined })).toBeUndefined();
  expect(totalOf({ ...counts, new: undefined })).toBeUndefined();
  expect(totalOf({ ...counts, paused: undefined })).toBeUndefined();
  expect(countOf({ items: [] }, 'trial')).toBeUndefined();
  expect(totalOf(undefined)).toBeUndefined();
});

const girls: StudentFilters = { ...NO_FILTERS, woman: 'needed' };

test('girls who need a woman: asked of the list, never of the counts, and counted as a filter', () => {
  expect(listParams(girls)).toMatchObject({ woman: 'needed' });
  expect('woman' in countParams(girls)).toBe(false);
  expect(activeCount(girls)).toBe(1);
  expect(listParams(NO_FILTERS).woman).toBeUndefined();
});
