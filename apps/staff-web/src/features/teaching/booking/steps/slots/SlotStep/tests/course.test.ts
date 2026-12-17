import { counted } from '@ab/core';
import { pickUpToProgress } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { emptyDraft } from '@/features/teaching/booking/draft/draft';
import { packageDaysNote } from '@/features/teaching/booking/steps/package/package-days';
import { daysNote, pickHint } from '@/features/teaching/booking/steps/slots/SlotDays';
import { courseNear } from '@/features/teaching/booking/steps/slots/SlotStep/SlotStep';

const COURSE = { perWeek: 2, lessonsTotal: 8, package: '8' as const, startsOn: '2026-10-20' };

describe('the course’s slot step (owner 2026-10-18)', () => {
  it('opens the grid near the subscription’s start, never before now', () => {
    const now = new Date('2026-10-03T09:00:00.000Z');
    expect(courseNear('2026-10-20', now)).toBe('2026-10-20T12:00:00.000Z');
    expect(courseNear('2026-09-01', now)).toBe(now.toISOString());
  });

  it('the course asks for one up to its days; fewer days get the note, too many the line', () => {
    const course = { ...emptyDraft(), course: COURSE };
    expect(pickHint(course)).toBe(counted(t.booking.pickUpToNDays, 2));
    expect(pickHint(emptyDraft())).toBe(t.booking.pickDayTimes);
    expect(daysNote(course, 1)).toBe(t.booking.fewerDaysNote);
    expect(daysNote(course, 3)).toBe(pickUpToProgress(t.booking, 3, 2));
    expect(daysNote(course, 2)).toBeNull();
    expect(daysNote(emptyDraft(), 1)).toBe(packageDaysNote('8', 1));
  });
});
