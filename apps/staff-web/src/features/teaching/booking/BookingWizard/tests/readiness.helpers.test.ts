import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { emptyDraft } from '@/features/teaching/booking/draft/draft';
import { SLOT } from '@/features/teaching/booking/wizard-fixture';
import { readinessOf } from '@/features/teaching/booking/BookingWizard/readiness.helpers';

const open = { step: 'students', isLeadPath: false, isClean: false } as const;
const picked = { ...emptyDraft({ kind: 'package' }), startsAt: SLOT };
const course = {
  ...picked,
  course: { perWeek: 1, lessonsTotal: 8, package: '8', startsOn: '2026-10-03' } as const,
};

describe('readinessOf: is «next» open, and what is missing', () => {
  it('asks for the required fields only of a student who is typed in', () => {
    const empty = emptyDraft({ kind: 'package' });
    expect(readinessOf(empty, { ...open, isLeadPath: true })).toEqual({
      isReady: false,
      missing: t.booking.fillRequired,
    });
    expect(readinessOf(empty, open)).toEqual({ isReady: false, missing: undefined });
  });

  it('says nothing under a later step that is not filled yet', () => {
    const teacher = { ...open, step: 'teacher', isLeadPath: true } as const;
    expect(readinessOf(emptyDraft({ kind: 'package' }), teacher)).toEqual({
      isReady: false,
      missing: undefined,
    });
  });

  it('a start without a course needs no series check', () => {
    expect(readinessOf(picked, { ...open, step: 'slot' })).toEqual({
      isReady: true,
      missing: undefined,
    });
  });

  it('a course stays on its days until the series is checked clean', () => {
    const slot = { ...open, step: 'slot' } as const;
    expect(readinessOf(course, slot)).toEqual({
      isReady: false,
      missing: t.booking.courseNeedsCheck,
    });
    expect(readinessOf(course, { ...slot, isClean: true }).isReady).toBe(true);
  });
});
