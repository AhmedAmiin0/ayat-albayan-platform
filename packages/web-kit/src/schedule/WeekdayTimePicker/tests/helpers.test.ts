import { counted } from '@ab/core';
import { pickUpToProgress } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { lessonDates, spanOf } from '@ab/web-kit/schedule/WeekdayTimePicker/lessons.helpers';
import { rowStatus } from '@ab/web-kit/schedule/WeekdayTimePicker/rows.helpers';
import {
  dayStatus,
  daysHint,
  missingOf,
  nextOpen,
} from '@ab/web-kit/schedule/WeekdayTimePicker/weekday-time-picker.helpers';

const note = (most: number | null, picked: number) => dayStatus(false, most, picked)?.text ?? null;

describe('a course takes one up to its days a week', () => {
  it('asks for one up to the plan’s days; a count with no plan picks freely', () => {
    expect(daysHint(2)).toBe(counted(t.booking.pickUpToNDays, 2));
    expect(daysHint(2)).toBe('اختر يومًا أو يومين في الأسبوع');
    expect(daysHint(null)).toBe(t.booking.pickDayTimes);
  });

  it('fewer days than the plan: the quiet note that the same lessons run over more weeks', () => {
    expect(note(2, 1)).toBe(t.booking.fewerDaysNote);
    expect(note(3, 2)).toBe(t.booking.fewerDaysNote);
    expect(dayStatus(false, 3, 2)?.tone).toBe('quiet');
  });

  it('the plan’s days: no note; one day on a one-day plan: no note', () => {
    expect(note(2, 2)).toBeNull();
    expect(note(1, 1)).toBeNull();
  });

  it('nothing picked: no note under the hint that asks; too many says which to remove', () => {
    expect(note(2, 0)).toBeNull();
    expect(note(2, 3)).toBe(pickUpToProgress(t.booking, 3, 2));
  });

  it('no plan has no day count to report', () => {
    expect(note(null, 1)).toBeNull();
    expect(note(null, 5)).toBeNull();
  });

  it('a refused tap is said first, in the act tone, by the plan’s count', () => {
    const text = counted(t.courseDays.mostReached, 3);
    expect(dayStatus(true, 3, 3)).toEqual({ text, tone: 'act' });
  });
});

describe('which row is open', () => {
  it('a day just ticked opens; unticking the open day closes it; another stays open', () => {
    const one = [{ weekday: 0, time: null }];
    expect(nextOpen({ before: [], after: one, weekday: 0, open: null })).toBe(0);
    expect(nextOpen({ before: one, after: [], weekday: 0, open: 0 })).toBeNull();
    expect(nextOpen({ before: one, after: [], weekday: 0, open: 3 })).toBe(3);
  });
});

describe('what the next step waits for', () => {
  const timed = [{ weekday: 0, time: '16:00' }];
  it('the first gap only: no day, then a day with no time, then too many, then a busy time', () => {
    expect(missingOf({ days: [], most: 2, blocked: true })).toBe(t.booking.noDays);
    const untimed = [{ weekday: 0, time: null }];
    expect(missingOf({ days: untimed, most: 2, blocked: false })).toBe(t.booking.pickDayTimes);
    const three = [0, 1, 2].map((weekday) => ({ weekday, time: '16:00' }));
    expect(missingOf({ days: three, most: 2, blocked: false }))
      .toBe(pickUpToProgress(t.booking, 3, 2));
    expect(missingOf({ days: timed, most: 2, blocked: true })).toBe(t.courseDays.status.blocked);
  });

  it('a whole plan waits for nothing', () => {
    expect(missingOf({ days: timed, most: 2, blocked: false })).toBe('');
    expect(missingOf({ days: timed, most: null, blocked: false })).toBe('');
  });
});

describe('the course span the busy dates count in', () => {
  const course = { tz: 'Asia/Riyadh', startsOn: '2026-10-03', lessonsTotal: 4, usual: null };
  it('up to the last lesson once every day has a time', () => {
    const dates = lessonDates([{ weekday: 0, time: '16:00' }], course);
    const sundays = ['2026-10-04', '2026-10-11', '2026-10-18', '2026-10-25'];
    expect(dates.map((d) => d.date)).toEqual(sundays);
    expect(spanOf(course, dates)).toEqual({ from: '2026-10-03', to: '2026-10-25' });
  });

  it('a day with no time yet: no dates, the longest the course runs at one day a week', () => {
    expect(lessonDates([{ weekday: 0, time: null }], course)).toEqual([]);
    expect(spanOf(course, [])).toEqual({ from: '2026-10-03', to: '2026-10-30' });
    const long = { ...course, lessonsTotal: 40 };
    expect(spanOf(long, []).to).toBe('2027-04-16');
  });
});

describe('a picked time’s row status', () => {
  const free = { time: '16:00', part: 'afternoon' as const, status: 'picked' as const, busyOn: [] };
  const day = { weekday: 0, time: '16:00' };
  it('no time: pick one; unknown to the read: checked at review; free: every week', () => {
    const none = { weekday: 0, time: null };
    expect(rowStatus(undefined, none, false).text).toBe(t.courseDays.status.none);
    expect(rowStatus(undefined, day, false).text).toBe(t.lessonTimes.unchecked);
    expect(rowStatus(free, day, false)).toEqual({ text: t.courseDays.status.free, tone: 'ok' });
  });

  it('busy in a week: the act tone for the admin, the bad tone for sales', () => {
    const busy = { ...free, busyOn: ['2026-10-18'] };
    expect(rowStatus(busy, day, false).tone).toBe('act');
    expect(rowStatus(busy, day, true).tone).toBe('bad');
    expect(rowStatus(busy, day, true).text).toContain(counted(t.courseDays.status.busyOn, 1));
  });
});
