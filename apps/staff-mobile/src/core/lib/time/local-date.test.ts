import { localDate } from './local-date';

const at = (iso: string) => new Date(iso);

test('the request date is the local day in the given zone, not UTC', () => {
  // 22:30 UTC on 30 Sep is already 1 Oct in Riyadh, still 30 Sep in Cairo (UTC+3 in DST 2026).
  expect(localDate(at('2026-09-30T22:30:00Z'), 'Asia/Riyadh')).toBe('2026-10-01');
  expect(localDate(at('2026-09-30T20:30:00Z'), 'Africa/Cairo')).toBe('2026-09-30');
  expect(localDate(at('2026-01-05T08:00:00Z'), 'Asia/Riyadh')).toBe('2026-01-05');
});
