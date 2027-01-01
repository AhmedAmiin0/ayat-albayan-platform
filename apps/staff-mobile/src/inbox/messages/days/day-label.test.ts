import { deviceNowMs, learnServerTime, setViewerPersonTz } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { dayLabel, opensDay, rowTime } from './day-label';
import { clock, viewerZone } from '@/inbox/messages/hooks/message-text';

// Day separators as WhatsApp, in the viewer's zone, as `stamp` counts days.
const now = new Date('2026-10-27T09:00:00Z'); // Tuesday, 12:00 in Riyadh
const RIYADH = { now, tz: 'Asia/Riyadh' };

test('today, yesterday, then the weekday within the last 6 days', () => {
  expect(dayLabel('2026-10-27T05:00:00Z', RIYADH)).toBe(t.inbox.dayToday);
  expect(dayLabel('2026-10-26T05:00:00Z', RIYADH)).toBe(t.inbox.dayYesterday);
  expect(dayLabel('2026-10-25T05:00:00Z', RIYADH)).toBe(t.enums.weekday['0']);
  expect(dayLabel('2026-10-21T05:00:00Z', RIYADH)).toBe(t.enums.weekday['3']);
});

test('older: «29 سبتمبر», with the year only when it is not this year', () => {
  expect(dayLabel('2026-09-29T05:00:00Z', RIYADH)).toBe('29 سبتمبر');
  expect(dayLabel('2026-10-20T05:00:00Z', RIYADH)).toBe('20 أكتوبر');
  expect(dayLabel('2025-12-31T05:00:00Z', RIYADH)).toBe('31 ديسمبر 2025');
});

test('the day is the device zone’s: 22:30 UTC is already tomorrow in Riyadh, still today in UTC', () => {
  const late = '2026-10-26T22:30:00Z';
  expect(dayLabel(late, RIYADH)).toBe(t.inbox.dayToday);
  expect(dayLabel(late, { now, tz: 'UTC' })).toBe(t.inbox.dayYesterday);
  expect(dayLabel(late, { now })).toBe(dayLabel(late, { now, tz: viewerZone() }));
});

test('opensDay: newest first, a row opens its day when the older row above it is another day', () => {
  const rows = [
    { created_at: '2026-10-27T06:00:00Z' },
    { created_at: '2026-10-26T22:30:00Z' }, // Riyadh: the 27th, 01:30
    { created_at: '2026-10-26T20:00:00Z' }, // Riyadh: the 26th, 23:00
  ];
  expect(rows.map((_r, i) => opensDay(rows, i, 'Asia/Riyadh'))).toEqual([false, true, true]);
  expect(rows.map((_r, i) => opensDay(rows, i, 'UTC'))).toEqual([true, false, true]);
  expect(opensDay(rows, 3, 'UTC')).toBe(false);
});

test('a chat row: the clock today, else the day as the separators word it', () => {
  expect(rowTime('2026-10-27T05:00:00Z', '24', RIYADH)).toBe(
    clock('2026-10-27T05:00:00Z', '24', 'Asia/Riyadh'),
  );
  expect(rowTime('2026-10-27T05:00:00Z', '24', RIYADH)).toBe('08:00');
  expect(rowTime('2026-10-26T05:00:00Z', '24', RIYADH)).toBe(t.inbox.dayYesterday);
  expect(rowTime('2026-09-29T05:00:00Z', '24', RIYADH)).toBe('29 سبتمبر');
});

test('a chat row without a valid time shows no time (never a crash)', () => {
  expect(rowTime(undefined, '24', RIYADH)).toBe('');
  expect(rowTime('', '24', RIYADH)).toBe('');
  expect(rowTime('not a date', '24', RIYADH)).toBe('');
});

test('with no «now», today is the server day, not the device day', () => {
  jest.useFakeTimers({ now: Date.parse('2026-10-26T20:00:00Z') });
  learnServerTime('Tue, 27 Oct 2026 09:00:00 GMT', deviceNowMs());
  expect(dayLabel('2026-10-27T05:00:00Z', { tz: 'Asia/Riyadh' })).toBe(t.inbox.dayToday);
  learnServerTime(new Date(deviceNowMs()).toUTCString(), deviceNowMs());
  jest.useRealTimers();
});

test('with a profile zone unlike the phone’s, bubbles and day chips follow the profile', () => {
  setViewerPersonTz('Asia/Riyadh');
  const late = '2026-10-26T22:30:00Z';
  expect(dayLabel(late, { now })).toBe(t.inbox.dayToday);
  expect(clock(late, '24')).toBe('01:30');
  setViewerPersonTz(null);
});
