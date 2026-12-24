import { describe, expect, it } from 'vitest';
import { rowStates } from '@/features/teaching/schedule/stand-in/decisions';
import type { RowOutcomes } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveLessons.types';
import { saveSummary } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/save-summary';
import {
  LEAVE,
  MARYAM,
  YUSUF,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';

const clock = { cycle: '12', locale: 'ar', tz: 'Asia/Riyadh' } as const;
const sent = rowStates([YUSUF, MARYAM], { drafts: {}, timeOffId: LEAVE });
const failed = { state: 'failed', reason: 'why' } as const;
const summary = (outcomes: RowOutcomes, shown: string[] = []) =>
  saveSummary({ sent, outcomes, shown: new Set(shown), clock });

describe('the last save in words', () => {
  it('says how many were saved', () => {
    const outcomes = { [YUSUF.lesson.id]: { state: 'saved' }, [MARYAM.lesson.id]: failed } as const;
    expect(summary(outcomes, [MARYAM.lesson.id])).toEqual({ saved: 1, gone: [] });
  });

  it('a refused lesson that left the list is named with its reason', () => {
    const outcomes = { [YUSUF.lesson.id]: { state: 'saved' }, [MARYAM.lesson.id]: failed } as const;
    expect(summary(outcomes)?.gone).toEqual([
      expect.objectContaining({
        lessonId: MARYAM.lesson.id,
        student: 'مريم أحمد',
        reason: 'why',
      }),
    ]);
  });

  it('is silent when every refused row is still there to say it', () => {
    const outcomes = { [YUSUF.lesson.id]: failed, [MARYAM.lesson.id]: failed };
    expect(summary(outcomes, [YUSUF.lesson.id, MARYAM.lesson.id])).toBeNull();
  });
});
