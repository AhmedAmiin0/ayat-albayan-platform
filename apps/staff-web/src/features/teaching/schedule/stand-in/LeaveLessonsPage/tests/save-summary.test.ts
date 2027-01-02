import { describe, expect, it } from 'vitest';
import type { RowOutcomes } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveLessons.types';
import { saveSummary } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/save-summary';
import { MARYAM, YUSUF } from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';

const clock = { cycle: '12', locale: 'ar', tz: 'Asia/Riyadh' } as const;
const sent = [YUSUF, MARYAM];
const failed = { state: 'failed', reason: 'why' } as const;
const summary = (outcomes: RowOutcomes, shown: string[] = []) =>
  saveSummary({ sent, outcomes, shown: new Set(shown), clock });

describe('the last save in words', () => {
  it('says how many were saved', () => {
    const outcomes = {
      [YUSUF.lesson.id]: { state: 'saved', listAt: 0, untold: null },
      [MARYAM.lesson.id]: failed,
    } as const;
    expect(summary(outcomes, [MARYAM.lesson.id])).toMatchObject({ saved: 1, gone: [] });
  });

  it('a refused lesson that left the list is named with its reason', () => {
    const outcomes = {
      [YUSUF.lesson.id]: { state: 'saved', listAt: 0, untold: null },
      [MARYAM.lesson.id]: failed,
    } as const;
    expect(summary(outcomes).gone).toEqual([
      expect.objectContaining({
        lessonId: MARYAM.lesson.id,
        student: 'مريم أحمد',
        reason: 'why',
      }),
    ]);
  });

  it('a lesson that left the list without an answer is not called refused', () => {
    const outcomes = { [YUSUF.lesson.id]: { state: 'unsure', reason: 'why' } } as const;
    expect(summary(outcomes).gone).toEqual([expect.objectContaining({ state: 'unsure' })]);
  });

  it('refused rows that stay on the page are counted, apart from those without an answer', () => {
    const ids = [YUSUF.lesson.id, MARYAM.lesson.id];
    const both = { [YUSUF.lesson.id]: failed, [MARYAM.lesson.id]: failed };
    expect(summary(both, ids)).toEqual({ saved: 0, untold: [], gone: [], refused: 2, unsure: 0 });
    const one = { ...both, [YUSUF.lesson.id]: { state: 'unsure', reason: 'why' } } as const;
    expect(summary(one, ids)).toEqual({ saved: 0, untold: [], gone: [], refused: 1, unsure: 1 });
  });
});
