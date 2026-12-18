import { aWeeklyRead } from '@ab/shared/testing';
import { lessonDates, pickedBusy, spanOf, timesOf, withWeekdays } from '../week-rows';

const course = { tz: 'Asia/Riyadh', startsOn: '2026-10-04', lessonsTotal: 4 };

test('toggled weekdays keep their times and go in week order from Saturday', () => {
  const days = [{ weekday: 0, time: '17:00' }];
  expect(withWeekdays(days, [0, 4, 6])).toEqual([
    { weekday: 6, time: null },
    { weekday: 0, time: '17:00' },
    { weekday: 4, time: null },
  ]);
  expect(withWeekdays(days, [])).toEqual([]);
});

test('the dates hang on the weekdays: a day with no time still places its lessons', () => {
  const dates = lessonDates([{ weekday: 0, time: '17:00' }, { weekday: 4, time: null }], course);
  expect(dates.map((one) => one.date)).toEqual(['2026-10-04', '2026-10-08', '2026-10-11', '2026-10-15']);
  expect(spanOf(dates, course.startsOn)).toEqual({ from: '2026-10-04', to: '2026-10-15' });
  expect(spanOf([], course.startsOn)).toEqual({ from: '2026-10-04', to: '2026-10-04' });
});

test('a picked time clashes only on the course dates; no time, no clash', () => {
  const read = aWeeklyRead().busy(0, '17:00', ['2026-10-11', '2026-11-29']).build();
  const times = timesOf(read, 0);
  const span = { from: '2026-10-04', to: '2026-10-25' };
  expect(pickedBusy({ pick: { weekday: 0, time: '17:00' }, times, firstDate: null }, span)).toEqual([
    '2026-10-11',
  ]);
  expect(pickedBusy({ pick: { weekday: 0, time: null }, times, firstDate: null }, span)).toEqual([]);
  expect(timesOf(undefined, 0)).toEqual([]);
});
