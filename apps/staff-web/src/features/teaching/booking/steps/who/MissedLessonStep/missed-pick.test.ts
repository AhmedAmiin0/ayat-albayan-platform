import { describe, expect, it } from 'vitest';
import type { MakeupCandidate } from '@/features/teaching/booking/draft/contract';
import { ABRAR, NOOR } from '@/features/teaching/booking/wizard-fixture';
import { lacks, pickPatch } from './missed-pick';

const lesson: MakeupCandidate = {
  lesson_id: 'l-1',
  starts_at: '2026-09-27T14:00:00.000Z',
  status: 'no_show',
  duration_min: 60,
  teacher: { id: ABRAR.id, display_name_ar: ABRAR.display_name_ar },
};

describe('pickPatch', () => {
  it('takes the lesson, its length and clears the slot', () => {
    expect(pickPatch(lesson, null)).toEqual({
      missed: { lessonId: 'l-1', startsAt: lesson.starts_at, teacherId: ABRAR.id, durationMin: 60 },
      durationMin: 60,
      startsAt: null,
    });
  });

  it('falls back to 45 minutes for a length outside the catalogue and keeps the draft length', () => {
    const patch = pickPatch({ ...lesson, duration_min: 37 }, null);
    expect(patch.missed.durationMin).toBe(45);
    expect(patch).not.toHaveProperty('durationMin');
  });

  it('drops a picked teacher other than the lesson teacher, keeps the same one', () => {
    expect(pickPatch(lesson, NOOR)).toHaveProperty('teacher', null);
    expect(pickPatch(lesson, ABRAR)).not.toHaveProperty('teacher');
  });
});

describe('lacks', () => {
  it('is true only for a loaded list without the lesson', () => {
    expect(lacks([lesson], 'l-2')).toBe(true);
    expect(lacks([lesson], 'l-1')).toBe(false);
    expect(lacks([], 'l-2')).toBe(false);
  });
});
