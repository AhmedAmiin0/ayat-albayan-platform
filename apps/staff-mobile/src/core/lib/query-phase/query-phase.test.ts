import { queryPhase } from './query-phase';

test('no data and no error yet: loading', () => {
  expect(queryPhase({ isError: false, hasData: false, empty: true })).toBe('loading');
});

test('a failed first load: error', () => {
  expect(queryPhase({ isError: true, hasData: false, empty: true })).toBe('error');
});

test('a failed refetch keeps the rows it has', () => {
  expect(queryPhase({ isError: true, hasData: true, empty: false })).toBe('ready');
});

test('a failed refetch over an empty list stays empty', () => {
  expect(queryPhase({ isError: true, hasData: true, empty: true })).toBe('empty');
});

test('loaded with no rows: empty; with rows: ready', () => {
  expect(queryPhase({ isError: false, hasData: true, empty: true })).toBe('empty');
  expect(queryPhase({ isError: false, hasData: true, empty: false })).toBe('ready');
});
