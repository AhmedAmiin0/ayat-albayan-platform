import { counted } from '@ab/core';
import { pickUpToProgress } from '@ab/schedule';
import { t } from '@ab/mobile-kit';
import { courseDaysLine, rowsView } from './lesson-rows-view';

const TZ = 'Asia/Riyadh';
const NOW = new Date('2026-10-02T06:00:00Z');
const free = { most: null, tz: TZ, now: NOW };
const course = { most: 2, tz: TZ, now: NOW };
const sun = { date: '2026-10-04', time: '17:00' };
const thu = { date: '2026-10-08', time: '18:00' };
const sat = { date: '2026-10-10', time: '10:00' };
const empty = { date: '', time: '' };

test('a course: one up to its days a week, on distinct weekdays; a row removes down to one', () => {
  const none = rowsView([empty, empty], course);
  expect(none).toMatchObject({ ready: false, canAdd: false, removable: true, progress: null });
  expect(none.heading).toBe(counted(t.booking.pickUpToNDays, 2));
  expect(rowsView([sun, thu], course)).toMatchObject({
    ready: true,
    progress: null,
    picks: ['2026-10-04T14:00:00.000Z', '2026-10-08T15:00:00.000Z'],
  });
  const twice = rowsView([sun, { ...sun, date: '2026-10-11' }], course);
  expect(twice.ready).toBe(false);
  expect([...twice.errors]).toEqual([[1, t.lessonTimes.sameDay]]);
});

test('no last day: a course may start weeks ahead, its days within one week of the earliest', () => {
  const later = { date: '2026-11-01', time: '17:00' };
  expect(rowsView([later, { ...thu, date: '2026-11-05' }], course)).toMatchObject({ ready: true });
  const far = rowsView([later, thu], course);
  expect(far.ready).toBe(false);
  expect([...far.errors]).toEqual([[0, t.lessonTimes.farDay]]);
});

test('a course of two days: one day books with the quiet fewer-days note; an untouched row is left out', () => {
  const one = rowsView([sat], course);
  expect(one).toMatchObject({
    ready: true,
    canAdd: true,
    removable: false,
    picks: ['2026-10-10T07:00:00.000Z'],
  });
  expect(one.progress).toBe(t.booking.fewerDaysNote);
  const untouched = rowsView([sat, empty], course);
  expect(untouched).toMatchObject({ ready: true, progress: t.booking.fewerDaysNote });
  expect(rowsView([sat, { date: '2026-10-08', time: '' }], course).ready).toBe(false);
});

test('a course with more days than its plan (a renewal’s previous days): which to remove, next shut', () => {
  const three = rowsView([sun, thu, sat], course);
  expect(three).toMatchObject({ ready: false, canAdd: false, removable: true });
  expect(three.progress).toBe(pickUpToProgress(t.booking, 3, 2));
});

test('a package (free count): add up to seven days, remove while more than one', () => {
  const one = rowsView([sun], free);
  expect(one).toMatchObject({ ready: true, canAdd: true, removable: false, progress: null });
  expect(one.heading).toBe(t.booking.pickDayTimes);
  expect(rowsView([sun, empty], free)).toMatchObject({ ready: false, removable: true });
  expect(
    rowsView(
      Array.from({ length: 7 }, () => empty),
      free,
    ).canAdd,
  ).toBe(false);
});

test('a past time keeps «التالي» shut', () => {
  const later = new Date('2026-10-04T15:00:00Z'); // Sunday 18:00 Riyadh: 17:00 has passed
  expect(rowsView([sun, thu], { ...course, now: later }).ready).toBe(false);
});

test('Sunday + Tuesday 16:30 in Muscat on Sunday 18:30: Sunday rolls to next week and next opens', () => {
  const now = new Date('2026-11-29T14:30:00Z');
  const rows = [
    { date: '2026-12-06', time: '16:30' },
    { date: '2026-12-01', time: '16:30' },
  ];
  const view = rowsView(rows, { most: 2, tz: 'Asia/Muscat', now });
  expect(view).toMatchObject({
    ready: true,
    picks: ['2026-12-01T12:30:00.000Z', '2026-12-06T12:30:00.000Z'],
  });
  expect(view.errors.size).toBe(0);
  const passed = [{ date: '2026-11-29', time: '16:30' }, rows[1] ?? sun];
  expect(rowsView(passed, { most: 2, tz: 'Asia/Muscat', now }).ready).toBe(false);
});

describe('courseDaysLine: the course’s day count line', () => {
  test('nothing picked asks for one up to the plan’s days', () => {
    expect(courseDaysLine(2, 0)).toBe(counted(t.booking.pickUpToNDays, 2));
  });

  test('fewer days than the plan: the fewer-days note; the plan’s days: none', () => {
    expect(courseDaysLine(2, 1)).toBe(t.booking.fewerDaysNote);
    expect(courseDaysLine(3, 2)).toBe(t.booking.fewerDaysNote);
    expect(courseDaysLine(2, 2)).toBeNull();
    expect(courseDaysLine(1, 1)).toBeNull();
  });

  test('one more than the plan says which to remove', () => {
    expect(courseDaysLine(2, 3)).toBe(pickUpToProgress(t.booking, 3, 2));
  });

  test('a custom count (no days a week) has no count to report', () => {
    expect(courseDaysLine(null, 1)).toBeNull();
    expect(courseDaysLine(null, 0)).toBeNull();
  });
});
