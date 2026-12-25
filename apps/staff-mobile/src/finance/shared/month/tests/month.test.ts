import {
  canGoNext,
  currentMonth,
  lastMonth,
  shiftMonth,
  summaryYears,
  yearRange,
} from '@/finance/shared/month/month';

const NOW = new Date('2026-10-05T09:00:00Z');

test('the current month follows the Riyadh clock, not UTC', () => {
  expect(currentMonth(NOW)).toBe('2026-10');
  expect(currentMonth(new Date('2026-09-30T22:30:00Z'))).toBe('2026-10');
});

test('the month that ended is the one before the Riyadh month, across a year edge', () => {
  expect(lastMonth(NOW)).toBe('2026-09');
  expect(lastMonth(new Date('2026-12-31T20:30:00Z'))).toBe('2026-11');
  expect(lastMonth(new Date('2026-12-31T21:30:00Z'))).toBe('2026-12');
});

test('shiftMonth crosses year edges', () => {
  expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  expect(shiftMonth('2026-10', -3)).toBe('2026-07');
});

test('the picker cannot go past the current month', () => {
  expect(canGoNext('2026-09', currentMonth(NOW))).toBe(true);
  expect(canGoNext('2026-10', currentMonth(NOW))).toBe(false);
});

test('a given newest month caps the picker, before or after the device month', () => {
  expect(canGoNext('2026-07', '2026-07')).toBe(false);
  expect(canGoNext('2099-01', '2099-02')).toBe(true);
});

test('the summary offers four years and ends this year today', () => {
  expect(summaryYears(NOW)).toEqual(['2026', '2025', '2024', '2023']);
  expect(yearRange('2026', NOW)).toEqual({ from: '2026-01-01', to: '2026-10-05' });
  expect(yearRange('2025', NOW)).toEqual({ from: '2025-01-01', to: '2025-12-31' });
});
