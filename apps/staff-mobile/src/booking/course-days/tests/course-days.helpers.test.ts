import {
  coursePlanOf,
  firstLessonOn,
  planPicks,
  weeklyQuery,
} from '@/booking/course-days/course-days.helpers';

const TZ = 'Asia/Riyadh';
/** Thursday 1 Oct 2026, 09:00 Riyadh. */
const NOW = '2026-10-01T06:00:00.000Z';
const THU_18 = '2026-10-01T15:00:00.000Z';
const SUN_17 = '2026-10-04T14:00:00.000Z';
const TEACHER = '11111111-1111-4111-8111-111111111111';

test('picks back as weekdays in week order and times; the first pick’s day starts it', () => {
  expect(coursePlanOf([THU_18, SUN_17], TZ, '2026-10-01')).toEqual({
    days: [
      { weekday: 0, time: '17:00' },
      { weekday: 4, time: '18:00' },
    ],
    start: '2026-10-01',
  });
  expect(coursePlanOf([SUN_17], TZ, '2026-10-01').start).toBe('2026-10-04');
});

test('no picks, or picks before the opening day: the course starts on the opening day', () => {
  expect(coursePlanOf([], TZ, '2026-10-01')).toEqual({ days: [], start: '2026-10-01' });
  expect(coursePlanOf([SUN_17], TZ, '2026-10-06').start).toBe('2026-10-06');
});

test('each timed day’s first lesson from the start, earliest first; an untimed day has none', () => {
  const days = [
    { weekday: 0, time: '17:00' },
    { weekday: 2, time: null },
    { weekday: 4, time: '18:00' },
  ];
  expect(planPicks({ days, start: '2026-10-01' }, TZ, NOW)).toEqual([THU_18, SUN_17]);
  const passed = [{ weekday: 4, time: '08:00' }];
  expect(planPicks({ days: passed, start: '2026-10-01' }, TZ, NOW)).toEqual([
    '2026-10-08T05:00:00.000Z',
  ]);
});

test('the first lesson’s day is the earliest pick, else the start', () => {
  expect(firstLessonOn([SUN_17], TZ, '2026-10-01')).toBe('2026-10-04');
  expect(firstLessonOn([], TZ, '2026-10-01')).toBe('2026-10-01');
});

test('the read asks a week per lesson, one week at least and 28 at most', () => {
  const ask = { teacherId: TEACHER, tz: TZ, durationMin: 45, lessonsTotal: 8 };
  expect(weeklyQuery(ask, '2026-10-01')).toEqual({
    teacherId: TEACHER,
    tz: TZ,
    durationMin: 45,
    from: '2026-10-01',
    weeks: 8,
  });
  expect(weeklyQuery({ ...ask, lessonsTotal: 0 }, '2026-10-01').weeks).toBe(1);
  expect(weeklyQuery({ ...ask, lessonsTotal: 40 }, '2026-10-01').weeks).toBe(28);
});

test('a moving course’s own lessons are not busy: its students and the course go along', () => {
  const ask = { teacherId: TEACHER, tz: TZ, durationMin: 45, lessonsTotal: 8 };
  const exclude = { course: 'c1', studentIds: ['s1', 's2'] };
  expect(weeklyQuery({ ...ask, exclude }, '2026-10-01')).toMatchObject({
    studentIds: 's1,s2',
    excludeCourse: 'c1',
  });
});
