import { describe, expect, it } from 'vitest';
import { FATMA, lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { overview } from '@/features/teaching/schedule/overview-fixture';
import { compactLessons } from '@/features/teaching/schedule/grid/CompactDay/compact-lessons';

const ids = (lessons: readonly { id: string }[] | undefined) => lessons?.map((l) => l.id);

describe('compactLessons (the compact day)', () => {
  it('is undefined while the day loads', () => {
    expect(compactLessons(undefined, undefined)).toBeUndefined();
  });

  it('keeps cancelled lessons for their tab; a moved one shows at its new time only', () => {
    const day = overview([
      lesson({ id: 'a', status: 'scheduled' }),
      lesson({ id: 'b', status: 'cancelled_by_admin' }),
      lesson({ id: 'c', status: 'rescheduled' }),
      lesson({ id: 'd', status: 'completed' }),
    ]);
    expect(ids(compactLessons(day, undefined))).toEqual([
      day.lessons[0]?.id,
      day.lessons[1]?.id,
      day.lessons[3]?.id,
    ]);
  });

  it('keeps only the picked teachers’ lessons', () => {
    const day = overview([lesson({ id: 'a' }), lesson({ id: 'b', teacher: FATMA })]);
    const fatma = day.lessons[1]?.teacher.id ?? '';
    expect(ids(compactLessons(day, [fatma]))).toEqual([day.lessons[1]?.id]);
  });
});
