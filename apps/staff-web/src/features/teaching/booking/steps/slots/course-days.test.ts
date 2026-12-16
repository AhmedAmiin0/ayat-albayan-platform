import { counted } from '@ab/core';
import { pickUpToProgress } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { courseDaysNote, daysHint } from './course-days';

describe('a course takes one up to its days a week', () => {
  it('asks for one up to the plan’s days; a custom count the admin books picks freely', () => {
    expect(daysHint(2)).toBe(counted(t.booking.pickUpToNDays, 2));
    expect(daysHint(2)).toBe('اختر يومًا أو يومين في الأسبوع');
    expect(daysHint(null)).toBe(t.booking.pickDayTimes);
  });

  it('fewer days than the plan: the quiet note that the same lessons run over more weeks', () => {
    expect(courseDaysNote(2, 1)).toBe(t.booking.fewerDaysNote);
    expect(courseDaysNote(3, 2)).toBe(t.booking.fewerDaysNote);
  });

  it('the plan’s days: no note; one day on a one-day plan: no note', () => {
    expect(courseDaysNote(2, 2)).toBeNull();
    expect(courseDaysNote(1, 1)).toBeNull();
  });

  it('nothing picked: no note under the hint that asks; too many says which to remove', () => {
    expect(courseDaysNote(2, 0)).toBeNull();
    expect(courseDaysNote(2, 3)).toBe(pickUpToProgress(t.booking, 3, 2));
    expect(courseDaysNote(2, 3)).not.toBe(t.booking.fewerDaysNote);
  });

  it('a custom count (perWeek null) has no day count to report', () => {
    expect(courseDaysNote(null, 1)).toBeNull();
    expect(courseDaysNote(null, 5)).toBeNull();
  });
});
