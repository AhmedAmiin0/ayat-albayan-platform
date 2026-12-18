import { describe, expect, it } from 'vitest';
import {
  floorOf,
  planOf,
  stateOf,
  weeklyInput,
  weeksOf,
} from '@/features/teaching/booking/steps/slots/CourseDaysPicker/course-days-picker.helpers';

const TZ = 'Asia/Riyadh';
const NOW = new Date('2026-10-03T09:00:00.000Z'); // Saturday 12:00 Riyadh
const SUN_17 = '2026-10-04T14:00:00.000Z';
const WED_1930 = '2026-10-07T16:30:00.000Z';
const FRAME = { tz: TZ, lessonsTotal: 8, perWeek: 2, usual: null };
const ASK = { teacherId: 't-1', durationMin: 45, studentIds: ['s-1', 's-2'] };

describe('the start date floor', () => {
  it('is the server’s today, or a renewal’s opening day when later', () => {
    expect(floorOf(FRAME, '2026-10-03')).toBe('2026-10-03');
    expect(floorOf({ ...FRAME, earliest: '2026-10-11' }, '2026-10-03')).toBe('2026-10-11');
    expect(floorOf({ ...FRAME, earliest: '2026-09-01' }, '2026-10-03')).toBe('2026-10-03');
  });
});

describe('the picker’s state from a plan', () => {
  it('each pick is a day at its own time, Saturday first; the first pick’s date starts it', () => {
    const plan = { picks: [WED_1930, SUN_17], prefilled: [] };
    expect(stateOf(plan, FRAME, '2026-10-03')).toEqual({
      startsOn: '2026-10-04',
      days: [
        { weekday: 0, time: '17:00' },
        { weekday: 3, time: '19:30' },
      ],
    });
  });

  it('a prefilled day keeps its own wall time (a DST shift never moves it)', () => {
    const prefilled = [{ at: SUN_17, weekday: 0, startTimeLocal: '16:00' }];
    expect(stateOf({ picks: [SUN_17], prefilled }, FRAME, '2026-10-03').days).toEqual([
      { weekday: 0, time: '16:00' },
    ]);
  });

  it('nothing picked opens on the offered day, never before the floor', () => {
    const empty = { picks: [], prefilled: [] };
    expect(stateOf(empty, FRAME, '2026-10-03').startsOn).toBe('2026-10-03');
    expect(stateOf(empty, { ...FRAME, opensOn: '2026-10-11' }, '2026-10-03').startsOn).toBe(
      '2026-10-11',
    );
    expect(stateOf(empty, { ...FRAME, opensOn: '2026-09-01' }, '2026-10-05').startsOn).toBe(
      '2026-10-05',
    );
  });
});

describe('the plan from the picker', () => {
  it('waits until every day has a time', () => {
    const days = [
      { weekday: 0, time: '17:00' },
      { weekday: 3, time: null },
    ];
    expect(planOf({ startsOn: '2026-10-03', days }, TZ, NOW)).toEqual({ picks: [], prefilled: [] });
    expect(planOf({ startsOn: '2026-10-03', days: [] }, TZ, NOW).picks).toEqual([]);
  });

  it('puts each day on its first date from the start: Sunday 17:00 from Saturday 3 October', () => {
    const days = [
      { weekday: 0, time: '17:00' },
      { weekday: 3, time: '19:30' },
    ];
    const plan = planOf({ startsOn: '2026-10-03', days }, TZ, NOW);
    expect(plan.picks).toEqual([SUN_17, WED_1930]);
    expect(plan.prefilled[0]).toEqual({ at: SUN_17, weekday: 0, startTimeLocal: '17:00' });
  });

  it('a later start moves every first date', () => {
    const days = [{ weekday: 0, time: '17:00' }];
    expect(planOf({ startsOn: '2026-10-05', days }, TZ, NOW).picks).toEqual([
      '2026-10-11T14:00:00.000Z',
    ]);
  });
});

describe('GET …/weekly-slots', () => {
  it('asks for the course’s weeks from the start, for its students', () => {
    expect(weeklyInput(ASK, FRAME, '2026-10-03')).toEqual({
      teacherId: 't-1',
      durationMin: 45,
      studentIds: 's-1,s-2',
      excludeCourse: undefined,
      tz: TZ,
      from: '2026-10-03',
      weeks: 8,
    });
  });

  it('no students sends none; a change leaves its own course out', () => {
    const ask = { ...ASK, studentIds: [], excludeCourse: 'sub-1' };
    expect(weeklyInput(ask, FRAME, '2026-10-03')).toMatchObject({
      studentIds: undefined,
      excludeCourse: 'sub-1',
    });
  });

  it('reads at least a week and never past the server’s limit', () => {
    expect(weeksOf(0)).toBe(1);
    expect(weeksOf(8)).toBe(8);
    expect(weeksOf(48)).toBe(28);
  });
});
