import {
  rowWords,
  showsStatus,
  timeWidth,
} from '@/sales/sales/components/SalesLessonRow/row-words';

test('a running confirmed lesson hides its status, any other keeps it', () => {
  expect(showsStatus(true, 'confirmed')).toBe(false);
  expect(showsStatus(true, 'scheduled')).toBe(true);
  expect(showsStatus(false, 'confirmed')).toBe(true);
});

test('the live word leads, the status word follows only when shown', () => {
  const base = { live: 'live', own: 'own' };
  expect(rowWords({ ...base, running: true, shown: true })).toEqual(['live', 'own']);
  expect(rowWords({ ...base, running: true, shown: false })).toEqual(['live']);
  expect(rowWords({ ...base, running: false, shown: true })).toEqual(['own']);
  expect(rowWords({ ...base, running: false, shown: false })).toEqual([]);
});

test('the time column is wider on a 12-hour clock and grows with the font scale', () => {
  expect(timeWidth('12', 1)).toBe(70);
  expect(timeWidth('24', 1)).toBe(46);
  expect(timeWidth('24', 0.8)).toBe(46);
  expect(timeWidth('24', 2)).toBeCloseTo(59.8);
});
