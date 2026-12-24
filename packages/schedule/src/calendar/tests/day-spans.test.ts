import { describe, expect, it } from 'vitest';
import { daySpans } from '../day-spans';
import { aTimedItem } from '../testing/timed-item.builder';
import type { DaySpan, TimedItem } from '../week-layout.types';

const RIYADH = 'Asia/Riyadh';
const CAIRO = 'Africa/Cairo';

const parts = (spans: DaySpan<TimedItem>[]) =>
  spans.map((s) => [s.item.id, s.start, s.end, s.before, s.after]);

describe('daySpans', () => {
  it('places a lesson by its wall minutes on its day', () => {
    const item = aTimedItem('a', '2026-12-24T09:30:00+03:00', 45);
    expect(parts(daySpans([item], '2026-12-24', RIYADH))).toEqual([['a', 570, 615, false, false]]);
  });

  it('leaves out a lesson of another day', () => {
    const item = aTimedItem('a', '2026-12-25T09:30:00+03:00');
    expect(daySpans([item], '2026-12-24', RIYADH)).toEqual([]);
  });

  it('a lesson across midnight has a part on both days', () => {
    const item = aTimedItem('a', '2026-12-24T23:30:00+03:00', 60);
    expect(parts(daySpans([item], '2026-12-24', RIYADH))).toEqual([['a', 1410, 1440, false, true]]);
    expect(parts(daySpans([item], '2026-12-25', RIYADH))).toEqual([['a', 0, 30, true, false]]);
  });

  it('a lesson ending at midnight stays on its day only', () => {
    const item = aTimedItem('a', '2026-12-24T23:30:00+03:00', 30);
    expect(parts(daySpans([item], '2026-12-24', RIYADH))).toEqual([
      ['a', 1410, 1440, false, false],
    ]);
    expect(daySpans([item], '2026-12-25', RIYADH)).toEqual([]);
  });

  it('a lesson over the spring-forward hour keeps its length', () => {
    // Cairo 2026-04-24: 00:00 jumps to 01:00; 23:30 to 01:30 local is one hour.
    const item = aTimedItem('a', '2026-04-23T23:30:00+02:00', 60);
    expect(parts(daySpans([item], '2026-04-23', CAIRO))).toEqual([['a', 1410, 1440, false, true]]);
    expect(parts(daySpans([item], '2026-04-24', CAIRO))).toEqual([['a', 0, 90, true, false]]);
  });

  it('the same instant is on another day in Cairo in winter', () => {
    // 00:30 in Riyadh is 23:30 the evening before in Cairo (UTC+2 in winter).
    const item = aTimedItem('a', '2026-12-25T00:30:00+03:00', 30);
    expect(parts(daySpans([item], '2026-12-24', CAIRO))).toEqual([['a', 1410, 1440, false, false]]);
    expect(daySpans([item], '2026-12-25', CAIRO)).toEqual([]);
  });

  it('keeps the wall clock on the night Cairo leaves summer time', () => {
    // 2026-10-30: 00:00 comes back to 23:00; a lesson 23:30 (+03) to 23:30 (+02) lasts an hour.
    const item = aTimedItem('a', '2026-10-29T23:30:00+03:00', 60);
    expect(parts(daySpans([item], '2026-10-29', CAIRO))).toEqual([['a', 1410, 1440, false, false]]);
    expect(parts(daySpans([item], '2026-10-30', CAIRO))).toEqual([]);
  });

  it('orders by start, the longest first', () => {
    const items = [
      aTimedItem('late', '2026-12-24T10:00:00+03:00'),
      aTimedItem('short', '2026-12-24T09:00:00+03:00', 30),
      aTimedItem('long', '2026-12-24T09:00:00+03:00', 60),
    ];
    expect(daySpans(items, '2026-12-24', RIYADH).map((s) => s.item.id)).toEqual([
      'long',
      'short',
      'late',
    ]);
  });

  it('gives an empty lesson one minute so it can be drawn', () => {
    const item = aTimedItem('a', '2026-12-24T09:00:00+03:00', 0);
    expect(parts(daySpans([item], '2026-12-24', RIYADH))).toEqual([['a', 540, 541, false, false]]);
  });
});
