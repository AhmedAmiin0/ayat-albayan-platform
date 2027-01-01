import { shape } from '../../../../../theme';
import {
  blockFrame,
  hourHeight,
  hourMarks,
  minuteTop,
  nowMinuteOn,
  touchSlop,
} from '../calendar-week.helpers';

describe('hourHeight', () => {
  test('one hour is a compact row, taller with large text up to the cap', () => {
    expect(hourHeight(1)).toBe(shape.row.compact);
    expect(hourHeight(2.5)).toBe(Math.round(shape.row.compact * 1.6));
  });
});

describe('blockFrame', () => {
  const at = { from: 9, hour: 60 };

  test('sits at its start and is as long as the lesson', () => {
    const frame = blockFrame({ start: 10 * 60, end: 10 * 60 + 30, column: 0, columns: 1 }, at);
    expect(frame).toEqual({ top: 60, height: 30, start: '0%', width: '100%' });
  });

  test('a very short lesson still gets a quarter hour to show and tap', () => {
    expect(blockFrame({ start: 600, end: 605, column: 0, columns: 1 }, at).height).toBe(15);
  });

  test('side by side lessons share the column from the start edge', () => {
    const frame = blockFrame({ start: 600, end: 660, column: 1, columns: 3 }, at);
    expect(frame.start).toBe(`${100 / 3}%`);
    expect(frame.width).toBe(`${100 / 3}%`);
  });
});

describe('touchSlop', () => {
  test('a block under 44pt reaches it with an even slop above and below', () => {
    expect(touchSlop(24)).toEqual({ top: 10, bottom: 10 });
  });

  test('a tall block needs none', () => {
    expect(touchSlop(80)).toEqual({ top: 0, bottom: 0 });
  });
});

describe('minuteTop and hourMarks', () => {
  test('a wall minute is measured from the first hour', () => {
    expect(minuteTop(9 * 60 + 30, { from: 9, hour: 56 })).toBe(28);
  });

  test('one mark per hour shown, the last hour closing the range', () => {
    expect(hourMarks({ from: 20, to: 24 })).toEqual([20, 21, 22, 23]);
  });
});

describe('nowMinuteOn', () => {
  const hours = { from: 9, to: 12 };
  const at = (minute: number) => ({ hours, now: { date: '2026-10-01', minute } });

  test('now on its own day within the hours drawn', () => {
    expect(nowMinuteOn(at(600), '2026-10-01')).toBe(600);
    expect(nowMinuteOn(at(540), '2026-10-01')).toBe(540);
    expect(nowMinuteOn(at(720), '2026-10-01')).toBe(720);
  });

  test('none on another day, off the hours, or with no now', () => {
    expect(nowMinuteOn(at(600), '2026-10-02')).toBeNull();
    expect(nowMinuteOn(at(539), '2026-10-01')).toBeNull();
    expect(nowMinuteOn(at(721), '2026-10-01')).toBeNull();
    expect(nowMinuteOn({ hours, now: null }, '2026-10-01')).toBeNull();
  });
});
