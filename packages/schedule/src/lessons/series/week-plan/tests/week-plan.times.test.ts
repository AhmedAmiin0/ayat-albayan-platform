import { describe, expect, it } from 'vitest';
import { PART_OF_DAY, PARTS_OF_DAY, partOfDay, weekTimes, type WeekTimeInput } from '..';

const busyOn = (...dates: string[]) => dates.map((date) => ({ date, kinds: ['teacher_busy'] }));
const free = (time: string): WeekTimeInput => ({ time, busy: [] });

describe('partOfDay: the course zone wall clock (docs/75 call 3)', () => {
  it('starts morning 05:00, afternoon 12:00, evening 17:00, night 22:00', () => {
    expect(PARTS_OF_DAY).toStrictEqual(['morning', 'afternoon', 'evening', 'night']);
    expect(PART_OF_DAY).toEqual({ morning: 300, afternoon: 720, evening: 1020, night: 1320 });
  });

  it.each([
    ['00:00', 'night'],
    ['04:59', 'night'],
    ['05:00', 'morning'],
    ['11:59', 'morning'],
    ['12:00', 'afternoon'],
    ['16:59', 'afternoon'],
    ['17:00', 'evening'],
    ['21:59', 'evening'],
    ['22:00', 'night'],
    ['23:59', 'night'],
  ])('%s is %s', (time, part) => {
    expect(partOfDay(time)).toBe(part);
  });
});

describe('weekTimes: each time of a weekday with its part and status', () => {
  const span = { from: '2026-12-20', to: '2027-01-10' };

  it('a time free every week is free', () => {
    expect(weekTimes({ times: [free('09:00')], picked: null, span })).toStrictEqual([
      { time: '09:00', part: 'morning', status: 'free', busyOn: [] },
    ]);
  });

  it('counts busy dates inside the span, both ends included', () => {
    const times = [{ time: '13:30', busy: busyOn('2026-12-20', '2027-01-03', '2027-01-10') }];
    expect(weekTimes({ times, picked: null, span })).toStrictEqual([
      {
        time: '13:30',
        part: 'afternoon',
        status: 'busy',
        busyOn: ['2026-12-20', '2027-01-03', '2027-01-10'],
      },
    ]);
  });

  it('drops a busy date one day before the first lesson or after the course end', () => {
    const times = [{ time: '18:00', busy: busyOn('2026-12-19', '2027-01-11') }];
    expect(weekTimes({ times, picked: null, span })).toStrictEqual([
      { time: '18:00', part: 'evening', status: 'free', busyOn: [] },
    ]);
  });

  it('marks the picked time picked, busy or not, keeping its busy dates', () => {
    const times = [free('22:30'), { time: '23:00', busy: busyOn('2026-12-27') }];
    expect(weekTimes({ times, picked: '23:00', span })).toStrictEqual([
      { time: '22:30', part: 'night', status: 'free', busyOn: [] },
      { time: '23:00', part: 'night', status: 'picked', busyOn: ['2026-12-27'] },
    ]);
    expect(weekTimes({ times, picked: '22:30', span }).map((t) => t.status)).toStrictEqual([
      'picked',
      'busy',
    ]);
  });
});
