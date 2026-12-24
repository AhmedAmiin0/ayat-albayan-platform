import { describe, expect, it } from 'vitest';
import { DEFAULT_HOURS, firstScrollMinute, hourRange, nowMark } from '../hour-range';

const m = (start: number, end: number) => ({ start: start * 60, end: end * 60 });

describe('hourRange', () => {
  it('runs from the first lesson to the last one', () => {
    expect(hourRange({ spans: [m(9, 9.5), m(23.5, 24)] })).toEqual({ from: 9, to: 24 });
  });

  it('rounds out to whole hours', () => {
    expect(
      hourRange({
        spans: [
          { start: 555, end: 600 },
          { start: 780, end: 815 },
        ],
      }),
    ).toEqual({
      from: 9,
      to: 14,
    });
  });

  it('working windows widen it', () => {
    expect(hourRange({ spans: [m(12, 13)], windows: [m(8, 16)] })).toEqual({ from: 8, to: 16 });
  });

  it('«always available» windows never bring back the whole day', () => {
    expect(hourRange({ spans: [m(12, 13), m(15, 17)], windows: [m(0, 24)] })).toEqual({
      from: 12,
      to: 17,
    });
  });

  it('an empty week shows the default hours or the ones given', () => {
    expect(hourRange({ spans: [] })).toEqual(DEFAULT_HOURS);
    expect(hourRange({ spans: [], windows: [m(0, 24)] }, { from: 8, to: 20 })).toEqual({
      from: 8,
      to: 20,
    });
  });

  it('a short day still shows four hours, inside the day', () => {
    expect(hourRange({ spans: [m(10, 10.5)] })).toEqual({ from: 10, to: 14 });
    expect(hourRange({ spans: [m(23, 23.5)] })).toEqual({ from: 20, to: 24 });
  });
});

describe('nowMark', () => {
  const dates = ['2026-12-24', '2026-12-25'];

  it('gives the local day and minute of now', () => {
    const now = new Date('2026-12-24T15:20:00+03:00');
    expect(nowMark(now, { dates, zone: 'Asia/Riyadh' })).toEqual({
      date: '2026-12-24',
      minute: 920,
    });
  });

  it('is null when the days shown do not hold now', () => {
    const now = new Date('2026-12-27T15:20:00+03:00');
    expect(nowMark(now, { dates, zone: 'Asia/Riyadh' })).toBeNull();
  });

  it('Cairo and Riyadh disagree on the day just after midnight in Riyadh', () => {
    const now = new Date('2026-12-25T00:10:00+03:00');
    expect(nowMark(now, { dates, zone: 'Asia/Riyadh' })).toEqual({
      date: '2026-12-25',
      minute: 10,
    });
    expect(nowMark(now, { dates, zone: 'Africa/Cairo' })).toEqual({
      date: '2026-12-24',
      minute: 1390,
    });
  });
});

describe('firstScrollMinute', () => {
  const range = { from: 9, to: 24 };

  it('an hour before now when now is on the axis', () => {
    expect(firstScrollMinute({ range, now: { minute: 1000 }, starts: [540] })).toBe(940);
    expect(firstScrollMinute({ range, now: { minute: 560 }, starts: [700] })).toBe(540);
  });

  it('the first lesson when now is off the axis or another week', () => {
    expect(firstScrollMinute({ range, now: { minute: 120 }, starts: [700, 610] })).toBe(610);
    expect(firstScrollMinute({ range, now: null, starts: [700] })).toBe(700);
  });

  it('the top with nothing to aim at', () => {
    expect(firstScrollMinute({ range, now: null, starts: [] })).toBe(540);
  });
});
