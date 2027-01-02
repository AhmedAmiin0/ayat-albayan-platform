import type { CourseCardView } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { sharedCardLines } from './shared-card-lines';

const WORDS = {
  ...{ shared: '{teacher} · shared', sharedPlain: 'shared' },
  ...{ noCourse: 'not booked yet', noPackage: 'no package' },
  unbooked: { zero: 'all dated', one: '1 left', two: '2 left', few: '{n} left', other: '{n} left' },
};
const MONDAY = { days: [{ weekday: 1, startTimeLocal: '17:00' }], tz: 'Asia/Riyadh' };
const card = (shared?: CourseCardView['shared'], over: Partial<CourseCardView> = {}) => ({
  ...{ subscriptionId: 'p1', package: null, course: null, upcoming: [] },
  ...(shared ? { shared } : {}),
  ...over,
});
const lines = (view: CourseCardView) => sharedCardLines(view, WORDS);

describe('sharedCardLines: the card of a student on a shared course', () => {
  it('each shared course with its teacher, then the lessons without a date', () => {
    const courses = [
      { ...MONDAY, teacherName: 'فاطمة' },
      { ...MONDAY, teacherName: null },
    ];
    expect(lines(card({ toBook: 2, courses }))).toEqual({
      courses: [
        { ...MONDAY, text: 'فاطمة · shared' },
        { ...MONDAY, text: 'shared' },
      ],
      rest: { text: '2 left', isOpen: true },
    });
  });

  it('nothing left to book: never «not booked yet»', () => {
    const rest = { text: 'all dated', isOpen: false };
    expect(lines(card({ toBook: 0, courses: [] })).rest).toEqual(rest);
  });

  it('a free place counts nothing: the package itself is not booked yet', () => {
    const rest = { text: 'not booked yet', isOpen: false };
    expect(lines(card({ toBook: null, courses: [] })).rest).toEqual(rest);
  });

  it('no place on a shared course: as before', () => {
    expect(lines(card())).toEqual({ courses: [], rest: { text: 'not booked yet', isOpen: false } });
    expect(lines(card(undefined, { subscriptionId: null })).rest?.text).toBe('no package');
    const course = { ...MONDAY, teacherName: null, endsOn: '2027-01-01', lastAt: null };
    const own = { ...course, lessonsTotal: 8, unbooked: 2 };
    expect(lines(card(undefined, { course: own })).rest).toBeNull();
  });
});
