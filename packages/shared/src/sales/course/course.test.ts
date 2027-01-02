import { describe, expect, it } from 'vitest';
import {
  continueFits,
  courseBasis,
  courseBodyPackage,
  courseDaysFit,
  courseDaysPerWeek,
  courseOpensOn,
  courseObstacle,
  isCourseRule,
} from './course';

describe('courseDaysPerWeek', () => {
  it.each([
    ['4', 1],
    ['8', 2],
    ['12', 3],
    ['16', 4],
    ['20', 5],
    ['28', 7],
  ] as const)('package %s → %i days a week', (pkg, n) => {
    expect(courseDaysPerWeek({ package: pkg, lessons_total: Number(pkg) })).toBe(n);
  });
  it('a custom count divisible by 4 → lessons / 4', () => {
    expect(courseDaysPerWeek({ package: null, lessons_total: 24 })).toBe(6);
  });
  it('a custom count the admin books (not by 4, or more than 7 a week)', () => {
    expect(courseDaysPerWeek({ package: null, lessons_total: 10 })).toBeNull();
    expect(courseDaysPerWeek({ package: null, lessons_total: 32 })).toBeNull();
  });
});

describe('courseBodyPackage', () => {
  it('the subscription’s package, or a paid size the schema accepts for a custom count', () => {
    expect(courseBodyPackage({ package: '12' })).toBe('12');
    expect(courseBodyPackage({ package: null })).toBe('8');
  });
});

const sub = { id: 's', package: '8', lessons_total: 8, starts_on: '2026-11-01' } as const;

describe('courseBasis: what a course is booked from', () => {
  const sold = (duration: number) => courseBasis({ subscription: { ...sub, duration } });

  it('the subscription and its own length', () => {
    expect(sold(60)).toEqual({ sub: { ...sub, duration: 60 }, durationMin: 60 });
  });

  it('nothing without one, or for a length no lesson is booked at: never the usual one', () => {
    expect(courseBasis({ subscription: null })).toBeNull();
    expect(sold(40)).toBeNull();
  });
});

describe('courseObstacle: why a course cannot be booked', () => {
  const forty = { ...sub, duration: 40 };

  it('nothing in the way: null', () => {
    const subscription = { ...sub, duration: 45 };
    expect(courseObstacle({ blocked: null, subscription })).toBeNull();
  });

  it('the API’s own reason comes first, then a missing subscription', () => {
    expect(courseObstacle({ blocked: 'course_exists', subscription: forty })).toBe('course_exists');
    expect(courseObstacle({ blocked: null, subscription: null })).toBe('subscription_required');
  });

  it('a package of 40 minutes: its length cannot be booked', () => {
    expect(courseObstacle({ blocked: null, subscription: forty })).toBe('length_unknown');
  });
});

describe('courseOpensOn', () => {
  const subscription = { ...sub, duration: 45 as const };
  const previous = {
    subscriptionId: 'p',
    teacherId: 't',
    teacherTz: 'Asia/Riyadh',
    startsOn: '2026-10-18',
    durationMin: 45 as const,
    tz: 'Asia/Riyadh',
    endsOn: '2026-11-15',
    running: false,
    opensOn: '2026-10-18',
    days: [],
    lessonsTotal: 8,
    perWeek: 2,
  };
  const student = { id: 'st', code: 'AB-0001', name: 'سهيلة', tz: 'Asia/Riyadh', program: 'quran' as const, teacher_gender_pref: null, teacher_id: null };
  it('the subscription start without a previous course', () => {
    expect(courseOpensOn({ subscription, previous: null, student })).toBe('2026-11-01');
  });
  it('the day after the previous course when that is later', () => {
    expect(courseOpensOn({ subscription, previous, student })).toBe('2026-11-16');
  });
  it('null without a subscription', () => {
    expect(courseOpensOn({ subscription: null, student })).toBeNull();
  });
  it('never before today in the family zone (a previous course that ended weeks ago)', () => {
    const old = { ...previous, endsOn: '2026-09-01' };
    const sub = { ...subscription, starts_on: '2026-09-01' };
    // 2026-10-18T22:30Z is already the 19th in Riyadh.
    expect(courseOpensOn({ subscription: sub, previous: old, student }, '2026-10-18T22:30:00.000Z')).toBe('2026-10-19');
    expect(courseOpensOn({ subscription, previous, student }, '2026-10-18T08:00:00.000Z')).toBe('2026-11-16');
  });
});

describe('continueFits', () => {
  const day = (weekday: number) => ({ weekday, startTimeLocal: '17:00' });
  const previous = { days: [day(0), day(2)] } as unknown as Parameters<typeof continueFits>[0]['previous'];
  it('when the previous course’s days fit the new plan (its days a week or fewer)', () => {
    expect(continueFits({ previous, perWeek: 2 })).toBe(true);
    expect(continueFits({ previous, perWeek: 3 })).toBe(true);
    expect(continueFits({ previous, perWeek: 1 })).toBe(false);
    expect(continueFits({ previous, perWeek: null })).toBe(true);
    expect(continueFits({ previous: null, perWeek: 2 })).toBe(false);
  });
});

describe('courseDaysFit', () => {
  it('takes one day up to the plan’s days a week: fewer days run over more weeks', () => {
    expect(courseDaysFit(2, 1)).toBe(true);
    expect(courseDaysFit(2, 2)).toBe(true);
    expect(courseDaysFit(2, 3)).toBe(false);
    expect(courseDaysFit(2, 0)).toBe(false);
  });

  it('a custom count the admin books takes any days, one at least', () => {
    expect(courseDaysFit(null, 1)).toBe(true);
    expect(courseDaysFit(null, 5)).toBe(true);
    expect(courseDaysFit(null, 0)).toBe(false);
  });
});

describe('isCourseRule', () => {
  const rule = { starts_on: '2026-10-13', ends_on: null, package: '8' };

  it('a weekly rule, also an imported one with no package; never a trial', () => {
    expect(isCourseRule(rule)).toBe(true);
    expect(isCourseRule({ ...rule, package: null })).toBe(true);
    expect(isCourseRule({ ...rule, package: 'trial' })).toBe(false);
  });

  it('a makeup (one day) or a rule ended before its first day (it never ran) is not', () => {
    expect(isCourseRule({ ...rule, ends_on: '2026-10-13' })).toBe(false);
    expect(isCourseRule({ ...rule, ends_on: '2026-10-12' })).toBe(false);
    expect(isCourseRule({ ...rule, ends_on: '2026-10-14' })).toBe(true);
  });
});
